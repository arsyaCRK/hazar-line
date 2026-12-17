import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export interface ContainerShipProps {
  isMobile: boolean;
  reducedMotion: boolean;
}

/* ------------------------------------------------------------------ */
/* Wave model — shared by the GLSL vertex shader and the JS ship motion */
/* ------------------------------------------------------------------ */

const W1 = { amp: 0.055, kx: 0.85, ky: 0.25, speed: 1.05 };
const W2 = { amp: 0.035, kx: -0.35, ky: 1.25, speed: 1.35 };
const W3 = { amp: 0.018, kx: 1.9, ky: 1.6, speed: 2.1 };

function waveHeight(x: number, y: number, t: number): number {
  return (
    W1.amp * Math.sin(W1.kx * x + W1.ky * y + W1.speed * t) +
    W2.amp * Math.sin(W2.kx * x + W2.ky * y + W2.speed * t) +
    W3.amp * Math.sin(W3.kx * x + W3.ky * y + W3.speed * t)
  );
}

const glslWave = (w: typeof W1) =>
  `vec4(${w.amp.toFixed(4)}, ${w.kx.toFixed(4)}, ${w.ky.toFixed(4)}, ${w.speed.toFixed(4)})`;

const SEA_VERTEX = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;
  varying float vHeight;
  varying vec3 vNormalW;
  varying vec3 vWorldPos;

  const vec4 W1 = ${glslWave(W1)};
  const vec4 W2 = ${glslWave(W2)};
  const vec4 W3 = ${glslWave(W3)};

  float wave(vec4 w, vec2 p, out vec2 grad) {
    float phase = w.y * p.x + w.z * p.y + w.w * uTime;
    float c = cos(phase);
    grad += vec2(w.x * w.y * c, w.x * w.z * c);
    return w.x * sin(phase);
  }

  void main() {
    vUv = uv;
    vec3 pos = position;
    vec2 grad = vec2(0.0);
    float h = wave(W1, pos.xy, grad) + wave(W2, pos.xy, grad) + wave(W3, pos.xy, grad);
    pos.z += h;
    vHeight = h;
    // local normal of z = h(x, y) is (-dh/dx, -dh/dy, 1)
    vec3 n = normalize(vec3(-grad.x, -grad.y, 1.0));
    vNormalW = normalize(mat3(modelMatrix) * n);
    vec4 world = modelMatrix * vec4(pos, 1.0);
    vWorldPos = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const SEA_FRAGMENT = /* glsl */ `
  uniform vec3 uDeep;
  uniform vec3 uMid;
  uniform vec3 uCrest;
  uniform vec3 uCoral;
  varying vec2 vUv;
  varying float vHeight;
  varying vec3 vNormalW;
  varying vec3 vWorldPos;

  void main() {
    vec2 c = vUv - 0.5;
    float dist = length(c) * 2.0;

    // deep navy gradient, lighter toward the hull
    vec3 col = mix(uMid, uDeep, smoothstep(0.05, 0.95, dist));

    // soft pale crests
    float crest = smoothstep(0.02, 0.085, vHeight);
    col = mix(col, uCrest, crest * 0.4);

    // studio key light specular + fresnel sheen
    vec3 n = normalize(vNormalW);
    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    vec3 keyDir = normalize(vec3(6.0, 8.0, 6.0));
    vec3 halfV = normalize(keyDir + viewDir);
    float spec = pow(max(dot(n, halfV), 0.0), 90.0);
    float fres = pow(1.0 - max(dot(n, viewDir), 0.0), 3.0);
    col += vec3(0.85, 0.9, 1.0) * spec * 0.55;
    col += uCrest * fres * 0.18;

    // coral rim reflection from the back light
    vec3 rimDir = normalize(vec3(-6.0, 3.0, -5.0));
    float rim = pow(max(dot(reflect(-viewDir, n), rimDir), 0.0), 64.0);
    col += uCoral * rim * 0.12;

    // fine engineering contour lines on the water
    float lines = abs(fract(vHeight * 60.0) - 0.5);
    col += uCrest * (1.0 - smoothstep(0.0, 0.06, lines)) * 0.04;

    float alpha = 1.0 - smoothstep(0.38, 0.98, dist);
    gl_FragColor = vec4(col, alpha * 0.96);
  }
`;

/* ------------------------------------------------------------------ */
/* Geometry factories                                                  */
/* ------------------------------------------------------------------ */

const SHIP_STERN_X = -2.75;
const SHIP_BOW_X = 3.05;
const HALF_BEAM = 0.46;

/** Plan-view (top-down) silhouette of the hull: transom stern, parallel midship, sharp bow. */
function createHullPlan(scale = 1): THREE.Shape {
  const b = HALF_BEAM * scale;
  const s = new THREE.Shape();
  s.moveTo(SHIP_STERN_X + 0.08, -b * 0.86);
  s.quadraticCurveTo(SHIP_STERN_X, -b * 0.82, SHIP_STERN_X, -b * 0.55);
  s.lineTo(SHIP_STERN_X, b * 0.55);
  s.quadraticCurveTo(SHIP_STERN_X, b * 0.82, SHIP_STERN_X + 0.08, b * 0.86);
  s.quadraticCurveTo(-2.2, b, -1.6, b);
  s.lineTo(1.35, b);
  s.bezierCurveTo(2.25, b, 2.75, b * 0.55, SHIP_BOW_X * (0.985 + 0.015 * scale), 0);
  s.bezierCurveTo(2.75, -b * 0.55, 2.25, -b, 1.35, -b);
  s.lineTo(-1.6, -b);
  s.quadraticCurveTo(-2.2, -b, SHIP_STERN_X + 0.08, -b * 0.86);
  return s;
}

/** Extrudes a plan shape vertically between y0 and y1 (shape Y maps to world -Z). */
function extrudePlan(shape: THREE.Shape, y0: number, y1: number, bevel = 0.02): THREE.ExtrudeGeometry {
  const depth = Math.max(0.001, y1 - y0 - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 24,
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, y0 + bevel, 0);
  geo.computeVertexNormals();
  return geo;
}

interface ContainerSlot {
  x: number;
  y: number;
  z: number;
  color: THREE.Color;
}

const CONTAINER_COLORS = ['#172E64', '#26498F', '#FF6340', '#D8E2F2', '#172E64', '#26498F'];
const BOX_L = 0.4;
const BOX_H = 0.15;
const BOX_W = 0.15;
const DECK_Y = 0.32;

function seededRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** Deterministic stowage plan: 8 bays × up to 5 rows, stacks of 1–3 tiers → 44 boxes. */
function createStowagePlan(): ContainerSlot[] {
  const rnd = seededRandom(408219);
  const bays = [-1.25, -0.8, -0.35, 0.1, 0.55, 1.0, 1.45, 1.9];
  const slots: ContainerSlot[] = [];
  const target = 44;
  const stacks: { x: number; z: number; tiers: number }[] = [];

  bays.forEach((x, bi) => {
    const rows = bi === bays.length - 1 ? 3 : 5;
    for (let r = 0; r < rows; r += 1) {
      const z = (r - (rows - 1) / 2) * (BOX_W + 0.012);
      const centerBias = rows === 5 && r > 0 && r < 4 ? 1 : 0;
      const tiers = Math.max(1, Math.min(3, Math.round(0.6 + rnd() * 1.4 + centerBias * 0.6)));
      stacks.push({ x, z, tiers });
    }
  });

  // normalize total boxes to the target count (trim from outer rows first)
  let total = stacks.reduce((sum, s) => sum + s.tiers, 0);
  for (let i = stacks.length - 1; total > target && i >= 0; i -= 1) {
    if (stacks[i].tiers > 1) {
      stacks[i].tiers -= 1;
      total -= 1;
    }
  }
  for (let i = 0; total < target && i < stacks.length; i += 1) {
    if (stacks[i].tiers < 3) {
      stacks[i].tiers += 1;
      total += 1;
    }
  }

  const colorPool = CONTAINER_COLORS.map((c) => new THREE.Color(c));
  stacks.forEach((s) => {
    for (let t = 0; t < s.tiers; t += 1) {
      slots.push({
        x: s.x,
        y: DECK_Y + BOX_H / 2 + t * (BOX_H + 0.006),
        z: s.z,
        color: colorPool[Math.floor(rnd() * colorPool.length)].clone(),
      });
    }
  });
  return slots;
}

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

export function ContainerShip({ isMobile, reducedMotion }: ContainerShipProps) {
  const shipRef = useRef<THREE.Group>(null);
  const radarRef = useRef<THREE.Group>(null);
  const containersRef = useRef<THREE.InstancedMesh>(null);
  const timeRef = useRef(0);

  const segments = isMobile ? 24 : 48;

  const seaGeometry = useMemo(() => new THREE.PlaneGeometry(14, 14, segments, segments), [segments]);

  const seaMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: SEA_VERTEX,
        fragmentShader: SEA_FRAGMENT,
        transparent: true,
        depthWrite: false,
        uniforms: {
          uTime: { value: 0 },
          uDeep: { value: new THREE.Color('#0A1633') },
          uMid: { value: new THREE.Color('#172E64') },
          uCrest: { value: new THREE.Color('#9FB3D9') },
          uCoral: { value: new THREE.Color('#FF6340') },
        },
      }),
    [],
  );

  const parts = useMemo(() => {
    const hullPlan = createHullPlan(1);
    const lowerPlan = createHullPlan(0.9);
    const deckPlan = createHullPlan(0.93);

    const geometries = {
      hullUpper: extrudePlan(hullPlan, 0.02, DECK_Y, 0.025),
      hullLower: extrudePlan(lowerPlan, -0.34, 0.05, 0.03),
      deck: extrudePlan(deckPlan, DECK_Y - 0.01, DECK_Y + 0.012, 0),
      bootTop: extrudePlan(createHullPlan(1.012), 0.0, 0.045, 0),
      bulb: new THREE.SphereGeometry(0.11, 20, 14),
      box: new THREE.BoxGeometry(1, 1, 1),
      cylinder: new THREE.CylinderGeometry(1, 1, 1, 18),
      light: new THREE.SphereGeometry(0.022, 10, 8),
      container: new THREE.BoxGeometry(BOX_L, BOX_H, BOX_W),
    };

    const materials = {
      hull: new THREE.MeshStandardMaterial({ color: '#0E1F47', metalness: 0.35, roughness: 0.42 }),
      coral: new THREE.MeshStandardMaterial({ color: '#FF6340', metalness: 0.15, roughness: 0.45 }),
      boot: new THREE.MeshStandardMaterial({
        color: '#FF6340',
        emissive: '#FF6340',
        emissiveIntensity: 0.25,
        roughness: 0.4,
      }),
      deck: new THREE.MeshStandardMaterial({ color: '#1C356E', metalness: 0.2, roughness: 0.7 }),
      white: new THREE.MeshStandardMaterial({ color: '#E8EEF7', metalness: 0.1, roughness: 0.38 }),
      glass: new THREE.MeshStandardMaterial({ color: '#0A1633', metalness: 0.8, roughness: 0.12 }),
      steel: new THREE.MeshStandardMaterial({ color: '#9FB3D9', metalness: 0.7, roughness: 0.3 }),
      dark: new THREE.MeshStandardMaterial({ color: '#0A1633', metalness: 0.3, roughness: 0.6 }),
      container: new THREE.MeshStandardMaterial({ color: '#FFFFFF', metalness: 0.25, roughness: 0.55 }),
      redLight: new THREE.MeshBasicMaterial({ color: '#FF3B30' }),
      greenLight: new THREE.MeshBasicMaterial({ color: '#34E39A' }),
      whiteLight: new THREE.MeshBasicMaterial({ color: '#FFFFFF' }),
    };

    return { geometries, materials };
  }, []);

  const stowage = useMemo(() => createStowagePlan(), []);

  useLayoutEffect(() => {
    const mesh = containersRef.current;
    if (!mesh) return;
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const scl = new THREE.Vector3(1, 1, 1);
    stowage.forEach((slot, i) => {
      // subtle height variance (HC vs standard) for a richer silhouette
      scl.set(1, i % 5 === 0 ? 1.08 : 1, 1);
      m.compose(new THREE.Vector3(slot.x, slot.y, slot.z), q, scl);
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, slot.color);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [stowage]);

  useEffect(() => () => seaGeometry.dispose(), [seaGeometry]);
  useEffect(() => () => seaMaterial.dispose(), [seaMaterial]);
  useEffect(
    () => () => {
      Object.values(parts.geometries).forEach((g) => g.dispose());
      Object.values(parts.materials).forEach((m) => m.dispose());
    },
    [parts],
  );

  useFrame((_, delta) => {
    if (!reducedMotion) timeRef.current += Math.min(delta, 0.1);
    const t = timeRef.current;
    seaMaterial.uniforms.uTime.value = t;

    const ship = shipRef.current;
    if (ship) {
      if (reducedMotion) {
        ship.position.y = 0;
        ship.rotation.set(0, 0, 0);
      } else {
        // sample the same wave field at bow / stern / port / starboard
        const h0 = waveHeight(0, 0, t);
        const hBow = waveHeight(1.6, 0, t);
        const hStern = waveHeight(-1.6, 0, t);
        const hPort = waveHeight(0, 0.45, t);
        const hStar = waveHeight(0, -0.45, t);
        ship.position.y = h0 * 0.6;
        ship.rotation.z = THREE.MathUtils.clamp((hBow - hStern) * 0.55, -0.035, 0.035);
        ship.rotation.x = THREE.MathUtils.clamp((hPort - hStar) * 0.4, -0.035, 0.035);
      }
    }
    if (radarRef.current && !reducedMotion) radarRef.current.rotation.y = t * 1.6;
  });

  const { geometries: g, materials: mat } = parts;
  const SUPER_X = -2.05;

  return (
    <group>
      {/* Procedural sea (plane local Z → world Y) */}
      <mesh geometry={seaGeometry} material={seaMaterial} rotation-x={-Math.PI / 2} renderOrder={-1} />

      <group ref={shipRef}>
        {/* Hull */}
        <mesh geometry={g.hullUpper} material={mat.hull} />
        <mesh geometry={g.hullLower} material={mat.coral} />
        <mesh geometry={g.bootTop} material={mat.boot} />
        <mesh geometry={g.deck} material={mat.deck} />
        {/* Bulbous bow */}
        <mesh geometry={g.bulb} material={mat.coral} position={[2.86, -0.2, 0]} scale={[2.0, 0.85, 0.8]} />

        {/* Hatch coamings under container bays */}
        {[-1.25, -0.8, -0.35, 0.1, 0.55, 1.0, 1.45, 1.9].map((x) => (
          <mesh
            key={x}
            geometry={g.box}
            material={mat.dark}
            position={[x, DECK_Y + 0.004, 0]}
            scale={[BOX_L + 0.02, 0.012, x > 1.8 ? 0.52 : 0.82]}
          />
        ))}

        {/* Deck containers — single InstancedMesh */}
        <instancedMesh
          ref={containersRef}
          args={[g.container, mat.container, stowage.length]}
          castShadow={false}
          receiveShadow={false}
        />

        {/* Forecastle + mast */}
        <mesh geometry={g.box} material={mat.white} position={[2.45, DECK_Y + 0.05, 0]} scale={[0.32, 0.1, 0.5]} />
        <mesh geometry={g.cylinder} material={mat.steel} position={[2.5, DECK_Y + 0.3, 0]} scale={[0.012, 0.45, 0.012]} />
        <mesh geometry={g.light} material={mat.whiteLight} position={[2.5, DECK_Y + 0.54, 0]} />

        {/* Superstructure — tiered accommodation block */}
        <group position={[SUPER_X, DECK_Y, 0]}>
          <mesh geometry={g.box} material={mat.white} position={[0, 0.14, 0]} scale={[0.5, 0.28, 0.78]} />
          <mesh geometry={g.box} material={mat.white} position={[0.02, 0.38, 0]} scale={[0.44, 0.2, 0.72]} />
          <mesh geometry={g.box} material={mat.white} position={[0.04, 0.56, 0]} scale={[0.4, 0.16, 0.66]} />
          {/* Navigation bridge with wings */}
          <mesh geometry={g.box} material={mat.white} position={[0.08, 0.72, 0]} scale={[0.34, 0.15, 1.0]} />
          <mesh geometry={g.box} material={mat.glass} position={[0.252, 0.735, 0]} scale={[0.012, 0.07, 0.98]} />
          <mesh geometry={g.box} material={mat.glass} position={[0.08, 0.735, 0.501]} scale={[0.3, 0.07, 0.01]} />
          <mesh geometry={g.box} material={mat.glass} position={[0.08, 0.735, -0.501]} scale={[0.3, 0.07, 0.01]} />
          {/* Window rows on lower tiers */}
          {[0.16, 0.38, 0.56].map((y, i) => (
            <mesh
              key={y}
              geometry={g.box}
              material={mat.glass}
              position={[0.252 - i * 0.02 + (i === 0 ? 0 : -0.01), y, 0]}
              scale={[0.008, 0.035, 0.6 - i * 0.06]}
            />
          ))}
          {/* Bridge roof */}
          <mesh geometry={g.box} material={mat.dark} position={[0.08, 0.805, 0]} scale={[0.36, 0.015, 1.02]} />
          {/* Radar mast */}
          <mesh geometry={g.cylinder} material={mat.steel} position={[0.05, 0.98, 0]} scale={[0.014, 0.34, 0.014]} />
          <mesh geometry={g.box} material={mat.steel} position={[0.05, 1.05, 0]} scale={[0.02, 0.012, 0.3]} />
          <group ref={radarRef} position={[0.05, 1.16, 0]}>
            <mesh geometry={g.box} material={mat.white} scale={[0.22, 0.018, 0.03]} />
          </group>
          {/* Navigation lights: port (−Z) red, starboard (+Z) green, masthead white */}
          <mesh geometry={g.light} material={mat.redLight} position={[0.12, 0.75, -0.52]} />
          <mesh geometry={g.light} material={mat.greenLight} position={[0.12, 0.75, 0.52]} />
          <mesh geometry={g.light} material={mat.whiteLight} position={[0.05, 1.2, 0]} />
        </group>

        {/* Funnel with coral band */}
        <group position={[SUPER_X - 0.38, DECK_Y, 0]} rotation-z={0.08}>
          <mesh geometry={g.box} material={mat.white} position={[0, 0.5, 0]} scale={[0.22, 0.6, 0.26]} />
          <mesh geometry={g.box} material={mat.coral} position={[0, 0.66, 0]} scale={[0.226, 0.1, 0.266]} />
          <mesh geometry={g.box} material={mat.dark} position={[0, 0.815, 0]} scale={[0.2, 0.03, 0.24]} />
        </group>

        {/* Stern light */}
        <mesh geometry={g.light} material={mat.whiteLight} position={[SHIP_STERN_X + 0.02, DECK_Y + 0.05, 0]} />
      </group>
    </group>
  );
}

export default ContainerShip;
