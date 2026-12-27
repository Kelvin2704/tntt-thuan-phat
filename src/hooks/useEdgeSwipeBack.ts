import { useEffect, useRef, useState } from 'react';

interface UseEdgeSwipeBackOptions {
  enabled: boolean;
  onBack: () => void;
  edgeWidth?: number;
  threshold?: number;
}

/**
 * Enables iOS-style swipe-right from the left screen edge to navigate back.
 * Returns current horizontal drag progress (0..1) to render a subtle visual indicator.
 */
export function useEdgeSwipeBack({
  enabled,
  onBack,
  edgeWidth = 30,
  threshold = 72,
}: UseEdgeSwipeBackOptions): number {
  const [progress, setProgress] = useState(0);
  const startRef = useRef<{ x: number; y: number; active: boolean } | null>(null);
  const onBackRef = useRef(onBack);
  onBackRef.current = onBack;

  useEffect(() => {
    if (!enabled) {
      setProgress(0);
      return;
    }

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      const t = e.touches[0];
      if (t.clientX <= edgeWidth) {
        startRef.current = { x: t.clientX, y: t.clientY, active: true };
      } else {
        startRef.current = null;
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      const st = startRef.current;
      if (!st || !st.active || e.touches.length !== 1) return;
      const t = e.touches[0];
      const dx = t.clientX - st.x;
      const dy = Math.abs(t.clientY - st.y);
      // Cancel if vertical scroll dominates early
      if (dy > 28 && dy > dx) {
        st.active = false;
        setProgress(0);
        return;
      }
      if (dx > 8) {
        setProgress(Math.min(1, dx / threshold));
      }
    };

    const onTouchEnd = (e: TouchEvent) => {
      const st = startRef.current;
      if (!st || !st.active) {
        startRef.current = null;
        setProgress(0);
        return;
      }
      const t = e.changedTouches[0];
      const dx = t.clientX - st.x;
      const dy = Math.abs(t.clientY - st.y);
      startRef.current = null;
      setProgress(0);
      if (dx >= threshold && dx > dy * 1.3) {
        onBackRef.current();
      }
    };

    const onTouchCancel = () => {
      startRef.current = null;
      setProgress(0);
    };

    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('touchcancel', onTouchCancel, { passive: true });
    return () => {
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('touchcancel', onTouchCancel);
    };
  }, [enabled, edgeWidth, threshold]);

  return progress;
}
