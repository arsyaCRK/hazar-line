import { useEffect, useState, type RefObject } from 'react';

/**
 * Returns `true` while the referenced element intersects the viewport
 * (expanded by `rootMargin`). Falls back to `true` when IntersectionObserver
 * is unavailable so 3D scenes never get stuck paused.
 */
export function useViewportActive(
  ref: RefObject<Element | null>,
  rootMargin: string = '150px 0px',
): boolean {
  const [active, setActive] = useState<boolean>(
    () => typeof window === 'undefined' || typeof window.IntersectionObserver === 'undefined',
  );

  useEffect(() => {
    const el = ref.current;
    if (typeof window === 'undefined' || typeof window.IntersectionObserver === 'undefined') {
      setActive(true);
      return;
    }
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        if (entry) setActive(entry.isIntersecting);
      },
      { rootMargin, threshold: 0 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, rootMargin]);

  return active;
}
