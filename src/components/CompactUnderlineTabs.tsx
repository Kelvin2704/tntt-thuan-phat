import React, { useEffect, useRef, useState } from 'react';
import { CaretDown, Check } from '@phosphor-icons/react';
import { BottomSheet } from './BottomSheet';

export interface UnderlineTabItem<T extends string> {
  id: T;
  label: string;
  count?: number;
}

interface CompactUnderlineTabsProps<T extends string> {
  tabs: ReadonlyArray<UnderlineTabItem<T>>;
  activeId: T;
  onChange: (id: T) => void;
  sheetTitle?: string;
  sheetSubtitle?: string;
  /** Optional className on the outer wrapper */
  className?: string;
}

export function CompactUnderlineTabs<T extends string>({
  tabs,
  activeId,
  onChange,
  sheetTitle = 'Chọn mục hiển thị',
  sheetSubtitle,
  className = '',
}: CompactUnderlineTabsProps<T>) {
  const stripRef = useRef<HTMLDivElement | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  // Keep active tab comfortably visible when switched via dropdown or swipe
  useEffect(() => {
    const strip = stripRef.current;
    if (!strip) return;
    const el = strip.querySelector<HTMLElement>(`[data-tab-id="${activeId}"]`);
    if (!el) return;
    const targetLeft = Math.max(0, el.offsetLeft - strip.clientWidth / 2 + el.offsetWidth / 2);
    strip.scrollTo({ left: targetLeft, behavior: 'smooth' });
  }, [activeId]);

  return (
    <>
      <div className={`flex items-center ${className}`}>
        <div
          ref={stripRef}
          className="flex-1 min-w-0 flex items-center overflow-x-auto no-scrollbar px-2"
          role="tablist"
        >
          {tabs.map((t) => {
            const active = t.id === activeId;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-tab-id={t.id}
                onClick={() => onChange(t.id)}
                className={`relative shrink-0 px-3 py-2.5 text-[13px] whitespace-nowrap transition-colors cursor-pointer ${
                  active ? 'font-bold' : 'font-medium p-muted'
                }`}
                style={active ? { color: 'var(--p-fg)' } : undefined}
              >
                <span>{t.label}</span>
                {active && (
                  <span
                    className="absolute left-2.5 right-2.5 bottom-0 h-[2.5px] rounded-full"
                    style={{ background: 'var(--d-pri, var(--p-brand))' }}
                  />
                )}
              </button>
            );
          })}
        </div>

        <div
          className="shrink-0 pr-2 pl-1 flex items-center"
          style={{ borderLeft: '1px solid var(--p-divider)' }}
        >
          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            className="btn-ghost w-8 h-8 flex items-center justify-center p-muted cursor-pointer"
            title="Chọn nhanh mục hiển thị"
            aria-label="Chọn nhanh mục hiển thị"
          >
            <CaretDown size={15} weight="bold" />
          </button>
        </div>
      </div>

      <BottomSheet
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        title={sheetTitle}
        subtitle={sheetSubtitle}
      >
        <div className="p-surface rounded-2xl p-divider overflow-hidden">
          {tabs.map((t) => {
            const active = t.id === activeId;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  onChange(t.id);
                  setPickerOpen(false);
                }}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-2 text-left list-row cursor-pointer"
              >
                <div className="min-w-0 flex-1 flex items-center gap-2">
                  <span className={`text-sm clamp-1 ${active ? 'font-bold' : 'font-medium'}`}>
                    {t.label}
                  </span>
                  {typeof t.count === 'number' && (
                    <span className="px-2 py-0.5 rounded-full p-subtle text-[11px] font-bold tabular-nums">
                      {t.count}
                    </span>
                  )}
                </div>
                {active && (
                  <Check size={18} weight="bold" style={{ color: 'var(--p-brand-text)' }} />
                )}
              </button>
            );
          })}
        </div>
      </BottomSheet>
    </>
  );
}
