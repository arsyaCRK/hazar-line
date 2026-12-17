import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

export interface FreightTruckProps {
  reducedMotion: boolean;
}

/* Scale: 1 unit ≈ 3.2 m. Truck travels toward +X; road scrolls toward −X. */
const WHEEL_R = 0.16;
const WHEEL_W = 0.11;
const TRACK = 0.34; // half track (wheel center Z)
const ROAD_SPEED = 2.4; // units / s (stylized ~80 km/h)

const TRAILER_L = 4.25; // 13.6 m
const TRAILER_H = 1.05;
const TRAILER_W = 0.8;
const TRAILER_Y0 = 0.38; // trailer floor height
const TRAILER_X0 = -3.13; // rear end (front end at ≈ 1.12)
const CAB_X0 = 1.25; // back of the cab body
const FIFTH_WHEEL_X = 1.0;

/** Steer axle, drive axle (under the fifth wheel), 3 trailer axles. */
const AXLES_X = [2.05, FIFTH_WHEEL_X, -2.1, -2.42, -2.74];

const DISPLAY_FONT = '"Manrope Variable", "Manrope", system-ui, sans-serif';
const MONO_FONT = '"JetBrains Mono Variable", "JetBrains Mono", ui-monospace, monospace';

async function loadBrandFonts(): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return;
  try {
    await Promise.all([
      document.fonts.load(`800 96px ${DISPLAY_FONT}`, 'HAZAR LINE'),
      // exact painted string → loads the latin-ext subset for "Ş" (U+015E)
      document.fonts.load(`600 24px ${MONO_FONT}`, 'CASPIAN MULTIMODAL LOGISTICS · AŞGABAT'),
    ]);
  } catch {
    /* system font fallback */
  }
}

const ROAD_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying vec2 vPos;
  void main() {
    vUv = uv;
    vPos = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const ROAD_FRAGMENT = /* glsl */ `
  uniform float uOffset;
  uniform vec3 uAsphalt;
  uniform vec3 uAsphaltEdge;
  uniform vec3 uCoral;
  uniform vec3 uBlue;
  varying vec2 vUv;
  varying vec2 vPos;

  float band(float v, float center, float halfW) {
    float d = abs(v - center);
    float aa = fwidth(v) * 1.2;
    return 1.0 - smoothstep(halfW - aa, halfW + aa, d);
  }

  void main() {
    float x = vPos.x + uOffset;
    float y = vPos.y; // across the road (local Y → world −Z)

    vec3 col = mix(uAsphalt, uAsphaltEdge, smoothstep(0.4, 2.2, abs(y)));

    // subtle longitudinal asphalt grain
    col += 0.018 * sin(x * 23.0 + y * 3.0) * sin(y * 41.0);

    // solid blue edge lines
    float edges = band(y, 1.45, 0.025) + band(y, -1.45, 0.025);
    col = mix(col, uBlue, edges);

    // dashed coral lane dividers, scrolling with speed
    float dash = step(fract(x * 0.42), 0.48);
    float lanes = (band(y, 0.62, 0.02) + band(y, -0.62, 0.02)) * dash;
    col = mix(col, uCoral, lanes * 0.95);

    // blue chevron ticks on the shoulders (engineering look)
    float ticks = step(fract(x * 1.2), 0.08) * (band(y, 1.62, 0.07) + band(y, -1.62, 0.07));
    col = mix(col, uBlue, ticks * 0.6);

    // elliptical radial fade-out
    vec2 c = vec2(vPos.x / 7.0, vPos.y / 3.0);
    float fade = 1.0 - smoothstep(0.35, 1.0, length(c));
    gl_FragColor = vec4(col, fade);
  }
`;

function createCabGeometry(): THREE.ExtrudeGeometry {
  // Side profile (X forward, Y up), extruded across the width (Z)
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.lineTo(1.0, 0);
  s.lineTo(1.06, 0.08);
  s.lineTo(1.07, 0.34);
  s.lineTo(1.02, 0.46);
  s.lineTo(0.83, 0.98); // raked windshield
  s.quadraticCurveTo(0.78, 1.04, 0.66, 1.05);
  s.lineTo(0.22, 1.06);
  s.lineTo(0.06, 1.18); // aero roof deflector
  s.lineTo(0, 1.18);
  s.lineTo(0, 0);
  const depth = 0.74;
  const geo = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.translate(0, 0, -depth / 2);
  geo.computeVertexNormals();
  return geo;
}

function paintTrailerLivery(ctx: CanvasRenderingContext2D, withText: boolean) {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#F4F7FB');
  grad.addColorStop(1, '#DCE4F0');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  // panel seams
  ctx.fillStyle = 'rgba(23,46,100,0.08)';
  for (let x = 0; x < w; x += w / 16) ctx.fillRect(x, 0, 2, h);
  // coral longitudinal stripe + navy pinstripe
  ctx.fillStyle = '#FF6340';
  ctx.fillRect(0, h * 0.74, w, h * 0.07);
  ctx.fillStyle = '#172E64';
  ctx.fillRect(0, h * 0.84, w, h * 0.018);
  // diagonal coral accent at the front (right side of the texture on +Z face)
  ctx.beginPath();
  ctx.moveTo(w * 0.86, h * 0.74);
  ctx.lineTo(w * 0.93, 0);
  ctx.lineTo(w * 0.96, 0);
  ctx.lineTo(w * 0.89, h * 0.74);
  ctx.closePath();
  ctx.fill();
  if (!withText) return;

  // brand mark
  const mx = w * 0.07;
  const my = h * 0.26;
  ctx.fillStyle = '#172E64';
  ctx.fillRect(mx, my, 14, 74);
  ctx.fillRect(mx + 46, my, 14, 74);
  ctx.fillRect(mx, my + 30, 60, 14);
  ctx.fillStyle = '#FF6340';
  ctx.beginPath();
  ctx.arc(mx + 76, my + 9, 9, 0, Math.PI * 2);
  ctx.fill();

  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#172E64';
  ctx.font = `800 92px ${DISPLAY_FONT}`;
  if ('letterSpacing' in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '8px';
  ctx.fillText('HAZAR LINE', mx + 108, my + 40);
  if ('letterSpacing' in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '3px';
  ctx.font = `600 24px ${MONO_FONT}`;
  ctx.fillStyle = '#4A5D7E';
  ctx.fillText('CASPIAN MULTIMODAL LOGISTICS · AŞGABAT', mx + 112, my + 112);
}

export function FreightTruck({ reducedMotion }: FreightTruckProps) {
  const wheelRefs = useRef<(THREE.Group | null)[]>([]);
  const cabRef = useRef<THREE.Group>(null);
  const offsetRef = useRef(0);
  const timeRef = useRef(0);
  const invalidate = useThree((s) => s.invalidate);

  const assets = useMemo(() => {
    const liveryCanvas = document.createElement('canvas');
    liveryCanvas.width = 1024;
    liveryCanvas.height = 256;
    const lctx = liveryCanvas.getContext('2d');
    if (lctx) paintTrailerLivery(lctx, false);
    const livery = new THREE.CanvasTexture(liveryCanvas);
    livery.colorSpace = THREE.SRGBColorSpace;
    livery.anisotropy = 4;
    livery.needsUpdate = true;

    const white = new THREE.MeshStandardMaterial({ color: '#E8EEF7', roughness: 0.42, metalness: 0.1 });
    const sideMat = new THREE.MeshStandardMaterial({ map: livery, roughness: 0.42, metalness: 0.1 });
    const rearMat = new THREE.MeshStandardMaterial({ color: '#D8E2F2', roughness: 0.5, metalness: 0.15 });

    const materials = {
      white,
      side: sideMat,
      rear: rearMat,
      cab: new THREE.MeshStandardMaterial({ color: '#172E64', roughness: 0.3, metalness: 0.45 }),
      glass: new THREE.MeshStandardMaterial({ color: '#0A1633', roughness: 0.08, metalness: 0.9 }),
      led: new THREE.MeshStandardMaterial({ color: '#FF6340', emissive: '#FF6340', emissiveIntensity: 1.6 }),
      chassis: new THREE.MeshStandardMaterial({ color: '#2A4173', roughness: 0.45, metalness: 0.6 }),
      dark: new THREE.MeshStandardMaterial({ color: '#0A1633', roughness: 0.7, metalness: 0.3 }),
      tire: new THREE.MeshStandardMaterial({ color: '#080F24', roughness: 0.9, metalness: 0 }),
      rim: new THREE.MeshStandardMaterial({ color: '#5B73A1', roughness: 0.3, metalness: 0.75 }),
      steel: new THREE.MeshStandardMaterial({ color: '#9FB3D9', roughness: 0.25, metalness: 0.85 }),
      tail: new THREE.MeshStandardMaterial({ color: '#FF6340', emissive: '#FF6340', emissiveIntensity: 1.2 }),
    };

    const roadMaterial = new THREE.ShaderMaterial({
      vertexShader: ROAD_VERTEX,
      fragmentShader: ROAD_FRAGMENT,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uOffset: { value: 0 },
        uAsphalt: { value: new THREE.Color('#13265A') },
        uAsphaltEdge: { value: new THREE.Color('#0A1633') },
        uCoral: { value: new THREE.Color('#FF6340') },
        uBlue: { value: new THREE.Color('#3B66B8') },
      },
    });

    const geometries = {
      cab: createCabGeometry(),
      box: new THREE.BoxGeometry(1, 1, 1),
      trailer: new THREE.BoxGeometry(TRAILER_L, TRAILER_H, TRAILER_W),
      tire: new THREE.CylinderGeometry(WHEEL_R, WHEEL_R, WHEEL_W, 24),
      rim: new THREE.CylinderGeometry(WHEEL_R * 0.62, WHEEL_R * 0.62, WHEEL_W + 0.008, 10),
      hub: new THREE.CylinderGeometry(WHEEL_R * 0.22, WHEEL_R * 0.22, WHEEL_W + 0.02, 8),
      tank: new THREE.CylinderGeometry(0.1, 0.1, 0.42, 16),
      road: new THREE.PlaneGeometry(14, 6, 1, 1),
    };

    // Box face order: +X (front), −X (rear doors), +Y, −Y, +Z, −Z
    const trailerMaterials = [white, rearMat, white, materials.dark, sideMat, sideMat];

    return { liveryCanvas, livery, materials, roadMaterial, geometries, trailerMaterials };
  }, []);

  useEffect(() => {
    let cancelled = false;
    void loadBrandFonts().then(() => {
      if (cancelled) return;
      const ctx = assets.liveryCanvas.getContext('2d');
      if (!ctx) return;
      paintTrailerLivery(ctx, true);
      assets.livery.needsUpdate = true;
      invalidate();
    });
    return () => {
      cancelled = true;
    };
  }, [assets, invalidate]);

  useEffect(
    () => () => {
      assets.livery.dispose();
      assets.roadMaterial.dispose();
      Object.values(assets.materials).forEach((m) => m.dispose());
      Object.values(assets.geometries).forEach((g) => g.dispose());
    },
    [assets],
  );

  useFrame((_, delta) => {
    if (reducedMotion) return;
    const dt = Math.min(delta, 0.1);
    timeRef.current += dt;
    offsetRef.current = (offsetRef.current + ROAD_SPEED * dt) % 1000;
    assets.roadMaterial.uniforms.uOffset.value = offsetRef.current;
    // wheels roll toward +X → negative rotation about Z, ω = v / r
    const angle = -offsetRef.current / WHEEL_R;
    wheelRefs.current.forEach((w) => {
      if (w) w.rotation.z = angle;
    });
    // micro suspension bounce on the cab
    if (cabRef.current) {
      const t = timeRef.current;
      cabRef.current.position.y = 0.006 * Math.sin(t * 9.0) + 0.004 * Math.sin(t * 13.7);
      cabRef.current.rotation.z = 0.004 * Math.sin(t * 7.3);
    }
  });

  const { materials: m, geometries: g } = assets;
  const cabY = 0.3;
  const trailerCX = TRAILER_X0 + TRAILER_L / 2;
  const trailerCY = TRAILER_Y0 + TRAILER_H / 2;

  // windshield placement along the raked segment (1.02,0.46) → (0.83,0.98)
  const wsA = new THREE.Vector2(1.02, 0.46);
  const wsB = new THREE.Vector2(0.83, 0.98);
  const wsMid = wsA.clone().add(wsB).multiplyScalar(0.5);
  const wsLen = wsA.distanceTo(wsB);
  const wsAngle = Math.atan2(wsB.y - wsA.y, wsB.x - wsA.x) - Math.PI / 2;

  return (
    <group position-x={0.35}>
      {/* Highway */}
      <mesh geometry={g.road} material={assets.roadMaterial} rotation-x={-Math.PI / 2} position={[0, 0.001, 0]} renderOrder={-1} />

      {/* ------------ Semi-trailer ------------ */}
      <mesh geometry={g.trailer} material={assets.trailerMaterials} position={[trailerCX, trailerCY, 0]} />
      {/* roof cap & corner rails */}
      <mesh geometry={g.box} material={m.rear} position={[trailerCX, TRAILER_Y0 + TRAILER_H + 0.008, 0]} scale={[TRAILER_L + 0.01, 0.016, TRAILER_W + 0.01]} />
      {[TRAILER_W / 2, -TRAILER_W / 2].map((z) => (
        <mesh key={`sr${z}`} geometry={g.box} material={m.chassis} position={[trailerCX, TRAILER_Y0 - 0.02, z]} scale={[TRAILER_L, 0.05, 0.03]} />
      ))}
      {/* trailer chassis rails */}
      {[0.22, -0.22].map((z) => (
        <mesh key={`tc${z}`} geometry={g.box} material={m.dark} position={[trailerCX + 0.1, TRAILER_Y0 - 0.07, z]} scale={[TRAILER_L - 0.2, 0.08, 0.06]} />
      ))}
      {/* landing gear */}
      {[0.28, -0.28].map((z) => (
        <mesh key={`lg${z}`} geometry={g.box} material={m.steel} position={[0.3, TRAILER_Y0 - 0.15, z]} scale={[0.04, 0.22, 0.04]} />
      ))}
      {/* side underrun guards */}
      {[TRAILER_W / 2 - 0.02, -TRAILER_W / 2 + 0.02].map((z) => (
        <mesh key={`sg${z}`} geometry={g.box} material={m.chassis} position={[-0.75, TRAILER_Y0 - 0.14, z]} scale={[2.0, 0.035, 0.02]} />
      ))}
      {/* rear doors detail */}
      <mesh geometry={g.box} material={m.dark} position={[TRAILER_X0 - 0.004, trailerCY, 0]} scale={[0.01, TRAILER_H - 0.06, 0.012]} />
      {[-0.22, -0.08, 0.08, 0.22].map((z) => (
        <mesh key={`rb${z}`} geometry={g.box} material={m.steel} position={[TRAILER_X0 - 0.012, trailerCY, z]} scale={[0.012, TRAILER_H - 0.12, 0.014]} />
      ))}
      {/* rear underrun bar + tail lights */}
      <mesh geometry={g.box} material={m.chassis} position={[TRAILER_X0 + 0.04, 0.2, 0]} scale={[0.04, 0.05, TRAILER_W - 0.06]} />
      {[0.3, -0.3].map((z) => (
        <mesh key={`tl${z}`} geometry={g.box} material={m.tail} position={[TRAILER_X0 - 0.01, TRAILER_Y0 - 0.06, z]} scale={[0.02, 0.05, 0.14]} />
      ))}
      <mesh geometry={g.box} material={m.tail} position={[TRAILER_X0 - 0.008, TRAILER_Y0 + TRAILER_H - 0.03, 0]} scale={[0.012, 0.018, TRAILER_W - 0.1]} />

      {/* ------------ Tractor ------------ */}
      {/* chassis frame */}
      {[0.2, -0.2].map((z) => (
        <mesh key={`cf${z}`} geometry={g.box} material={m.dark} position={[1.575, 0.25, z]} scale={[1.55, 0.09, 0.06]} />
      ))}
      {/* fifth wheel */}
      <mesh geometry={g.box} material={m.steel} position={[FIFTH_WHEEL_X, 0.31, 0]} scale={[0.34, 0.03, 0.4]} />
      {/* fuel tanks */}
      {[0.32, -0.32].map((z) => (
        <mesh key={`ft${z}`} geometry={g.tank} material={m.chassis} position={[1.5, 0.21, z]} rotation-z={Math.PI / 2} />
      ))}
      {/* exhaust stacks */}
      <mesh geometry={g.box} material={m.steel} position={[CAB_X0 - 0.02, 0.92, 0.3]} scale={[0.04, 0.9, 0.04]} />

      <group ref={cabRef} position={[CAB_X0, cabY, 0]}>
        <mesh geometry={g.cab} material={m.cab} />
        {/* panoramic windshield on the raked face */}
        <mesh
          geometry={g.box}
          material={m.glass}
          position={[wsMid.x + 0.012, wsMid.y, 0]}
          rotation-z={wsAngle}
          scale={[0.012, wsLen * 0.9, 0.7]}
        />
        {/* side windows */}
        {[0.392, -0.392].map((z) => (
          <mesh key={`sw${z}`} geometry={g.box} material={m.glass} position={[0.66, 0.76, z]} scale={[0.3, 0.26, 0.01]} />
        ))}
        {/* door seam & handle */}
        {[0.393, -0.393].map((z) => (
          <group key={`ds${z}`}>
            <mesh geometry={g.box} material={m.dark} position={[0.48, 0.45, z]} scale={[0.008, 0.6, 0.006]} />
            <mesh geometry={g.box} material={m.steel} position={[0.55, 0.56, z * 1.005]} scale={[0.06, 0.012, 0.006]} />
            {/* coral cab stripe */}
            <mesh geometry={g.box} material={m.led} position={[0.55, 0.3, z * 1.003]} scale={[1.0, 0.025, 0.004]} />
          </group>
        ))}
        {/* grille */}
        <mesh geometry={g.box} material={m.dark} position={[1.085, 0.22, 0]} scale={[0.01, 0.18, 0.5]} />
        {[0.16, 0.2, 0.24, 0.28].map((y) => (
          <mesh key={`gr${y}`} geometry={g.box} material={m.chassis} position={[1.09, y, 0]} scale={[0.008, 0.008, 0.48]} />
        ))}
        {/* LED headlight strip */}
        <mesh geometry={g.box} material={m.led} position={[1.088, 0.38, 0]} scale={[0.012, 0.022, 0.72]} />
        {[0.3, -0.3].map((z) => (
          <mesh key={`hl${z}`} geometry={g.box} material={m.led} position={[1.088, 0.12, z]} scale={[0.012, 0.03, 0.12]} />
        ))}
        {/* bumper */}
        <mesh geometry={g.box} material={m.chassis} position={[1.06, 0.03, 0]} scale={[0.06, 0.08, 0.8]} />
        {/* mirrors */}
        {[0.45, -0.45].map((z) => (
          <mesh key={`mr${z}`} geometry={g.box} material={m.dark} position={[0.9, 0.82, z]} scale={[0.03, 0.16, 0.03]} />
        ))}
        {/* roof marker lights */}
        {[-0.24, -0.08, 0.08, 0.24].map((z) => (
          <mesh key={`rm${z}`} geometry={g.box} material={m.led} position={[0.7, 1.065, z]} scale={[0.04, 0.012, 0.05]} />
        ))}
      </group>

      {/* ------------ 5 axles / 10 wheels ------------ */}
      {AXLES_X.flatMap((x, ai) =>
        [TRACK, -TRACK].map((z, si) => (
          <group
            key={`w${ai}${si}`}
            ref={(el) => {
              wheelRefs.current[ai * 2 + si] = el;
            }}
            position={[x, WHEEL_R, z]}
          >
            <mesh geometry={g.tire} material={m.tire} rotation-x={Math.PI / 2} />
            <mesh geometry={g.rim} material={m.rim} rotation-x={Math.PI / 2} />
            <mesh geometry={g.hub} material={m.steel} rotation-x={Math.PI / 2} />
            {/* rim spokes make rotation readable */}
            <mesh geometry={g.box} material={m.steel} position={[0, 0, Math.sign(z) * (WHEEL_W / 2 + 0.006)]} scale={[WHEEL_R * 1.1, 0.018, 0.004]} />
            <mesh geometry={g.box} material={m.steel} position={[0, 0, Math.sign(z) * (WHEEL_W / 2 + 0.006)]} scale={[0.018, WHEEL_R * 1.1, 0.004]} />
          </group>
        )),
      )}
      {/* axle beams */}
      {AXLES_X.map((x) => (
        <mesh key={`ax${x}`} geometry={g.box} material={m.dark} position={[x, WHEEL_R, 0]} scale={[0.04, 0.04, TRACK * 2]} />
      ))}
      {/* mudflaps & fenders */}
      {[TRACK, -TRACK].map((z) => (
        <group key={`fd${z}`}>
          <mesh geometry={g.box} material={m.dark} position={[AXLES_X[0], WHEEL_R * 2 + 0.03, z]} scale={[0.4, 0.02, WHEEL_W + 0.03]} />
          <mesh geometry={g.box} material={m.dark} position={[AXLES_X[4] - 0.22, 0.17, z]} scale={[0.012, 0.18, WHEEL_W + 0.02]} />
        </group>
      ))}
    </group>
  );
}

export default FreightTruck;
