import { useEffect, useRef } from 'react';
import { hasOpenBottomSheet } from '../components/BottomSheet';
import type { AppTab } from '../types/parish';

const TAB_ORDER: AppTab[] = ['home', 'classes', 'schedule', 'account'];

interface UseMainTabSwipeOptions {
  enabled: boolean;
  activeTab: AppTab;
  onChangeTab: (tab: AppTab, direction: 'next' | 'prev') => void;
}

/**
 * Checks whether the touch started inside a horizontally scrollable element
 * (like division folder tabs or the weekly calendar swipe strip) so we never steal its scroll gesture.
 */
function isInsideHorizontalInteractive(target: EventTarget | null): boolean {
  let el = target instanceof HTMLElement ? target : null;
  while (el && el !== document.body) {
    if (el.dataset.noTabSwipe === 'true') return true;
    const tag = el.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
    // Allow swiping right across the bottom floating navigation bar!
    if (el.classList.contains('nav-dock')) return false;
    const style = window.getComputedStyle(el);
    const ox = style.overflowX;
    if ((ox === 'auto' || ox === 'scroll') && el.scrollWidth > el.clientWidth + 6) {
      return true;
    }
    el = el.parentElement;
  }
  return false;
}

/**
 * Enables smooth left/right horizontal swipe switching between the 4 main navigation tabs
 * (`Tổng quan` ↔ `Lớp học` ↔ `Lịch học` ↔ `Tài khoản`) on touch devices.
 */
export function useMainTabSwipe({
  enabled,
  activeTab,
  onChangeTab,
}: UseMainTabSwipeOptions): void {
  const activeTabRef = useRef(activeTab);
  activeTabRef.current = activeTab;
  const onChangeRef = useRef(onChangeTab);
  onChangeRef.current = onChangeTab;

  useEffect(() => {
    if (!enabled) return;

    let startX = 0;
    let startY = 0;
    let tracking = false;

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1 || hasOpenBottomSheet()) {
        tracking = false;
        return;
      }
      if (isInsideHorizontalInteractive(e.target)) {
        tracking = false;
        return;
      }
      const t = e.touches[0];
      startX = t.clientX;
      startY = t.clientY;
      tracking = true;
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (!tracking) return;
      tracking = false;
      const t = e.changedTouches[0];
      if (!t) return;
      const dx = t.clientX - startX;
      const dy = Math.abs(t.clientY - startY);

      // Must be a clear intentional horizontal swipe
      if (Math.abs(dx) < 58 || Math.abs(dx) < dy * 1.45) return;

      const idx = TAB_ORDER.indexOf(activeTabRef.current);
      if (idx < 0) return;

      if (dx < 0 && idx < TAB_ORDER.length - 1) {
        onChangeRef.current(TAB_ORDER[idx + 1], 'next');
      } else if (dx > 0 && idx > 0) {
        onChangeRef.current(TAB_ORDER[idx - 1], 'prev');
      }
    };

    const onTouchCancel = () => {
      tracking = false;
    };

    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('touchcancel', onTouchCancel, { passive: true });

    return () => {
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('touchcancel', onTouchCancel);
    };
  }, [enabled]);
}
