import { Component, useEffect, useRef, useState, type ErrorInfo, type ReactNode } from 'react';
import { Canvas, useThree, type RootState } from '@react-three/fiber';
import type { SafeCanvasProps } from '../../types/domain';
import { isWebGLAvailable } from '../../lib/webgl';

/* -------------------------------------------------------------------------- */
/*  Error boundary: any WebGL / shader / R3F render error → 2D fallback        */
/* -------------------------------------------------------------------------- */

interface BoundaryProps {
  fallback: ReactNode;
  children: ReactNode;
}

interface BoundaryState {
  hasError: boolean;
}

class WebGLErrorBoundary extends Component<BoundaryProps, BoundaryState> {
  state: BoundaryState = { hasError: false };

  static getDerivedStateFromError(): BoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    if (import.meta.env.DEV) {
      console.warn('[SafeCanvas] WebGL scene failed, switching to 2D fallback.', error, info);
    }
  }

  render(): ReactNode {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

/* -------------------------------------------------------------------------- */
/*  DemandInvalidator: guarantees a fresh frame on never → demand transitions  */
/* -------------------------------------------------------------------------- */

interface DemandInvalidatorProps {
  active: boolean;
  reducedMotion: boolean;
  invalidateKey?: string | number;
}

function DemandInvalidator({ active, reducedMotion, invalidateKey }: DemandInvalidatorProps) {
  const invalidate = useThree((s) => s.invalidate);
  const wasActive = useRef(active);

  // Becoming active (never → demand/always): request a frame. The extra rAF
  // covers the case where R3F applies the new `frameloop` after this effect.
  useEffect(() => {
    const becameActive = active && !wasActive.current;
    wasActive.current = active;
    if (!active) return;
    if (becameActive || reducedMotion) {
      invalidate();
      const id = requestAnimationFrame(() => invalidate());
      return () => cancelAnimationFrame(id);
    }
  }, [active, reducedMotion, invalidate]);

  // Layer / tab / language change under `demand`: re-render the scene.
  useEffect(() => {
    if (!active || !reducedMotion) return;
    invalidate();
    const id = requestAnimationFrame(() => invalidate());
    return () => cancelAnimationFrame(id);
  }, [invalidateKey, active, reducedMotion, invalidate]);

  return null;
}

/* -------------------------------------------------------------------------- */
/*  SafeCanvas                                                                 */
/* -------------------------------------------------------------------------- */

export function SafeCanvas({
  active,
  reducedMotion,
  isMobile,
  invalidateKey,
  fallback,
  camera,
  className,
  children,
}: SafeCanvasProps): JSX.Element {
  const [supported] = useState<boolean>(() => isWebGLAvailable());
  const [contextLost, setContextLost] = useState(false);
  const cleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      cleanupRef.current?.();
      cleanupRef.current = null;
    };
  }, []);

  const handleCreated = (state: RootState) => {
    cleanupRef.current?.();
    const canvas = state.gl.domElement;
    // R3F puts the Canvas prop on its wrapper div; mark the <canvas> itself too.
    canvas.setAttribute('aria-hidden', 'true');

    const onLost = (e: Event) => {
      e.preventDefault(); // allow the browser to attempt restoration
      setContextLost(true);
    };
    const onRestored = () => {
      setContextLost(false);
      state.invalidate();
    };

    canvas.addEventListener('webglcontextlost', onLost, false);
    canvas.addEventListener('webglcontextrestored', onRestored, false);
    cleanupRef.current = () => {
      canvas.removeEventListener('webglcontextlost', onLost, false);
      canvas.removeEventListener('webglcontextrestored', onRestored, false);
    };
  };

  const wrapperClass = ['relative h-full w-full', className].filter(Boolean).join(' ');

  if (!supported) {
    return <div className={wrapperClass}>{fallback}</div>;
  }

  const frameloop = !active || contextLost ? 'never' : reducedMotion ? 'demand' : 'always';

  return (
    <div className={wrapperClass}>
      <WebGLErrorBoundary fallback={fallback}>
        {/*
          The canvas stays mounted while the context is lost (hidden + paused)
          so `webglcontextrestored` can fire and seamlessly bring the 3D back.
        */}
        <Canvas
          aria-hidden="true"
          frameloop={frameloop}
          dpr={isMobile ? [1, 1.25] : [1, 1.5]}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
          camera={camera ?? { position: [0, 0, 6.2], fov: 40 }}
          onCreated={handleCreated}
          style={{
            position: 'absolute',
            inset: 0,
            opacity: contextLost ? 0 : 1,
            transition: 'opacity 400ms ease',
          }}
        >
          <DemandInvalidator
            active={active && !contextLost}
            reducedMotion={reducedMotion}
            invalidateKey={invalidateKey}
          />
          {children}
        </Canvas>
      </WebGLErrorBoundary>
      {contextLost && <div className="absolute inset-0">{fallback}</div>}
    </div>
  );
}

export default SafeCanvas;
