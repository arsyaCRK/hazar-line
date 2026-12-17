import { useEffect, useLayoutEffect, useMemo, useRef, type MutableRefObject, type PointerEvent as ReactPointerEvent } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { DirectionsStageSceneProps, TransportMode } from '../../types/domain';
import { SafeCanvas } from './SafeCanvas';
import { DirectionFallbackSvg } from './fallbacks/DirectionFallbackSvg';
import { ContainerShip } from './models/ContainerShip';
import { IsoContainer } from './models/IsoContainer';
import { FreightTruck } from './models/FreightTruck';
import { useViewportActive } from '../../hooks/useViewportActive';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useReducedMotion } from '../../lib/webgl';

const MODES: TransportMode[] = ['local', 'international', 'maritime'];

/** Per-model resting placement on the stage. */
const STAGE_LAYOUT: Record<TransportMode, { y: number; rotY: number; scale: number }> = {
  local: { y: -0.82, rotY: -0.08, scale: 1.0 },
  international: { y: 0.1, rotY: 0.16, scale: 1.18 },
  maritime: { y: -0.32, rotY: -0.1, scale: 1.12 },
};

const CAMERA_POS: [number, number, number] = [4.6, 2.5, 7.0];
const CAMERA_TARGET = new THREE.Vector3(0, -0.2, 0);
const CAMERA_FOV = 34;

/** λ for THREE.MathUtils.damp → ~99 % settled after ≈ 0.45 s. */
const SWITCH_LAMBDA = 10;
const PARALLAX_LAMBDA = 4;

interface PointerState {
  x: number;
  y: number;
}

/* ------------------------------------------------------------------ */
/* Fading engineering grid                                             */
/* ------------------------------------------------------------------ */

const GRID_VERTEX = /* glsl */ `
  varying vec2 vPos;
  void main() {
    vPos = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const GRID_FRAGMENT = /* glsl */ `
  uniform vec3 uMinor;
  uniform vec3 uMajor;
  uniform vec3 uAxis;
  varying vec2 vPos;

  float gridLine(vec2 p, float step, float width) {
    vec2 g = abs(fract(p / step - 0.5) - 0.5) / (fwidth(p / step) * width);
    return 1.0 - min(min(g.x, g.y), 1.0);
  }

  void main() {
    float minor = gridLine(vPos, 0.5, 1.0);
    float major = gridLine(vPos, 2.5, 1.4);
    vec2 axisD = abs(vPos) / (fwidth(vPos) * 1.6);
    float axis = 1.0 - min(min(axisD.x, axisD.y), 1.0);

    vec3 col = uMinor;
    float a = minor * 0.16;
    col = mix(col, uMajor, major);
    a = max(a, major * 0.34);
    col = mix(col, uAxis, axis);
    a = max(a, axis * 0.42);

    float fade = 1.0 - smoothstep(2.5, 10.0, length(vPos));
    gl_FragColor = vec4(col, a * fade);
  }
`;

function EngineeringGrid() {
  const { geometry, material } = useMemo(
    () => ({
      geometry: new THREE.PlaneGeometry(24, 24, 1, 1),
      material: new THREE.ShaderMaterial({
        vertexShader: GRID_VERTEX,
        fragmentShader: GRID_FRAGMENT,
        transparent: true,
        depthWrite: false,
        uniforms: {
          uMinor: { value: new THREE.Color('#3B66B8') },
          uMajor: { value: new THREE.Color('#5B83D1') },
          uAxis: { value: new THREE.Color('#FF6340') },
        },
      }),
    }),
    [],
  );

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  return <mesh geometry={geometry} material={material} rotation-x={-Math.PI / 2} position-y={-1.1} renderOrder={-2} />;
}

/* ------------------------------------------------------------------ */
/* Procedural studio environment (no HDRI files)                       */
/* ------------------------------------------------------------------ */

function StudioEnvironment() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const envRT = pmrem.fromScene(room, 0.04);
    const prevEnv = scene.environment;
    const prevIntensity = scene.environmentIntensity;
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.42;
    return () => {
      scene.environment = prevEnv;
      scene.environmentIntensity = prevIntensity;
      envRT.dispose();
      room.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);

  return null;
}

/* ------------------------------------------------------------------ */
/* Camera framing — keeps the longest model in frame on narrow stages  */
/* ------------------------------------------------------------------ */

function CameraRig({ isMobile }: { isMobile: boolean }) {
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const invalidate = useThree((s) => s.invalidate);

  useLayoutEffect(() => {
    const aspect = size.width / Math.max(1, size.height);
    const needed = isMobile ? 1.18 : 1.3;
    const k = Math.max(1, needed / Math.max(0.3, aspect)) * (isMobile ? 1.06 : 1);
    camera.position.set(CAMERA_POS[0] * k, CAMERA_POS[1] * k, CAMERA_POS[2] * k);
    camera.lookAt(CAMERA_TARGET);
    camera.updateProjectionMatrix();
    invalidate();
  }, [camera, size.width, size.height, isMobile, invalidate]);

  return null;
}

/* ------------------------------------------------------------------ */
/* Stage content                                                       */
/* ------------------------------------------------------------------ */

interface StageContentProps {
  activeMode: TransportMode;
  isMobile: boolean;
  reducedMotion: boolean;
  pointer: MutableRefObject<PointerState>;
}

function StageContent({ activeMode, isMobile, reducedMotion, pointer }: StageContentProps) {
  const parallaxRef = useRef<THREE.Group>(null);
  const groupRefs = useRef<Record<TransportMode, THREE.Group | null>>({
    local: null,
    international: null,
    maritime: null,
  });
  const progress = useRef<Record<TransportMode, number>>({
    local: activeMode === 'local' ? 1 : 0,
    international: activeMode === 'international' ? 1 : 0,
    maritime: activeMode === 'maritime' ? 1 : 0,
  });
  const invalidate = useThree((s) => s.invalidate);

  // Under `demand`, a mode change needs a frame to apply the snapped state.
  useEffect(() => {
    invalidate();
  }, [activeMode, invalidate]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);

    MODES.forEach((mode) => {
      const group = groupRefs.current[mode];
      if (!group) return;
      const target = mode === activeMode ? 1 : 0;
      let p = progress.current[mode];
      if (reducedMotion) {
        p = target;
      } else {
        p = THREE.MathUtils.damp(p, target, SWITCH_LAMBDA, dt);
        if (Math.abs(p - target) < 0.001) p = target;
      }
      progress.current[mode] = p;

      const layout = STAGE_LAYOUT[mode];
      // scale 0.82 ↔ 1.0 while present, collapsing to 0 when fully hidden
      const presence = THREE.MathUtils.smoothstep(p, 0, 0.35);
      const scale = (0.82 + 0.18 * p) * presence * layout.scale;
      group.scale.setScalar(Math.max(scale, 0.0001));
      group.position.y = layout.y - 0.35 * (1 - p);
      group.rotation.y = layout.rotY + (1 - p) * (target === 1 ? -0.55 : 0.55);
      group.visible = scale > 0.02;
    });

    const parallax = parallaxRef.current;
    if (parallax) {
      const allow = !isMobile && !reducedMotion;
      const ty = allow ? pointer.current.x * 0.28 : 0;
      const tx = allow ? pointer.current.y * 0.08 : 0;
      if (reducedMotion) {
        parallax.rotation.set(0, 0, 0);
      } else {
        parallax.rotation.y = THREE.MathUtils.damp(parallax.rotation.y, ty, PARALLAX_LAMBDA, dt);
        parallax.rotation.x = THREE.MathUtils.damp(parallax.rotation.x, tx, PARALLAX_LAMBDA, dt);
      }
    }
  });

  return (
    <>
      <CameraRig isMobile={isMobile} />
      <StudioEnvironment />

      {/* Shared studio light rig (Spec §6) */}
      <ambientLight color="#8FB2E8" intensity={0.55} />
      <directionalLight color="#FFFFFF" intensity={1.8} position={[6, 8, 6]} />
      <directionalLight color="#FF6340" intensity={0.9} position={[-6, 3, -5]} />
      <hemisphereLight args={['#3B66B8', '#0A1633', 0.6]} />

      <EngineeringGrid />

      <group ref={parallaxRef}>
        <group
          ref={(el) => {
            groupRefs.current.local = el;
          }}
        >
          <FreightTruck reducedMotion={reducedMotion} />
        </group>
        <group
          ref={(el) => {
            groupRefs.current.international = el;
          }}
        >
          <IsoContainer reducedMotion={reducedMotion} />
        </group>
        <group
          ref={(el) => {
            groupRefs.current.maritime = el;
          }}
        >
          <ContainerShip isMobile={isMobile} reducedMotion={reducedMotion} />
        </group>
      </group>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Public component (default export for React.lazy)                    */
/* ------------------------------------------------------------------ */

export default function DirectionsStageScene({ activeMode, lang, className }: DirectionsStageSceneProps): JSX.Element {
  const containerRef = useRef<HTMLDivElement>(null);
  const active = useViewportActive(containerRef);
  const reducedMotion = useReducedMotion();
  const isMobile = useMediaQuery('(max-width: 767px), (pointer: coarse)');
  const pointer = useRef<PointerState>({ x: 0, y: 0 });

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (isMobile || e.pointerType !== 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    pointer.current.x = THREE.MathUtils.clamp(((e.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
    pointer.current.y = THREE.MathUtils.clamp(((e.clientY - rect.top) / rect.height) * 2 - 1, -1, 1);
  };

  const handlePointerLeave = () => {
    pointer.current.x = 0;
    pointer.current.y = 0;
  };

  const wrapperClass = ['relative h-full w-full', className].filter(Boolean).join(' ');

  return (
    <div
      ref={containerRef}
      className={wrapperClass}
      style={{ touchAction: isMobile ? 'pan-y' : undefined }}
      onPointerMove={isMobile ? undefined : handlePointerMove}
      onPointerLeave={isMobile ? undefined : handlePointerLeave}
    >
      <SafeCanvas
        active={active}
        reducedMotion={reducedMotion}
        isMobile={isMobile}
        invalidateKey={`${activeMode}-${lang}`}
        fallback={<DirectionFallbackSvg activeMode={activeMode} lang={lang} className="h-full w-full" />}
        camera={{ position: CAMERA_POS, fov: CAMERA_FOV }}
        className="h-full w-full"
      >
        <StageContent activeMode={activeMode} isMobile={isMobile} reducedMotion={reducedMotion} pointer={pointer} />
      </SafeCanvas>
    </div>
  );
}
