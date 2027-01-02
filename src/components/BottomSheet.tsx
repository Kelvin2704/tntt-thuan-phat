import React, { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CaretLeft, X } from '@phosphor-icons/react';
import { lockBodyScroll, unlockBodyScroll } from '../utils/scrollLock';

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  onBack?: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  zIndex?: number;
}

// Track open sheets so stacked sheets (e.g. SearchableSelect / ConfirmSheet over a form sheet)
// share body scroll lock cleanly and Escape only closes the topmost sheet.
const openSheetStack: string[] = [];

export function hasOpenBottomSheet(): boolean {
  return openSheetStack.length > 0;
}

export const BottomSheet: React.FC<BottomSheetProps> = ({
  open,
  onClose,
  onBack,
  title,
  subtitle,
  children,
  footer,
  zIndex = 50,
}) => {
  const sheetId = useId();
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const [scrollable, setScrollable] = useState(false);
  const [vpStyle, setVpStyle] = useState<{ top?: string; height?: string }>({});
  const [dragY, setDragY] = useState(0);
  const [draggingSheet, setDraggingSheet] = useState(false);
  const dragRef = useRef<{ startY: number; startTime: number; active: boolean }>({
    startY: 0,
    startTime: 0,
    active: false,
  });

  // Reset drag offset whenever sheet opens/closes
  useEffect(() => {
    if (!open) {
      setDragY(0);
      setDraggingSheet(false);
      dragRef.current.active = false;
    }
  }, [open]);

  // Ref-counted body scroll lock, stale-focus cleanup & topmost-only Escape key close
  useEffect(() => {
    if (!open) return;
    openSheetStack.push(sheetId);
    lockBodyScroll(sheetId);

    // Dismiss any lingering keyboard focus from an underlying sheet before stacking
    if (
      typeof document !== 'undefined' &&
      document.activeElement instanceof HTMLElement &&
      overlayRef.current &&
      !overlayRef.current.contains(document.activeElement)
    ) {
      document.activeElement.blur();
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && openSheetStack[openSheetStack.length - 1] === sheetId) {
        e.stopPropagation();
        onCloseRef.current();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      const idx = openSheetStack.lastIndexOf(sheetId);
      if (idx >= 0) openSheetStack.splice(idx, 1);
      unlockBodyScroll(sheetId);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, sheetId]);

  // Keep overlay aligned with iOS Safari visualViewport when virtual keyboard opens/closes
  useEffect(() => {
    if (!open || typeof window === 'undefined' || !window.visualViewport) {
      setVpStyle({});
      return;
    }
    const vv = window.visualViewport;
    const syncViewport = () => {
      const keyboardOpen =
        vv.height < window.innerHeight - 60 || Math.abs(vv.offsetTop) > 2;
      if (keyboardOpen) {
        setVpStyle({
          top: `${Math.max(0, Math.round(vv.offsetTop))}px`,
          height: `${Math.round(vv.height)}px`,
        });
      } else {
        setVpStyle({});
      }
    };
    syncViewport();
    vv.addEventListener('resize', syncViewport);
    vv.addEventListener('scroll', syncViewport);
    return () => {
      vv.removeEventListener('resize', syncViewport);
      vv.removeEventListener('scroll', syncViewport);
    };
  }, [open]);

  // Block iOS Safari touch-drag overscroll / scroll-bleed onto the underlying page
  // while preserving micro-jitter taps (< 6px) so header/footer buttons always click cleanly.
  useEffect(() => {
    if (!open) return;
    const overlay = overlayRef.current;
    if (!overlay) return;

    let startX = 0;
    let startY = 0;
    let lastY = 0;
    let isDragging = false;

    const onTouchStart = (e: TouchEvent) => {
      const t = e.touches[0];
      startX = t?.clientX ?? 0;
      startY = t?.clientY ?? 0;
      lastY = startY;
      isDragging = false;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 1) return;
      const t = e.touches[0];
      if (!t) return;

      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'TEXTAREA' ||
          (target.tagName === 'INPUT' && (target as HTMLInputElement).type === 'range'))
      ) {
        return;
      }

      if (!isDragging) {
        const dx = Math.abs(t.clientX - startX);
        const dy = Math.abs(t.clientY - startY);
        if (dx < 6 && dy < 6) return;
        isDragging = true;
      }

      const scrollEl = scrollRef.current;
      const insideScroll = Boolean(scrollEl && target && scrollEl.contains(target));
      if (!insideScroll || !scrollEl) {
        if (e.cancelable) e.preventDefault();
        return;
      }

      const canScroll = scrollEl.scrollHeight > scrollEl.clientHeight + 1;
      if (!canScroll) {
        if (e.cancelable) e.preventDefault();
        return;
      }

      const currentY = t.clientY;
      const deltaY = currentY - lastY;
      lastY = currentY;

      const atTop = scrollEl.scrollTop <= 0;
      const atBottom = scrollEl.scrollTop + scrollEl.clientHeight >= scrollEl.scrollHeight - 1;
      if ((atTop && deltaY > 0) || (atBottom && deltaY < 0)) {
        if (e.cancelable) e.preventDefault();
      }
    };

    overlay.addEventListener('touchstart', onTouchStart, { passive: true });
    overlay.addEventListener('touchmove', onTouchMove, { passive: false });
    return () => {
      overlay.removeEventListener('touchstart', onTouchStart);
      overlay.removeEventListener('touchmove', onTouchMove);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const el = scrollRef.current;
    if (!el) return;
    const check = () => setScrollable(el.scrollHeight > el.clientHeight + 2);
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, [open, children]);

  const handleHeaderTouchStart = (e: React.TouchEvent) => {
    // Ignore touch starting on interactive buttons inside header (Close / Back)
    if ((e.target as HTMLElement | null)?.closest('button')) return;
    const t = e.touches[0];
    if (!t) return;
    dragRef.current = { startY: t.clientY, startTime: performance.now(), active: true };
    setDraggingSheet(false);
  };

  const handleHeaderTouchMove = (e: React.TouchEvent) => {
    if (!dragRef.current.active) return;
    const t = e.touches[0];
    if (!t) return;
    const dy = t.clientY - dragRef.current.startY;
    if (dy > 8) {
      setDraggingSheet(true);
      setDragY(dy);
    } else {
      setDragY(0);
    }
  };

  const handleHeaderTouchEnd = (e: React.TouchEvent) => {
    if (!dragRef.current.active) return;
    dragRef.current.active = false;
    const t = e.changedTouches[0];
    const dy = t ? t.clientY - dragRef.current.startY : dragY;
    const dt = Math.max(1, performance.now() - dragRef.current.startTime);
    const vy = dy / dt;
    setDraggingSheet(false);
    if (dy > 90 || (dy > 38 && vy > 0.45)) {
      setDragY(0);
      onClose();
    } else {
      setDragY(0);
    }
  };

  if (!open) return null;

  const portalTarget =
    (typeof document !== 'undefined' &&
      (document.getElementById('app-shell') || document.body)) ||
    null;

  const isKbOpen = Boolean(vpStyle.height);

  const sheetNode = (
    <div
      ref={overlayRef}
      className={`bs-overlay bs-overlay-enter bg-black/45 backdrop-blur-[6px] flex items-end sm:items-center justify-center sm:p-4 ${
        isKbOpen ? 'is-kb-open' : ''
      }`}
      style={{ zIndex, ...vpStyle }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`bs-container w-full sm:max-w-lg sm:max-h-[86dvh] p-surface rounded-t-[24px] sm:rounded-[24px] p-shadow overflow-hidden sheet-enter ${
          scrollable ? 'is-scrollable' : ''
        }`}
        style={
          dragY > 0
            ? {
                transform: `translate3d(0, ${dragY}px, 0)`,
                transition: draggingSheet ? 'none' : 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
              }
            : undefined
        }
      >
        <div
          onTouchStart={handleHeaderTouchStart}
          onTouchMove={handleHeaderTouchMove}
          onTouchEnd={handleHeaderTouchEnd}
          onTouchCancel={() => {
            dragRef.current.active = false;
            setDraggingSheet(false);
            setDragY(0);
          }}
        >
          {/* Subtle iOS Sheet Grabber Handle (mobile only, drag down to dismiss) */}
          <div className="sm:hidden pt-2.5 pb-0.5 flex justify-center shrink-0">
            <div className="w-10 h-1 rounded-full opacity-25" style={{ backgroundColor: 'var(--p-fg)' }} />
          </div>

          <div className="bs-header px-4 pt-3 pb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0 flex-1">
              {onBack && (
                <button
                  type="button"
                  onClick={onBack}
                  className="btn-ghost w-9 h-9 -ml-1.5 flex items-center justify-center shrink-0 cursor-pointer"
                  title="Quay lại bước trước"
                  aria-label="Quay lại"
                >
                  <CaretLeft size={20} weight="bold" />
                </button>
              )}
              <div className="min-w-0 flex-1">
                <h3 className="text-lg font-bold truncate leading-snug">{title}</h3>
                {subtitle && <p className="text-sm p-muted truncate mt-0.5">{subtitle}</p>}
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="btn-ghost w-9 h-9 flex items-center justify-center shrink-0 cursor-pointer"
              aria-label="Đóng"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div ref={scrollRef} className="bs-scroll px-4 py-3.5">
          {children}
        </div>

        {footer && <div className="bs-footer px-4 pt-3 sm:pb-4">{footer}</div>}
      </div>
    </div>
  );

  return portalTarget ? createPortal(sheetNode, portalTarget) : sheetNode;
};
