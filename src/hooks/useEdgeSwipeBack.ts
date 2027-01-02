import { useEffect, useRef, useState } from 'react';
import { hasOpenBottomSheet } from '../components/BottomSheet';

export interface EdgeSwipeState {
  /** True while dragging OR while running the smooth snap-complete / snap-cancel transition */
  active: boolean;
  /** Current horizontal offset in px for the foreground page (0 .. viewportWidth) */
  dragX: number;
  /** Normalized progress 0..1 relative to viewport width */
  ratio: number;
  /** True while the user's finger is actively dragging (disables CSS transition for 1:1 tracking) */
  dragging: boolean;
  phase: 'idle' | 'dragging' | 'completing' | 'canceling';
}

interface UseEdgeSwipeBackOptions {
  enabled: boolean;
  onBack: () => void;
  edgeWidth?: number;
}

const IDLE_STATE: EdgeSwipeState = {
  active: false,
  dragX: 0,
  ratio: 0,
  dragging: false,
  phase: 'idle',
};

/**
 * Native iOS-style interactive edge swipe-back gesture:
 * - Tracks 1:1 horizontal finger drag from the left screen edge so the current page slides right
 *   and reveals the underlying page underneath.
 * - Supports quick velocity flicks as well as distance threshold (>28% screen width or >110px).
 * - Smoothly animates completion (slide off right) or cancel (spring back to 0) on release.
 */
export function useEdgeSwipeBack({
  enabled,
  onBack,
  edgeWidth = 34,
}: UseEdgeSwipeBackOptions): EdgeSwipeState {
  const [state, setState] = useState<EdgeSwipeState>(IDLE_STATE);
  const startRef = useRef<{
    x: number;
    y: number;
    lastX: number;
    lastTime: number;
    vx: number;
    active: boolean;
    locked: boolean;
  } | null>(null);
  const snapTimerRef = useRef<number | null>(null);
  const onBackRef = useRef(onBack);
  onBackRef.current = onBack;

  useEffect(() => {
    if (!enabled) {
      if (snapTimerRef.current) {
        window.clearTimeout(snapTimerRef.current);
        snapTimerRef.current = null;
      }
      startRef.current = null;
      setState(IDLE_STATE);
      return;
    }

    const clearSnapTimer = () => {
      if (snapTimerRef.current) {
        window.clearTimeout(snapTimerRef.current);
        snapTimerRef.current = null;
      }
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1 || hasOpenBottomSheet()) {
        startRef.current = null;
        return;
      }
      const t = e.touches[0];
      if (t.clientX <= edgeWidth) {
        clearSnapTimer();
        startRef.current = {
          x: t.clientX,
          y: t.clientY,
          lastX: t.clientX,
          lastTime: performance.now(),
          vx: 0,
          active: true,
          locked: false,
        };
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

      if (!st.locked) {
        // Cancel if user is scrolling vertically or swiping left
        if ((dy > 18 && dy > dx) || dx < -8) {
          st.active = false;
          startRef.current = null;
          setState(IDLE_STATE);
          return;
        }
        if (dx > 8 && dx > dy * 1.15) {
          st.locked = true;
        } else {
          return;
        }
      }

      // Prevent horizontal rubber-band scroll while actively dragging the page
      if (e.cancelable) e.preventDefault();

      const now = performance.now();
      const dt = Math.max(1, now - st.lastTime);
      st.vx = (t.clientX - st.lastX) / dt; // px per ms
      st.lastX = t.clientX;
      st.lastTime = now;

      const vw = Math.max(320, window.innerWidth);
      const clampedX = Math.max(0, Math.min(vw, dx));
      setState({
        active: true,
        dragX: clampedX,
        ratio: Math.min(1, clampedX / vw),
        dragging: true,
        phase: 'dragging',
      });
    };

    const finishCancel = () => {
      setState({
        active: true,
        dragX: 0,
        ratio: 0,
        dragging: false,
        phase: 'canceling',
      });
      clearSnapTimer();
      snapTimerRef.current = window.setTimeout(() => {
        setState(IDLE_STATE);
        snapTimerRef.current = null;
      }, 230);
    };

    const onTouchEnd = (e: TouchEvent) => {
      const st = startRef.current;
      startRef.current = null;
      if (!st || !st.active || !st.locked) {
        return;
      }

      const t = e.changedTouches[0];
      const dx = Math.max(0, t.clientX - st.x);
      const vw = Math.max(320, window.innerWidth);
      const distanceThreshold = Math.min(115, vw * 0.28);
      const shouldGoBack = dx >= distanceThreshold || (dx >= 44 && st.vx > 0.42);

      if (shouldGoBack) {
        setState({
          active: true,
          dragX: vw,
          ratio: 1,
          dragging: false,
          phase: 'completing',
        });
        clearSnapTimer();
        snapTimerRef.current = window.setTimeout(() => {
          onBackRef.current();
          setState(IDLE_STATE);
          snapTimerRef.current = null;
        }, 230);
      } else {
        finishCancel();
      }
    };

    const onTouchCancel = () => {
      const wasLocked = Boolean(startRef.current?.locked);
      startRef.current = null;
      if (wasLocked) finishCancel();
    };

    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('touchcancel', onTouchCancel, { passive: true });
    return () => {
      clearSnapTimer();
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('touchcancel', onTouchCancel);
    };
  }, [enabled, edgeWidth]);

  return state;
}
