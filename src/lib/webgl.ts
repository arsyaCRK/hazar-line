import { useEffect, useState } from 'react';

let webglAvailableCache: boolean | null = null;

/**
 * Cached feature-detection for WebGL. Creates a throw-away offscreen canvas and
 * tries `webgl2` first, then `webgl`. Returns `false` in SSR / headless
 * environments without a GPU context.
 */
export function isWebGLAvailable(): boolean {
  if (webglAvailableCache !== null) return webglAvailableCache;
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;

  let available = false;
  try {
    const canvas = document.createElement('canvas');
    const ctx =
      (canvas.getContext('webgl2') as WebGL2RenderingContext | null) ||
      (canvas.getContext('webgl') as WebGLRenderingContext | null);
    available = !!(window.WebGLRenderingContext && ctx);
    // Release the probe context immediately so it does not count against the
    // browser's per-page WebGL context limit.
    if (ctx) ctx.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    available = false;
  }

  webglAvailableCache = available;
  return available;
}

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

function readReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

/** Live subscription to `prefers-reduced-motion: reduce`. */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(readReducedMotion);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mql = window.matchMedia(REDUCED_MOTION_QUERY);
    const onChange = () => setReduced(mql.matches);
    onChange();
    if (typeof mql.addEventListener === 'function') {
      mql.addEventListener('change', onChange);
      return () => mql.removeEventListener('change', onChange);
    }
    mql.addListener(onChange);
    return () => mql.removeListener(onChange);
  }, []);

  return reduced;
}
