import React, { useEffect, useRef } from 'react';
import { CaretLeft } from '@phosphor-icons/react';

interface BackButtonProps {
  onBack: () => void;
  onLongPress?: () => void;
  className?: string;
}

const LONG_PRESS_MS = 380;

/**
 * Clean single `<` back icon button matching iOS HIG:
 * - Short tap: navigates back 1 step
 * - Long press (~380ms): opens the Navigation History sheet to jump directly to Home or any previous level
 */
export const BackButton: React.FC<BackButtonProps> = ({
  onBack,
  onLongPress,
  className = '',
}) => {
  const timerRef = useRef<number | null>(null);
  const longPressedRef = useRef(false);
  const startPtRef = useRef<{ x: number; y: number } | null>(null);

  const clearTimer = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => clearTimer, []);

  const beginHold = (x: number, y: number) => {
    longPressedRef.current = false;
    startPtRef.current = { x, y };
    if (!onLongPress) return;
    clearTimer();
    timerRef.current = window.setTimeout(() => {
      longPressedRef.current = true;
      timerRef.current = null;
      try {
        navigator.vibrate?.(25);
      } catch {
        // optional haptic
      }
      onLongPress();
    }, LONG_PRESS_MS);
  };

  const checkMoveCancel = (x: number, y: number) => {
    const pt = startPtRef.current;
    if (!pt) return;
    if (Math.hypot(x - pt.x, y - pt.y) > 10) {
      clearTimer();
    }
  };

  return (
    <button
      type="button"
      onClick={() => {
        if (longPressedRef.current) {
          longPressedRef.current = false;
          return;
        }
        onBack();
      }}
      onTouchStart={(e) => {
        const t = e.touches[0];
        if (t) beginHold(t.clientX, t.clientY);
      }}
      onTouchMove={(e) => {
        const t = e.touches[0];
        if (t) checkMoveCancel(t.clientX, t.clientY);
      }}
      onTouchEnd={clearTimer}
      onTouchCancel={clearTimer}
      onMouseDown={(e) => {
        if (e.button === 0) beginHold(e.clientX, e.clientY);
      }}
      onMouseMove={(e) => {
        if (timerRef.current !== null) checkMoveCancel(e.clientX, e.clientY);
      }}
      onMouseUp={clearTimer}
      onMouseLeave={clearTimer}
      onContextMenu={(e) => {
        if (onLongPress) e.preventDefault();
      }}
      className={`btn-ghost w-9 h-9 -ml-1.5 flex items-center justify-center shrink-0 cursor-pointer select-none ${className}`}
      title={onLongPress ? 'Quay lại (nhấn giữ để nhảy nhanh)' : 'Quay lại'}
      aria-label="Quay lại"
    >
      <CaretLeft size={20} weight="bold" />
    </button>
  );
};
