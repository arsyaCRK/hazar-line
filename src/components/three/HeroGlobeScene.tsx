import { useEffect, useMemo, useRef, type MutableRefObject, type PointerEvent as ReactPointerEvent } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import type { GlobeLayer, GlobeRoute, HeroGlobeSceneProps, Hub, HubId, Lang, TransportMode } from '../../types/domain';
import { HUB_MAP } from '../../data/hubs';
import { GLOBE_ROUTES } from '../../data/routes';
import { createArcCurve, generateFibonacciLandPoints, latLonToVector3 } from '../../lib/geo';
import { useReducedMotion } from '../../lib/webgl';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useViewportActive } from '../../hooks/useViewportActive';
import { SafeCanvas } from './SafeCanvas';
import { GlobeFallbackSvg } from './fallbacks/GlobeFallbackSvg';

/* ========================================================================== */
/*  Constants                                                                  */
/* ========================================================================== */

const R = 2.2;
const FOV = 40;
const DESKTOP_GLOBE_X = 1.05;

const COLORS = {
  core: '#0C1B3D',
  coreRim: '#1E3A7A',
  grid: '#7EA2E6',
  dots: '#4A78CC',
  dotsHot: '#FF8A66',
  atmosphere: '#2B5BC4',
  arcBase: '#3B66B8',
  seaA: '#FF6340',
  seaB: '#FFA088',
  landA: '#6BA3FF',
  landB: '#D6E6FF',
  coral: '#FF6340',
  white: '#FFFFFF',
} as const;

const FOCUS_WIDE = { lat: 40, lon: 55 };
const FOCUS_LOCAL = { lat: 39, lon: 58 };
const CASPIAN_HOT = { lat: 39.5, lon: 56 };

const PRIMARY_HUBS: ReadonlySet<HubId> = new Set<HubId>(['turkmenbashy', 'ashgabat']);

/** Label priority when the active layer contains more than 8 hubs. */
const LABEL_PRIORITY: HubId[] = [
  'turkmenbashy',
  'ashgabat',
  'baku',
  'istanbul',
  'rotterdam',
  'shanghai',
  'dubai',
  'tashkent',
  'aktau',
  'astrakhan',
  'almaty',
  'tehran',
  'tbilisi',
  'mary',
  'turkmenabat',
  'dashoguz',
  'balkanabat',
  'poti',
  'bandar_abbas',
];
const MAX_LABELS = 8;

type LabelAnchor = 'up' | 'down' | 'left' | 'right';
/** Per-hub badge placement to avoid collisions in the dense Caspian cluster. */
const LABEL_ANCHOR: Partial<Record<HubId, LabelAnchor>> = {
  turkmenbashy: 'up',
  ashgabat: 'down',
  baku: 'left',
  balkanabat: 'down',
  mary: 'right',
  turkmenabat: 'right',
  dashoguz: 'up',
  aktau: 'right',
  astrakhan: 'up',
  tehran: 'down',
  tbilisi: 'up',
  poti: 'left',
  istanbul: 'left',
  bandar_abbas: 'right',
  dubai: 'down',
  tashkent: 'up',
  almaty: 'up',
  rotterdam: 'up',
  shanghai: 'up',
};
const LABEL_TRANSFORM: Record<LabelAnchor, string> = {
  up: 'translate(0, -20px)',
  down: 'translate(0, 20px)',
  left: 'translate(calc(-50% - 14px), 0)',
  right: 'translate(calc(50% + 14px), 0)',
};
const INACTIVE_OPACITY = 0.08;

const isRouteInLayer = (route: GlobeRoute, layer: GlobeLayer) => layer === 'all' || route.mode === layer;

/** Euler angles (inner Y spin, outer X tilt) that bring `lat/lon` to face +Z. */
function focusAngles(lat: number, lon: number): { rotY: number; rotX: number } {
  const v = latLonToVector3(lat, lon, 1);
  return { rotY: -Math.atan2(v.x, v.z), rotX: Math.atan2(v.y, Math.hypot(v.x, v.z)) };
}

const damp = (current: number, target: number, lambda: number, dt: number) =>
  THREE.MathUtils.lerp(current, target, 1 - Math.exp(-lambda * dt));

/**
 * `generateFibonacciLandPoints(count)` samples `count` points on the whole
 * sphere and keeps only land (~30 %). To get the intended density of ~4500
 * (desktop) / ~2000 (mobile) *visible* continent dots, we measure the land
 * ratio once and resample the spiral with a proportionally larger count.
 */
function landPointsWithTarget(target: number, radius: number): Float32Array {
  const probe = generateFibonacciLandPoints(target, radius);
  const ratio = probe.length / 3 / target;
  if (ratio <= 0.01 || ratio >= 0.95) return probe;
  return generateFibonacciLandPoints(Math.round(target / ratio), radius);
}

/* ========================================================================== */
/*  Shaders                                                                    */
/* ========================================================================== */

const coreVertex = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vView = -mv.xyz;
    gl_Position = projectionMatrix * mv;
  }
`;

const coreFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform vec3 uRim;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    float f = 1.0 - max(dot(normalize(vNormal), normalize(vView)), 0.0);
    vec3 col = mix(uColor, uRim, pow(f, 2.6) * 0.85);
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

const atmosphereFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uIntensity;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    float d = dot(normalize(vNormal), normalize(vView));
    float i = pow(max(0.68 - d, 0.0), 3.0);
    // Soften to zero at the outer silhouette of the halo shell (BackSide → d ≤ 0).
    i *= smoothstep(0.0, 0.42, -d);
    gl_FragColor = vec4(uColor * i * uIntensity, i * uIntensity);
    #include <colorspace_fragment>
  }
`;

const pointsVertex = /* glsl */ `
  uniform float uSize;
  uniform float uScale;
  uniform vec3 uColor;
  uniform vec3 uHot;
  uniform vec3 uFocus;
  uniform float uTime;
  attribute float aRand;
  varying float vAlpha;
  varying vec3 vColor;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vec3 n = normalize(normalMatrix * normalize(position));
    float facing = dot(n, normalize(-mv.xyz));
    float twinkle = 0.85 + 0.15 * sin(uTime * 1.3 + aRand * 40.0);
    vAlpha = smoothstep(-0.02, 0.5, facing) * twinkle;
    float hot = smoothstep(0.982, 0.999, dot(normalize(position), uFocus));
    vColor = mix(uColor * (0.72 + 0.56 * aRand), uHot, hot * 0.4);
    gl_PointSize = uSize * (0.75 + 0.5 * aRand) * (1.0 + hot * 0.35) * uScale / -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

const pointsFragment = /* glsl */ `
  varying float vAlpha;
  varying vec3 vColor;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.12, d);
    if (a * vAlpha < 0.01) discard;
    // Bright core + soft halo → crisp, luminous dots instead of squares.
    vec3 col = vColor + vec3(0.25) * smoothstep(0.22, 0.0, d);
    gl_FragColor = vec4(col, a * vAlpha);
    #include <colorspace_fragment>
  }
`;

const arcVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const arcFragment = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;
  uniform float uOffset;
  uniform float uSpeed;
  uniform float uLen;
  uniform float uDashes;
  uniform float uKind;   // 0 = sea, 1 = land
  uniform float uGlow;   // 0 = core line, 1 = soft glow shell
  uniform vec3 uBase;
  uniform vec3 uPulseA;  // trail colour
  uniform vec3 uPulseB;  // head colour
  varying vec2 vUv;

  void main() {
    float s = vUv.x;
    float ends = smoothstep(0.0, 0.035, s) * smoothstep(1.0, 0.965, s);

    float base = 0.55;
    if (uKind > 0.5) {
      float dash = smoothstep(0.42, 0.5, fract(s * uDashes - uTime * 0.45));
      base *= mix(0.2, 1.0, dash);
    }

    float cycle = 1.0 + uLen + 0.45;
    float head = fract(uTime * uSpeed + uOffset) * cycle;
    float d = head - s;
    float trail = (d > 0.0 && d < uLen) ? 1.0 - d / uLen : 0.0;
    trail = pow(trail, 1.8);
    float spark = smoothstep(0.92, 1.0, trail);

    vec3 pulse = mix(uPulseA, uPulseB, trail) + vec3(0.35) * spark;
    float pulseGain = mix(1.5, 0.55, uGlow);
    float baseGain = mix(1.0, 0.0, uGlow);

    vec3 col = uBase * base * baseGain + pulse * trail * pulseGain;
    gl_FragColor = vec4(col, ends * uOpacity);
    #include <colorspace_fragment>
  }
`;

/* ========================================================================== */
/*  Shared interaction state (DOM handlers ↔ R3F frame loop)                   */
/* ========================================================================== */

interface InteractionState {
  dragging: boolean;
  lastX: number;
  lastT: number;
  velocity: number; // rad/s
  dragOffset: number; // rad
  lastInteraction: number; // performance.now()
  pointerX: number; // -1..1
  pointerY: number; // -1..1
  invalidate: (() => void) | null;
}

/* ========================================================================== */
/*  Globe scene (inside <Canvas>)                                              */
/* ========================================================================== */

interface GlobeProps {
  activeLayer: GlobeLayer;
  lang: Lang;
  isMobile: boolean;
  reducedMotion: boolean;
  interaction: MutableRefObject<InteractionState>;
}

interface LegMesh {
  key: string;
  mode: TransportMode;
  core: THREE.Mesh;
  glow: THREE.Mesh;
}

interface HubMarker {
  hub: Hub;
  primary: boolean;
  group: THREE.Group;
  dotMat: THREE.MeshBasicMaterial;
  ringMats: THREE.MeshBasicMaterial[];
  rings: THREE.Mesh[];
  phase: number;
  opacity: number;
}

function Globe({ activeLayer, lang, isMobile, reducedMotion, interaction }: GlobeProps) {
  const { camera, invalidate } = useThree();
  const tiltRef = useRef<THREE.Group>(null);
  const spinRef = useRef<THREE.Group>(null);
  const labelEls = useRef(new Map<HubId, HTMLDivElement>());
  const badgeWidths = useRef(new Map<HubId, number>());
  useEffect(() => {
    badgeWidths.current.clear();
  }, [lang, activeLayer]);

  useEffect(() => {
    interaction.current.invalidate = invalidate;
    return () => {
      interaction.current.invalidate = null;
    };
  }, [interaction, invalidate]);

  /* ----------------------------- shared uniforms ---------------------------- */
  const uniforms = useMemo(
    () => ({
      time: { value: 0.35 },
      modeOpacity: {
        local: { value: 1 },
        international: { value: 1 },
        maritime: { value: 1 },
      } as Record<TransportMode, { value: number }>,
    }),
    [],
  );

  /* ------------------------------ core + grid ------------------------------- */
  const core = useMemo(() => {
    const geometry = new THREE.SphereGeometry(R * 0.992, 64, 64);
    const material = new THREE.ShaderMaterial({
      vertexShader: coreVertex,
      fragmentShader: coreFragment,
      uniforms: {
        uColor: { value: new THREE.Color(COLORS.core) },
        uRim: { value: new THREE.Color(COLORS.coreRim) },
      },
    });
    return { geometry, material };
  }, []);

  const grid = useMemo(() => {
    const pts: number[] = [];
    const r = R * 1.0005;
    const push = (a: THREE.Vector3, b: THREE.Vector3) => pts.push(a.x, a.y, a.z, b.x, b.y, b.z);
    for (let lon = -180; lon < 180; lon += 15) {
      for (let lat = -84; lat < 84; lat += 3) push(latLonToVector3(lat, lon, r), latLonToVector3(lat + 3, lon, r));
    }
    for (let lat = -75; lat <= 75; lat += 15) {
      for (let lon = -180; lon < 180; lon += 3) push(latLonToVector3(lat, lon, r), latLonToVector3(lat, lon + 3, r));
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    const material = new THREE.LineBasicMaterial({
      color: COLORS.grid,
      transparent: true,
      opacity: 0.08,
      depthWrite: false,
      toneMapped: false,
    });
    return { geometry, material };
  }, []);

  /* ------------------------------ land dot cloud ---------------------------- */
  const dots = useMemo(() => {
    const positions = landPointsWithTarget(isMobile ? 2000 : 4500, R * 1.002);
    const count = positions.length / 3;
    const rand = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const x = Math.sin(i * 12.9898) * 43758.5453;
      rand[i] = x - Math.floor(x);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('aRand', new THREE.BufferAttribute(rand, 1));
    geometry.computeBoundingSphere();
    const material = new THREE.ShaderMaterial({
      vertexShader: pointsVertex,
      fragmentShader: pointsFragment,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uSize: { value: 0.032 },
        uScale: { value: 600 },
        uColor: { value: new THREE.Color(COLORS.dots) },
        uHot: { value: new THREE.Color(COLORS.dotsHot) },
        uFocus: { value: latLonToVector3(CASPIAN_HOT.lat, CASPIAN_HOT.lon, 1).normalize() },
        uTime: uniforms.time,
      },
    });
    return { geometry, material };
  }, [isMobile, uniforms]);

  /* ------------------------------- atmosphere ------------------------------- */
  const atmosphere = useMemo(() => {
    const geometry = new THREE.SphereGeometry(R * 1.12, 64, 64);
    const material = new THREE.ShaderMaterial({
      vertexShader: coreVertex,
      fragmentShader: atmosphereFragment,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uColor: { value: new THREE.Color(COLORS.atmosphere) },
        uIntensity: { value: 0.55 },
      },
    });
    return { geometry, material };
  }, []);

  /* ------------------------------- route arcs ------------------------------- */
  const legs = useMemo<LegMesh[]>(() => {
    const list: LegMesh[] = [];
    const seen = new Set<string>();
    const baseColors = { sea: new THREE.Color(COLORS.arcBase), land: new THREE.Color('#4F86E0') };
    const colors = {
      sea: [new THREE.Color(COLORS.seaA), new THREE.Color(COLORS.seaB)],
      land: [new THREE.Color(COLORS.landA), new THREE.Color(COLORS.landB)],
    } as const;

    GLOBE_ROUTES.forEach((route, ri) => {
      route.legs.forEach((leg, li) => {
        const key = `${route.mode}:${leg.from}-${leg.to}:${leg.kind}`;
        if (seen.has(key)) return;
        seen.add(key);
        const from = HUB_MAP[leg.from];
        const to = HUB_MAP[leg.to];
        if (!from || !to) return;

        const curve = createArcCurve(from, to, R);
        const length = curve.getLength();
        const segments = Math.round(THREE.MathUtils.clamp(length * 48, 32, 180));
        const pulseLen = THREE.MathUtils.clamp(0.55 / length, 0.12, 0.6);
        const cycle = 1 + pulseLen + 0.45;
        const worldSpeed = leg.kind === 'sea' ? 0.62 : 0.5;

        const makeMat = (glow: boolean) =>
          new THREE.ShaderMaterial({
            vertexShader: arcVertex,
            fragmentShader: arcFragment,
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            uniforms: {
              uTime: uniforms.time,
              uOpacity: uniforms.modeOpacity[route.mode],
              uOffset: { value: (ri * 0.37 + li * 0.21) % 1 },
              uSpeed: { value: worldSpeed / (cycle * length) },
              uLen: { value: pulseLen },
              uDashes: { value: Math.max(6, Math.round(length * 16)) },
              uKind: { value: leg.kind === 'land' ? 1 : 0 },
              uGlow: { value: glow ? 1 : 0 },
              uBase: { value: baseColors[leg.kind] },
              uPulseA: { value: colors[leg.kind][0] },
              uPulseB: { value: colors[leg.kind][1] },
            },
          });

        const coreGeo = new THREE.TubeGeometry(curve, segments, leg.kind === 'sea' ? 0.0085 : 0.007, 6, false);
        const glowGeo = new THREE.TubeGeometry(curve, segments, leg.kind === 'sea' ? 0.026 : 0.02, 8, false);
        const coreMesh = new THREE.Mesh(coreGeo, makeMat(false));
        const glowMesh = new THREE.Mesh(glowGeo, makeMat(true));
        coreMesh.renderOrder = 3;
        glowMesh.renderOrder = 2;
        list.push({ key, mode: route.mode, core: coreMesh, glow: glowMesh });
      });
    });
    return list;
  }, [uniforms]);

  /* ------------------------------- hub markers ------------------------------ */
  const hubGeo = useMemo(
    () => ({
      dot: new THREE.SphereGeometry(1, 20, 20),
      ring: new THREE.RingGeometry(0.78, 1, 64),
      thinRing: new THREE.RingGeometry(0.86, 1, 48),
    }),
    [],
  );

  const markers = useMemo<HubMarker[]>(() => {
    const ids = new Set<HubId>();
    GLOBE_ROUTES.forEach((r) => r.legs.forEach((l) => (ids.add(l.from), ids.add(l.to))));
    const zAxis = new THREE.Vector3(0, 0, 1);
    return Array.from(ids).map((id, i) => {
      const hub = HUB_MAP[id];
      const primary = PRIMARY_HUBS.has(id);
      const normal = latLonToVector3(hub.lat, hub.lon, 1).normalize();
      const group = new THREE.Group();
      group.position.copy(normal).multiplyScalar(R * 1.003);
      group.quaternion.setFromUnitVectors(zAxis, normal);

      const dotMat = new THREE.MeshBasicMaterial({
        color: primary ? COLORS.coral : COLORS.white,
        transparent: true,
        depthWrite: false,
        toneMapped: false,
      });
      const dot = new THREE.Mesh(hubGeo.dot, dotMat);
      dot.scale.setScalar(primary ? 0.036 : 0.021);
      dot.renderOrder = 5;
      group.add(dot);

      const ringMats: THREE.MeshBasicMaterial[] = [];
      const rings: THREE.Mesh[] = [];
      const ringCount = primary ? 2 : 1;
      for (let k = 0; k < ringCount; k++) {
        const mat = new THREE.MeshBasicMaterial({
          color: COLORS.coral,
          transparent: true,
          depthWrite: false,
          toneMapped: false,
          side: THREE.DoubleSide,
          blending: primary ? THREE.AdditiveBlending : THREE.NormalBlending,
        });
        const ring = new THREE.Mesh(primary ? hubGeo.ring : hubGeo.thinRing, mat);
        ring.scale.setScalar(primary ? 0.06 : 0.042);
        ring.renderOrder = 4;
        group.add(ring);
        ringMats.push(mat);
        rings.push(ring);
      }
      return { hub, primary, group, dotMat, ringMats, rings, phase: (i * 0.173) % 1, opacity: 1 };
    });
  }, [hubGeo]);

  /* --------------------------- active-layer helpers ------------------------- */
  const activeHubIds = useMemo(() => {
    const set = new Set<HubId>();
    GLOBE_ROUTES.filter((r) => isRouteInLayer(r, activeLayer)).forEach((r) =>
      r.legs.forEach((l) => (set.add(l.from), set.add(l.to))),
    );
    return set;
  }, [activeLayer]);

  const labelHubs = useMemo(() => {
    // Primary hubs first, then route destinations, then transit hubs.
    const destinations = new Set<HubId>(
      GLOBE_ROUTES.filter((r) => isRouteInLayer(r, activeLayer)).map((r) => r.destinationId),
    );
    const rank = (id: HubId) => {
      const i = LABEL_PRIORITY.indexOf(id);
      const tier = PRIMARY_HUBS.has(id) ? 0 : destinations.has(id) ? 1 : 2;
      return tier * 100 + (i === -1 ? 99 : i);
    };
    return Array.from(activeHubIds)
      .filter((id) => !HUB_MAP[id].isTransitOnly || activeLayer !== 'all')
      .sort((a, b) => rank(a) - rank(b))
      .slice(0, MAX_LABELS)
      .map((id) => HUB_MAP[id]);
  }, [activeHubIds, activeLayer]);

  const labelPositions = useMemo(() => {
    const map = new Map<HubId, THREE.Vector3>();
    labelHubs.forEach((h) => map.set(h.id, latLonToVector3(h.lat, h.lon, R * 1.004)));
    return map;
  }, [labelHubs]);

  /* --------------------------------- dispose -------------------------------- */
  useEffect(
    () => () => {
      core.geometry.dispose();
      core.material.dispose();
      grid.geometry.dispose();
      grid.material.dispose();
      atmosphere.geometry.dispose();
      atmosphere.material.dispose();
    },
    [core, grid, atmosphere],
  );
  useEffect(() => () => (dots.geometry.dispose(), dots.material.dispose()), [dots]);
  useEffect(
    () => () =>
      legs.forEach((l) => {
        l.core.geometry.dispose();
        (l.core.material as THREE.Material).dispose();
        l.glow.geometry.dispose();
        (l.glow.material as THREE.Material).dispose();
      }),
    [legs],
  );
  useEffect(
    () => () => {
      markers.forEach((m) => {
        m.dotMat.dispose();
        m.ringMats.forEach((mat) => mat.dispose());
      });
      hubGeo.dot.dispose();
      hubGeo.ring.dispose();
      hubGeo.thinRing.dispose();
    },
    [markers, hubGeo],
  );

  /* --------------------------- camera / orientation ------------------------- */
  const focus = activeLayer === 'local' ? FOCUS_LOCAL : FOCUS_WIDE;
  const targets = useMemo(() => {
    const { rotX, rotY } = focusAngles(focus.lat, focus.lon);
    const zWide = isMobile ? 7.0 : 6.2;
    const zLocal = isMobile ? 4.6 : 3.9;
    return {
      rotX,
      rotY,
      zWide,
      z: activeLayer === 'local' ? zLocal : zWide,
      globeX: isMobile ? 0 : DESKTOP_GLOBE_X,
      swayAmp: activeLayer === 'local' ? 0.1 : 0.42,
      autoSpeed: reducedMotion ? 0 : activeLayer === 'local' ? 0.015 : 0.06,
    };
  }, [activeLayer, focus.lat, focus.lon, isMobile, reducedMotion]);

  // Animation state kept in a ref to avoid re-renders.
  const anim = useRef({
    initialized: false,
    rotX: 0,
    rotY: 0,
    sway: 0,
    swayPhase: 0,
    tiltX: 0,
    tiltY: 0,
    settle: 0,
  });

  // On layer change: release the user's drag offset so the camera can refocus,
  // and (under reduced motion) render a few settling frames.
  useEffect(() => {
    interaction.current.lastInteraction = 0;
    anim.current.settle = 4;
    invalidate();
  }, [activeLayer, lang, isMobile, reducedMotion, interaction, invalidate]);

  const tmp = useMemo(
    () => ({
      world: new THREE.Vector3(),
      center: new THREE.Vector3(),
      camDir: new THREE.Vector3(),
      ndc: new THREE.Vector3(),
    }),
    [],
  );

  useFrame((state, rawDelta) => {
    const tilt = tiltRef.current;
    const spin = spinRef.current;
    if (!tilt || !spin) return;

    const dt = Math.min(rawDelta, 0.05);
    const a = anim.current;
    const it = interaction.current;
    const snap = reducedMotion || !a.initialized;
    const persp = camera as THREE.PerspectiveCamera;

    // ---- time uniform (frozen under reduced motion) ----
    if (!reducedMotion) uniforms.time.value += dt;

    // ---- layer opacity ----
    (['local', 'international', 'maritime'] as TransportMode[]).forEach((mode) => {
      const target = activeLayer === 'all' || activeLayer === mode ? 1 : INACTIVE_OPACITY;
      const u = uniforms.modeOpacity[mode];
      u.value = snap ? target : damp(u.value, target, 5, dt);
    });

    // ---- drag inertia & idle return ----
    const now = performance.now();
    if (!it.dragging) {
      if (Math.abs(it.velocity) > 1e-4 && !reducedMotion) {
        it.dragOffset += it.velocity * dt;
        it.velocity *= Math.exp(-3.2 * dt);
      } else {
        it.velocity = 0;
      }
      if (now - it.lastInteraction > 3500) {
        it.dragOffset = snap ? 0 : damp(it.dragOffset, 0, 0.9, dt);
      }
    }

    // ---- autonomous sway (peak angular speed = autoSpeed) ----
    if (targets.autoSpeed > 0) {
      a.swayPhase += (dt * targets.autoSpeed) / Math.max(targets.swayAmp, 0.01);
    }
    const swayTarget = reducedMotion ? 0 : Math.sin(a.swayPhase) * targets.swayAmp;
    a.sway = snap ? swayTarget : damp(a.sway, swayTarget, 1.5, dt);

    // ---- cursor tilt (desktop only) ----
    const tX = isMobile || reducedMotion ? 0 : it.pointerY * 0.06;
    const tY = isMobile || reducedMotion ? 0 : it.pointerX * 0.12;
    a.tiltX = snap ? tX : damp(a.tiltX, tX, 3, dt);
    a.tiltY = snap ? tY : damp(a.tiltY, tY, 3, dt);

    // ---- focus orientation ----
    a.rotX = snap ? targets.rotX : damp(a.rotX, targets.rotX, 2.4, dt);
    a.rotY = snap ? targets.rotY : damp(a.rotY, targets.rotY, 2.4, dt);

    tilt.position.x = snap ? targets.globeX : damp(tilt.position.x, targets.globeX, 3, dt);
    tilt.rotation.x = a.rotX + a.tiltX;
    spin.rotation.y = a.rotY + a.sway + it.dragOffset + a.tiltY;

    // ---- camera dolly (keeps the focus point at the same screen position) ----
    const z = snap ? targets.z : damp(persp.position.z, targets.z, 2.2, dt);
    persp.position.z = z;
    persp.position.x = targets.globeX * (1 - (z - R) / (targets.zWide - R));
    persp.position.y = 0;
    persp.updateMatrixWorld();

    // ---- point sprite scale (physical px) ----
    const dpr = state.viewport.dpr;
    // Shrink dots while dollied in so the LOCAL close-up stays crisp, not blobby.
    const zoomK = THREE.MathUtils.clamp((z - R) / (targets.zWide - R), 0.42, 1);
    dots.material.uniforms.uScale.value =
      ((state.size.height * dpr * 0.5) / Math.tan((FOV * Math.PI) / 360)) * (0.4 + 0.6 * zoomK);

    // ---- hub markers ----
    const t = uniforms.time.value;
    // Markers keep a near-constant on-screen size while the camera dollies in.
    const markerScale = zoomK;
    markers.forEach((m) => {
      const isActive = activeHubIds.has(m.hub.id);
      const target = isActive ? 1 : 0.06;
      m.opacity = snap ? target : damp(m.opacity, target, 5, dt);
      m.dotMat.opacity = m.opacity;
      m.group.scale.setScalar(markerScale * (isActive ? 1 : 0.7));
      if (m.primary) {
        m.rings.forEach((ring, k) => {
          const p = reducedMotion ? 0.35 + k * 0.3 : (t * 0.55 + m.phase + k * 0.5) % 1;
          ring.scale.setScalar(0.05 + 0.15 * p);
          m.ringMats[k].opacity = Math.pow(1 - p, 1.6) * 0.95 * m.opacity;
        });
      } else {
        m.ringMats[0].opacity = 0.85 * m.opacity;
      }
    });

    // ---- label visibility by front hemisphere: dot(normal, camDir) > 0.15 ----
    tilt.updateMatrixWorld(true);
    tmp.center.setFromMatrixPosition(tilt.matrixWorld);
    tmp.camDir.copy(persp.position).sub(tmp.center).normalize();
    labelPositions.forEach((pos, id) => {
      const el = labelEls.current.get(id);
      if (!el) return;
      tmp.world.copy(pos).applyMatrix4(spin.matrixWorld);
      tmp.ndc.copy(tmp.world).project(persp);
      tmp.world.sub(tmp.center).normalize();
      const facing = tmp.world.dot(tmp.camDir);
      const onScreen = Math.abs(tmp.ndc.x) < 0.9 && Math.abs(tmp.ndc.y) < 0.92;
      const visible = facing > 0.15 && onScreen;
      const opacity = visible ? String(Math.min(1, (facing - 0.15) / 0.15)) : '0';
      if (el.style.opacity !== opacity) el.style.opacity = opacity;
      // Flip side badges that would overflow the canvas edge (e.g. narrow mobile).
      const anchor = LABEL_ANCHOR[id] ?? 'up';
      const badge = el.firstElementChild as HTMLElement | null;
      let resolved: LabelAnchor = anchor;
      if (badge && (anchor === 'right' || anchor === 'left')) {
        const px = ((tmp.ndc.x + 1) / 2) * state.size.width;
        let bw = badgeWidths.current.get(id);
        if (!bw) {
          bw = badge.offsetWidth;
          if (bw > 0) badgeWidths.current.set(id, bw);
        }
        const w = bw + 16;
        if (anchor === 'right' && px + w > state.size.width - 6) resolved = 'up';
        else if (anchor === 'left' && px - w < 6) resolved = 'up';
      }
      const transform = LABEL_TRANSFORM[resolved];
      if (badge && badge.style.transform !== transform) badge.style.transform = transform;
    });

    a.initialized = true;
    if (reducedMotion) {
      const dragging = it.dragging;
      if (a.settle > 0) {
        a.settle -= 1;
        state.invalidate();
      } else if (dragging) {
        state.invalidate();
      }
    }
  });

  return (
    <group ref={tiltRef}>
      <group ref={spinRef}>
        <mesh geometry={core.geometry} material={core.material} renderOrder={0} />
        <lineSegments geometry={grid.geometry} material={grid.material} renderOrder={1} />
        <points geometry={dots.geometry} material={dots.material} renderOrder={1} />
        {legs.map((l) => (
          <group key={l.key}>
            <primitive object={l.glow} />
            <primitive object={l.core} />
          </group>
        ))}
        {markers.map((m) => (
          <primitive key={m.hub.id} object={m.group} />
        ))}
        {labelHubs.map((hub) => {
          const pos = labelPositions.get(hub.id)!;
          const primary = PRIMARY_HUBS.has(hub.id);
          return (
            <Html
              key={hub.id}
              position={pos}
              center
              zIndexRange={[20, 0]}
              style={{ pointerEvents: 'none' }}
            >
              <div
                ref={(el) => {
                  if (el) labelEls.current.set(hub.id, el);
                  else labelEls.current.delete(hub.id);
                }}
                style={{ opacity: 0, transition: 'opacity 250ms ease' }}
                className="pointer-events-none select-none"
              >
                <div
                  style={{ transform: LABEL_TRANSFORM[LABEL_ANCHOR[hub.id] ?? 'up'] }}
                  className={[
                    'flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-[3px]',
                    'font-mono text-[10px] font-medium uppercase leading-none tracking-[0.12em] backdrop-blur-md',
                    primary
                      ? 'border-[#FF6340]/70 bg-[#0A1633]/85 text-white shadow-[0_0_18px_rgba(255,99,64,0.35)]'
                      : 'border-[#9FB3D9]/25 bg-[#0A1633]/70 text-[#DCE6F7]',
                  ].join(' ')}
                >
                  <span
                    className={primary ? 'h-1.5 w-1.5 rounded-full bg-[#FF6340]' : 'h-1 w-1 rounded-full bg-white/80'}
                  />
                  {hub.name[lang]}
                </div>
              </div>
            </Html>
          );
        })}
      </group>
      <mesh geometry={atmosphere.geometry} material={atmosphere.material} renderOrder={6} />
    </group>
  );
}

/* ========================================================================== */
/*  Public component                                                           */
/* ========================================================================== */

export default function HeroGlobeScene({ activeLayer, lang, className }: HeroGlobeSceneProps): JSX.Element {
  const containerRef = useRef<HTMLDivElement>(null);
  const active = useViewportActive(containerRef, '150px 0px');
  const reducedMotion = useReducedMotion();
  const isMobile = useMediaQuery('(max-width: 767px), (pointer: coarse)');

  const interaction = useRef<InteractionState>({
    dragging: false,
    lastX: 0,
    lastT: 0,
    velocity: 0,
    dragOffset: 0,
    lastInteraction: 0,
    pointerX: 0,
    pointerY: 0,
    invalidate: null,
  });

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (isMobile || e.pointerType !== 'mouse' || e.button !== 0) return;
    const it = interaction.current;
    it.dragging = true;
    it.lastX = e.clientX;
    it.lastT = performance.now();
    it.velocity = 0;
    it.lastInteraction = it.lastT;
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (isMobile || e.pointerType !== 'mouse') return;
    const it = interaction.current;
    const rect = e.currentTarget.getBoundingClientRect();
    it.pointerX = THREE.MathUtils.clamp(((e.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
    it.pointerY = THREE.MathUtils.clamp(((e.clientY - rect.top) / rect.height) * 2 - 1, -1, 1);
    if (!it.dragging) return;
    const now = performance.now();
    const dx = e.clientX - it.lastX;
    const dRad = dx * 0.0055;
    const dtSec = Math.max((now - it.lastT) / 1000, 1 / 240);
    it.dragOffset += dRad;
    it.velocity = THREE.MathUtils.lerp(it.velocity, dRad / dtSec, 0.6);
    it.lastX = e.clientX;
    it.lastT = now;
    it.lastInteraction = now;
    if (reducedMotion) it.invalidate?.();
  };

  const endDrag = (e: ReactPointerEvent<HTMLDivElement>) => {
    const it = interaction.current;
    if (!it.dragging) return;
    it.dragging = false;
    it.lastInteraction = performance.now();
    // Discard stale velocity if the pointer rested before release.
    if (performance.now() - it.lastT > 80) it.velocity = 0;
    it.velocity = THREE.MathUtils.clamp(it.velocity, -4, 4);
    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
  };

  const onPointerLeave = () => {
    const it = interaction.current;
    if (!it.dragging) {
      it.pointerX = 0;
      it.pointerY = 0;
    }
  };

  const fallback = <GlobeFallbackSvg activeLayer={activeLayer} lang={lang} />;

  return (
    <div ref={containerRef} className={className ?? 'relative h-full w-full'}>
      <div
        className={['relative h-full w-full', isMobile ? '' : 'cursor-grab active:cursor-grabbing'].join(' ')}
        style={{ touchAction: 'pan-y' }}
        onPointerDown={isMobile ? undefined : onPointerDown}
        onPointerMove={isMobile ? undefined : onPointerMove}
        onPointerUp={isMobile ? undefined : endDrag}
        onPointerCancel={isMobile ? undefined : endDrag}
        onPointerLeave={isMobile ? undefined : onPointerLeave}
      >
        {/* Soft CSS glow under the globe (no post-processing). */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background: isMobile
              ? 'radial-gradient(60% 45% at 50% 50%, rgba(43,91,196,0.28) 0%, rgba(10,22,51,0) 70%)'
              : 'radial-gradient(42% 60% at 66% 50%, rgba(43,91,196,0.30) 0%, rgba(255,99,64,0.05) 45%, rgba(10,22,51,0) 72%)',
          }}
        />
        <SafeCanvas
          active={active}
          reducedMotion={reducedMotion}
          isMobile={isMobile}
          invalidateKey={`${activeLayer}-${lang}`}
          fallback={fallback}
          camera={{ position: [0, 0, isMobile ? 7.0 : 6.2], fov: FOV }}
        >
          <Globe
            activeLayer={activeLayer}
            lang={lang}
            isMobile={isMobile}
            reducedMotion={reducedMotion}
            interaction={interaction}
          />
        </SafeCanvas>
      </div>
    </div>
  );
}
