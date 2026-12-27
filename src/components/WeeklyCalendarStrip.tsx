import React, { useMemo } from 'react';
import { CaretLeft, CaretRight } from '@phosphor-icons/react';
import { toIsoDate } from '../data/scheduleDefaults';

interface WeeklyCalendarStripProps {
  /** Currently selected ISO date (YYYY-MM-DD) or null when viewing all dates */
  selectedDate: string | null;
  /** Anchor date inside the currently displayed week (YYYY-MM-DD) */
  weekAnchor: string;
  /** Set of ISO dates that have scheduled sessions */
  sessionDates: Set<string>;
  /** Set of ISO dates that fall on a holiday */
  holidayDates: Set<string>;
  onSelectDate: (isoDate: string | null) => void;
  onChangeWeek: (nextAnchorIso: string) => void;
}

const WEEKDAY_LABELS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

function parseIso(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function getMondayOfWeek(date: Date): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = d.getDay(); // 0=Sun..6=Sat
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return d;
}

function addDays(date: Date, delta: number): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  d.setDate(d.getDate() + delta);
  return d;
}

/**
 * Clean 7-day weekly calendar strip:
 * - Row 1: Weekday labels (T2 -> CN)
 * - Row 2: 7 clickable day numbers with event/holiday indicator dots
 * - Week switcher (prev/next week + jump to Today + All/By-Day toggle)
 */
export const WeeklyCalendarStrip: React.FC<WeeklyCalendarStripProps> = ({
  selectedDate,
  weekAnchor,
  sessionDates,
  holidayDates,
  onSelectDate,
  onChangeWeek,
}) => {
  const todayIso = toIsoDate(new Date());

  const weekDays = useMemo(() => {
    const mon = getMondayOfWeek(parseIso(weekAnchor));
    return Array.from({ length: 7 }, (_, i) => {
      const dt = addDays(mon, i);
      return {
        label: WEEKDAY_LABELS[i],
        dayNum: dt.getDate(),
        monthNum: dt.getMonth() + 1,
        yearNum: dt.getFullYear(),
        iso: toIsoDate(dt),
      };
    });
  }, [weekAnchor]);

  const monthHeading = useMemo(() => {
    const first = weekDays[0];
    const last = weekDays[6];
    if (first.monthNum === last.monthNum) {
      return `Tháng ${first.monthNum}, ${first.yearNum}`;
    }
    return `Thg ${first.monthNum} – Thg ${last.monthNum}, ${last.yearNum}`;
  }, [weekDays]);

  const isCurrentWeek = weekDays.some((d) => d.iso === todayIso);

  const shiftWeek = (deltaDays: number) => {
    const base = parseIso(weekAnchor);
    const next = addDays(base, deltaDays);
    const nextIso = toIsoDate(next);
    onChangeWeek(nextIso);
    if (selectedDate) {
      // Also move selectedDate by +/-7 days for fluid week browsing
      const nextSel = toIsoDate(addDays(parseIso(selectedDate), deltaDays));
      onSelectDate(nextSel);
    }
  };

  return (
    <section className="p-surface rounded-[22px] p-3.5 p-shadow space-y-2.5">
      {/* Week Header Bar */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 min-w-0">
          <button
            type="button"
            onClick={() => shiftWeek(-7)}
            className="btn-ghost w-8 h-8 flex items-center justify-center cursor-pointer shrink-0"
            title="Tuần trước"
            aria-label="Tuần trước"
          >
            <CaretLeft size={17} weight="bold" />
          </button>
          <span className="text-sm font-bold clamp-1">{monthHeading}</span>
          <button
            type="button"
            onClick={() => shiftWeek(7)}
            className="btn-ghost w-8 h-8 flex items-center justify-center cursor-pointer shrink-0"
            title="Tuần sau"
            aria-label="Tuần sau"
          >
            <CaretRight size={17} weight="bold" />
          </button>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {(!isCurrentWeek || selectedDate !== todayIso) && (
            <button
              type="button"
              onClick={() => {
                onChangeWeek(todayIso);
                onSelectDate(todayIso);
              }}
              className="btn-ghost px-2.5 py-1 text-xs font-semibold cursor-pointer"
              style={{ color: 'var(--p-brand-text)' }}
            >
              Hôm nay
            </button>
          )}
          <button
            type="button"
            onClick={() => onSelectDate(selectedDate ? null : weekAnchor)}
            className={`px-2.5 py-1 rounded-full text-xs font-semibold cursor-pointer transition ${
              selectedDate === null ? 'p-subtle font-bold' : 'btn-ghost p-muted'
            }`}
          >
            {selectedDate === null ? 'Đang xem tất cả' : 'Tất cả'}
          </button>
        </div>
      </div>

      {/* Row 1: 7 Weekday Labels */}
      <div className="grid grid-cols-7 text-center">
        {weekDays.map((d) => (
          <div
            key={`lbl-${d.iso}`}
            className="text-[11px] font-bold uppercase tracking-wide py-0.5"
            style={{
              color: d.label === 'CN' ? 'var(--p-brand-text)' : 'var(--p-muted)',
            }}
          >
            {d.label}
          </div>
        ))}
      </div>

      {/* Row 2: 7 Clickable Dates + Event/Holiday Dots */}
      <div className="grid grid-cols-7 gap-1 text-center">
        {weekDays.map((d) => {
          const isSelected = selectedDate === d.iso;
          const isToday = d.iso === todayIso;
          const hasSession = sessionDates.has(d.iso);
          const isHoliday = holidayDates.has(d.iso);
          const isFuture = d.iso > todayIso;

          return (
            <button
              key={d.iso}
              type="button"
              onClick={() => {
                onChangeWeek(d.iso);
                onSelectDate(d.iso);
              }}
              className="flex flex-col items-center justify-center py-1.5 rounded-2xl transition cursor-pointer"
              style={{
                background: isSelected
                  ? 'var(--p-brand)'
                  : isToday
                    ? 'var(--p-brand-soft)'
                    : 'transparent',
                color: isSelected
                  ? 'var(--p-on-brand)'
                  : isToday
                    ? 'var(--p-brand-text)'
                    : 'var(--p-fg)',
                opacity: !isSelected && isFuture && !hasSession && !isHoliday ? 0.65 : 1,
              }}
            >
              <span className="text-sm font-bold tabular-nums leading-none">{d.dayNum}</span>
              <span className="flex items-center justify-center gap-0.5 mt-1.5 h-1.5">
                {hasSession && (
                  <span
                    className="w-1.5 h-1.5 rounded-full"
                    style={{
                      background: isSelected ? '#FFFFFF' : 'var(--p-brand)',
                    }}
                  />
                )}
                {isHoliday && (
                  <span
                    className="w-1.5 h-1.5 rounded-full"
                    style={{
                      background: isSelected ? '#FDE68A' : '#9333EA',
                    }}
                  />
                )}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
};
