import React, { useEffect, useRef, useState } from 'react';
import { X } from '@phosphor-icons/react';

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export const BottomSheet: React.FC<BottomSheetProps> = ({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
}) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [scrollable, setScrollable] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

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

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`bs-container w-full sm:max-w-lg p-surface rounded-t-[24px] sm:rounded-[24px] p-shadow overflow-hidden sheet-enter ${
          scrollable ? 'is-scrollable' : ''
        }`}
      >
        <div className="bs-header px-4 pt-4 pb-3 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-base font-bold truncate">{title}</h3>
            {subtitle && <p className="text-xs p-muted truncate mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-ghost w-8 h-8 flex items-center justify-center shrink-0 cursor-pointer"
            aria-label="Đóng"
          >
            <X size={16} />
          </button>
        </div>

        <div ref={scrollRef} className="bs-scroll px-4 py-3">
          {children}
        </div>

        {footer && <div className="bs-footer px-4 pt-3 pb-5 sm:pb-4">{footer}</div>}
      </div>
    </div>
  );
};
