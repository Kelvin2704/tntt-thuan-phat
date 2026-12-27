import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowsOutSimple,
  CalendarSlash,
  CaretLeft,
  CaretRight,
  Clock,
} from '@phosphor-icons/react';
import {
  HOLIDAY_COLOR_META,
  SESSION_TYPE_META,
  findHolidaysForDate,
  findMatchingHolidayForSession,
  formatViDate,
  toIsoDate,
} from '../data/scheduleDefaults';
import type {
  ClassScheduleSession,
  HolidayEvent,
  HolidayType,
} from '../types/parish';
import { BottomSheet } from './BottomSheet';

interface WeeklyCalendarStripProps {
  /** Currently selected ISO date (YYYY-MM-DD) or null when viewing all dates */
  selectedDate: string | null;
  /** Anchor date inside the currently displayed week (YYYY-MM-DD) */
  weekAnchor: string;
  /** Set of ISO dates that have scheduled sessions */
  sessionDates: Set<string>;
  /** Set of ISO dates that fall on a holiday */
  holidayDates: Set<string>;
  /** Optional full lists for rich preview inside the expandable Month Calendar sheet */
  sessions?: ClassScheduleSession[];
  holidays?: HolidayEvent[];
  holidayTypes?: HolidayType[];
  classId?: string | null;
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

function buildMonthGrid(year: number, monthIndex: number) {
  const firstOfMonth = new Date(year, monthIndex, 1);
  const startMon = getMondayOfWeek(firstOfMonth);
  return Array.from({ length: 42 }, (_, i) => {
    const dt = addDays(startMon, i);
    return {
      dayNum: dt.getDate(),
      monthIndex: dt.getMonth(),
      year: dt.getFullYear(),
      inMonth: dt.getMonth() === monthIndex,
      iso: toIsoDate(dt),
    };
  });
}

type SlideDir = 'next' | 'prev' | 'fade';

/**
 * Canvas-native 7-day weekly calendar strip with circular dates, live-drag smooth swipe
 * left/right week switching with gentle slide-fade transitions, distinct session vs. holiday dots,
 * and an expandable swipeable full-month calendar BottomSheet.
 */
export const WeeklyCalendarStrip: React.FC<WeeklyCalendarStripProps> = ({
  selectedDate,
  weekAnchor,
  sessionDates,
  holidayDates,
  sessions = [],
  holidays = [],
  holidayTypes = [],
  classId = null,
  onSelectDate,
  onChangeWeek,
}) => {
  const todayIso = toIsoDate(new Date());
  const [monthOpen, setMonthOpen] = useState(false);

  // Smooth week transition animation + live finger drag offset
  const [weekAnim, setWeekAnim] = useState<{ key: number; dir: SlideDir }>({
    key: 0,
    dir: 'fade',
  });
  const [weekDragX, setWeekDragX] = useState(0);
  const [weekDragging, setWeekDragging] = useState(false);

  // Month sheet local browsing state + smooth slide animation + live drag offset
  const initialDate = parseIso(selectedDate || weekAnchor || todayIso);
  const [sheetYear, setSheetYear] = useState(initialDate.getFullYear());
  const [sheetMonth, setSheetMonth] = useState(initialDate.getMonth());
  const [sheetSelectedIso, setSheetSelectedIso] = useState<string>(selectedDate || todayIso);
  const [monthAnim, setMonthAnim] = useState<{ key: number; dir: SlideDir }>({
    key: 0,
    dir: 'fade',
  });
  const [monthDragX, setMonthDragX] = useState(0);
  const [monthDragging, setMonthDragging] = useState(false);

  // Sync month sheet when opened
  useEffect(() => {
    if (!monthOpen) return;
    const base = parseIso(selectedDate || weekAnchor || todayIso);
    setSheetYear(base.getFullYear());
    setSheetMonth(base.getMonth());
    setSheetSelectedIso(selectedDate || todayIso);
    setMonthDragX(0);
    setMonthDragging(false);
  }, [monthOpen, selectedDate, weekAnchor, todayIso]);

  // Touch swipe tracking for week strip (ignoring left-edge x <= 28px so edge swipe-back works)
  const weekTouchRef = useRef<{ x: number; y: number; active: boolean; lockedHorizontal: boolean }>({
    x: 0,
    y: 0,
    active: false,
    lockedHorizontal: false,
  });

  // Touch swipe tracking for month sheet
  const monthTouchRef = useRef<{ x: number; y: number; active: boolean; lockedHorizontal: boolean }>({
    x: 0,
    y: 0,
    active: false,
    lockedHorizontal: false,
  });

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
    setWeekAnim((prev) => ({
      key: prev.key + 1,
      dir: deltaDays > 0 ? 'next' : 'prev',
    }));
    onChangeWeek(nextIso);
    if (selectedDate) {
      const nextSel = toIsoDate(addDays(parseIso(selectedDate), deltaDays));
      onSelectDate(nextSel);
    }
  };

  const jumpToWeek = (targetIso: string) => {
    const dir: SlideDir =
      targetIso > weekAnchor ? 'next' : targetIso < weekAnchor ? 'prev' : 'fade';
    if (dir !== 'fade') {
      setWeekAnim((prev) => ({ key: prev.key + 1, dir }));
    }
    onChangeWeek(targetIso);
  };

  const shiftSheetMonth = (deltaMonths: number) => {
    const dt = new Date(sheetYear, sheetMonth + deltaMonths, 1);
    setMonthAnim((prev) => ({
      key: prev.key + 1,
      dir: deltaMonths > 0 ? 'next' : 'prev',
    }));
    setSheetYear(dt.getFullYear());
    setSheetMonth(dt.getMonth());
  };

  const monthCells = useMemo(() => buildMonthGrid(sheetYear, sheetMonth), [sheetYear, sheetMonth]);

  // Trim trailing 6th row if all 7 cells belong to next month
  const trimmedMonthCells = useMemo(() => {
    const lastRow = monthCells.slice(35);
    if (lastRow.every((c) => !c.inMonth)) return monthCells.slice(0, 35);
    return monthCells;
  }, [monthCells]);

  // Day & Month previews inside expanded BottomSheet
  const sheetDaySessions = useMemo(
    () =>
      sessions
        .filter((s) => s.date === sheetSelectedIso)
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [sessions, sheetSelectedIso],
  );

  const sheetDayHolidays = useMemo(
    () => findHolidaysForDate(sheetSelectedIso, holidays, holidayTypes, classId),
    [sheetSelectedIso, holidays, holidayTypes, classId],
  );

  const sheetMonthHolidays = useMemo(() => {
    const monthStart = toIsoDate(new Date(sheetYear, sheetMonth, 1));
    const monthEnd = toIsoDate(new Date(sheetYear, sheetMonth + 1, 0));
    return holidays
      .filter((h) => {
        if (h.endDate < monthStart || h.startDate > monthEnd) return false;
        if (classId && h.scope === 'CLASSES' && !h.classIds.includes(classId)) return false;
        return true;
      })
      .sort((a, b) => a.startDate.localeCompare(b.startDate));
  }, [holidays, sheetYear, sheetMonth, classId]);

  const animClassFor = (dir: SlideDir) =>
    dir === 'next' ? 'anim-slide-next' : dir === 'prev' ? 'anim-slide-prev' : 'anim-gentle-fade';

  const renderDayCircle = (
    iso: string,
    dayNum: number,
    isSelected: boolean,
    isOutsideMonth = false,
    onClick: () => void,
  ) => {
    const isToday = iso === todayIso;
    const hasSession = sessionDates.has(iso);
    const isHoliday = holidayDates.has(iso);
    const isFuture = iso > todayIso;

    let circleBg = 'transparent';
    let circleFg = 'var(--p-fg)';
    let circleRing = 'none';

    if (isSelected) {
      circleBg = 'var(--p-brand)';
      circleFg = 'var(--p-on-brand)';
    } else if (isHoliday) {
      circleBg = 'rgba(147, 51, 234, 0.14)';
      circleFg = 'var(--p-fg)';
      if (isToday) circleRing = 'inset 0 0 0 1.5px var(--p-brand)';
    } else if (isToday) {
      circleBg = 'var(--p-brand-soft)';
      circleFg = 'var(--p-brand-text)';
    }

    return (
      <button
        key={iso}
        type="button"
        onClick={onClick}
        className="flex flex-col items-center justify-center py-0.5 cursor-pointer select-none group"
        style={{
          opacity: isOutsideMonth
            ? 0.34
            : !isSelected && isFuture && !hasSession && !isHoliday
              ? 0.62
              : 1,
        }}
      >
        <span
          className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold tabular-nums leading-none transition-all duration-200 group-active:scale-90"
          style={{
            background: circleBg,
            color: circleFg,
            boxShadow: circleRing,
          }}
        >
          {dayNum}
        </span>

        {/* Indicator dots below circle: brand dot = scheduled session, purple dot = holiday/feast */}
        <span className="flex items-center justify-center gap-1 mt-1 h-1.5">
          {hasSession && !isHoliday && (
            <span
              className="w-1.5 h-1.5 rounded-full"
              style={{ background: 'var(--p-brand)' }}
              title="Có lịch học / điểm danh"
            />
          )}
          {isHoliday && (
            <span
              className="w-1.5 h-1.5 rounded-full"
              style={{ background: '#9333EA' }}
              title="Ngày nghỉ / Ngày lễ"
            />
          )}
          {hasSession && isHoliday && (
            <span
              className="w-1.5 h-1.5 rounded-full opacity-55"
              style={{ background: '#D97706' }}
              title="Lịch học trùng ngày nghỉ (Miễn điểm danh)"
            />
          )}
        </span>
      </button>
    );
  };

  return (
    <>
      {/* Canvas-Native Weekly Calendar (No Section Card Background!) */}
      <div
        data-no-tab-swipe="true"
        className="space-y-2 select-none"
        onTouchStart={(e) => {
          const t = e.touches[0];
          if (!t || t.clientX <= 28) {
            weekTouchRef.current.active = false;
            return;
          }
          weekTouchRef.current = { x: t.clientX, y: t.clientY, active: true, lockedHorizontal: false };
          setWeekDragging(false);
        }}
        onTouchMove={(e) => {
          if (!weekTouchRef.current.active) return;
          const t = e.touches[0];
          if (!t) return;
          const dx = t.clientX - weekTouchRef.current.x;
          const dy = t.clientY - weekTouchRef.current.y;
          if (!weekTouchRef.current.lockedHorizontal) {
            if (Math.abs(dy) > 14 && Math.abs(dy) > Math.abs(dx)) {
              weekTouchRef.current.active = false;
              setWeekDragX(0);
              setWeekDragging(false);
              return;
            }
            if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.15) {
              weekTouchRef.current.lockedHorizontal = true;
              setWeekDragging(true);
            }
          }
          if (weekTouchRef.current.lockedHorizontal) {
            const clamped = Math.max(-42, Math.min(42, dx * 0.45));
            setWeekDragX(clamped);
          }
        }}
        onTouchEnd={(e) => {
          if (!weekTouchRef.current.active) return;
          const wasHorizontal = weekTouchRef.current.lockedHorizontal;
          weekTouchRef.current.active = false;
          weekTouchRef.current.lockedHorizontal = false;
          setWeekDragging(false);
          setWeekDragX(0);
          const t = e.changedTouches[0];
          if (!t) return;
          const dx = t.clientX - weekTouchRef.current.x;
          const dy = t.clientY - weekTouchRef.current.y;
          if ((wasHorizontal || Math.abs(dx) > Math.abs(dy) * 1.25) && Math.abs(dx) > 40) {
            shiftWeek(dx < 0 ? 7 : -7);
          }
        }}
        onTouchCancel={() => {
          weekTouchRef.current.active = false;
          weekTouchRef.current.lockedHorizontal = false;
          setWeekDragging(false);
          setWeekDragX(0);
        }}
      >
        {/* Top Row: Month Heading (tappable to expand) + Quick Actions */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-0.5 min-w-0">
            <button
              type="button"
              onClick={() => shiftWeek(-7)}
              className="btn-ghost w-8 h-8 flex items-center justify-center cursor-pointer shrink-0"
              title="Tuần trước"
              aria-label="Tuần trước"
            >
              <CaretLeft size={16} weight="bold" />
            </button>
            <button
              type="button"
              onClick={() => setMonthOpen(true)}
              className="btn-ghost px-2 py-1 text-sm font-bold inline-flex items-center gap-1.5 min-w-0 cursor-pointer"
              title="Mở rộng lịch tháng"
            >
              <span key={monthHeading} className="clamp-1 anim-gentle-fade">
                {monthHeading}
              </span>
              <ArrowsOutSimple size={14} weight="bold" className="p-muted shrink-0" />
            </button>
            <button
              type="button"
              onClick={() => shiftWeek(7)}
              className="btn-ghost w-8 h-8 flex items-center justify-center cursor-pointer shrink-0"
              title="Tuần sau"
              aria-label="Tuần sau"
            >
              <CaretRight size={16} weight="bold" />
            </button>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {(!isCurrentWeek || selectedDate !== todayIso) && (
              <button
                type="button"
                onClick={() => {
                  jumpToWeek(todayIso);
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
                selectedDate === null ? 'p-surface p-shadow font-bold' : 'btn-ghost p-muted'
              }`}
            >
              {selectedDate === null ? 'Tất cả' : 'Xem tất cả'}
            </button>
          </div>
        </div>

        {/* Row 1: 7 Weekday Labels */}
        <div className="grid grid-cols-7 text-center">
          {weekDays.map((d) => (
            <div
              key={`lbl-${d.label}`}
              className="text-[11px] font-bold uppercase tracking-wide py-0.5"
              style={{
                color: d.label === 'CN' ? 'var(--p-brand-text)' : 'var(--p-muted)',
              }}
            >
              {d.label}
            </div>
          ))}
        </div>

        {/* Row 2: Smooth Animated + Live-Drag 7 Circular Day Buttons */}
        <div className="overflow-hidden">
          <div
            style={{
              transform: `translate3d(${weekDragX}px, 0, 0)`,
              opacity: weekDragX ? Math.max(0.68, 1 - Math.abs(weekDragX) / 140) : 1,
              transition: weekDragging
                ? 'none'
                : 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease',
            }}
          >
            <div
              key={weekAnim.key}
              className={`grid grid-cols-7 text-center ${
                weekAnim.key > 0 ? animClassFor(weekAnim.dir) : ''
              }`}
            >
              {weekDays.map((d) =>
                renderDayCircle(d.iso, d.dayNum, selectedDate === d.iso, false, () => {
                  onChangeWeek(d.iso);
                  onSelectDate(d.iso);
                }),
              )}
            </div>
          </div>
        </div>

        {/* Ultra-compact Legend */}
        <div className="flex items-center justify-between gap-2 px-1 pt-0.5 text-[11px] p-muted">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full" style={{ background: 'var(--p-brand)' }} />
              Có lịch học
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full" style={{ background: '#9333EA' }} />
              Ngày nghỉ / Lễ
            </span>
          </div>
          <button
            type="button"
            onClick={() => setMonthOpen(true)}
            className="font-semibold inline-flex items-center gap-1 cursor-pointer hover:underline"
            style={{ color: 'var(--p-brand-text)' }}
          >
            Mở rộng
          </button>
        </div>
      </div>

      {/* Expandable Full-Month Calendar BottomSheet (Smooth Swipe Left/Right to Change Months) */}
      <BottomSheet
        open={monthOpen}
        onClose={() => setMonthOpen(false)}
        title={`Tháng ${sheetMonth + 1}, ${sheetYear}`}
        subtitle="Vuốt trái / phải để chuyển tháng · Chạm ngày để xem lịch & ngày nghỉ"
        footer={
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                onSelectDate(null);
                setMonthOpen(false);
              }}
              className="btn-ghost w-full py-3 text-sm font-semibold cursor-pointer"
            >
              Xem tất cả ngày
            </button>
            <button
              type="button"
              onClick={() => {
                jumpToWeek(sheetSelectedIso);
                onSelectDate(sheetSelectedIso);
                setMonthOpen(false);
              }}
              className="btn-primary w-full py-3 text-sm font-semibold cursor-pointer"
            >
              Chọn {formatViDate(sheetSelectedIso).replace(/^[^,]+,\s*/, '')}
            </button>
          </div>
        }
      >
        <div
          className="space-y-3.5 pb-1 select-none"
          onTouchStart={(e) => {
            const t = e.touches[0];
            if (!t) return;
            monthTouchRef.current = { x: t.clientX, y: t.clientY, active: true, lockedHorizontal: false };
            setMonthDragging(false);
          }}
          onTouchMove={(e) => {
            if (!monthTouchRef.current.active) return;
            const t = e.touches[0];
            if (!t) return;
            const dx = t.clientX - monthTouchRef.current.x;
            const dy = t.clientY - monthTouchRef.current.y;
            if (!monthTouchRef.current.lockedHorizontal) {
              if (Math.abs(dy) > 14 && Math.abs(dy) > Math.abs(dx)) {
                monthTouchRef.current.active = false;
                setMonthDragX(0);
                setMonthDragging(false);
                return;
              }
              if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.15) {
                monthTouchRef.current.lockedHorizontal = true;
                setMonthDragging(true);
              }
            }
            if (monthTouchRef.current.lockedHorizontal) {
              const clamped = Math.max(-44, Math.min(44, dx * 0.45));
              setMonthDragX(clamped);
            }
          }}
          onTouchEnd={(e) => {
            if (!monthTouchRef.current.active) return;
            const wasHorizontal = monthTouchRef.current.lockedHorizontal;
            monthTouchRef.current.active = false;
            monthTouchRef.current.lockedHorizontal = false;
            setMonthDragging(false);
            setMonthDragX(0);
            const t = e.changedTouches[0];
            if (!t) return;
            const dx = t.clientX - monthTouchRef.current.x;
            const dy = t.clientY - monthTouchRef.current.y;
            if ((wasHorizontal || Math.abs(dx) > Math.abs(dy) * 1.25) && Math.abs(dx) > 42) {
              shiftSheetMonth(dx < 0 ? 1 : -1);
            }
          }}
          onTouchCancel={() => {
            monthTouchRef.current.active = false;
            monthTouchRef.current.lockedHorizontal = false;
            setMonthDragging(false);
            setMonthDragX(0);
          }}
        >
          {/* Month Switcher Row */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => shiftSheetMonth(-1)}
                className="btn-secondary w-9 h-9 flex items-center justify-center cursor-pointer"
                title="Tháng trước"
                aria-label="Tháng trước"
              >
                <CaretLeft size={17} weight="bold" />
              </button>
              <button
                type="button"
                onClick={() => shiftSheetMonth(1)}
                className="btn-secondary w-9 h-9 flex items-center justify-center cursor-pointer"
                title="Tháng sau"
                aria-label="Tháng sau"
              >
                <CaretRight size={17} weight="bold" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                const now = new Date();
                const targetVal = now.getFullYear() * 12 + now.getMonth();
                const currentVal = sheetYear * 12 + sheetMonth;
                if (targetVal !== currentVal) {
                  setMonthAnim((prev) => ({
                    key: prev.key + 1,
                    dir: targetVal > currentVal ? 'next' : 'prev',
                  }));
                }
                setSheetYear(now.getFullYear());
                setSheetMonth(now.getMonth());
                setSheetSelectedIso(todayIso);
              }}
              className="btn-ghost px-3 py-1.5 text-xs font-bold cursor-pointer"
              style={{ color: 'var(--p-brand-text)' }}
            >
              Về hôm nay
            </button>
          </div>

          {/* Weekday Labels */}
          <div className="grid grid-cols-7 text-center">
            {WEEKDAY_LABELS.map((lbl) => (
              <div
                key={`sh-lbl-${lbl}`}
                className="text-[11px] font-bold uppercase py-1"
                style={{ color: lbl === 'CN' ? 'var(--p-brand-text)' : 'var(--p-muted)' }}
              >
                {lbl}
              </div>
            ))}
          </div>

          {/* Smooth Animated + Live-Drag Monthly Circular Grid */}
          <div className="overflow-hidden">
            <div
              style={{
                transform: `translate3d(${monthDragX}px, 0, 0)`,
                opacity: monthDragX ? Math.max(0.68, 1 - Math.abs(monthDragX) / 150) : 1,
                transition: monthDragging
                  ? 'none'
                  : 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease',
              }}
            >
              <div
                key={monthAnim.key}
                className={`grid grid-cols-7 gap-y-1 text-center ${
                  monthAnim.key > 0 ? animClassFor(monthAnim.dir) : ''
                }`}
              >
                {trimmedMonthCells.map((cell) =>
                  renderDayCircle(
                    cell.iso,
                    cell.dayNum,
                    sheetSelectedIso === cell.iso,
                    !cell.inMonth,
                    () => {
                      setSheetSelectedIso(cell.iso);
                      if (!cell.inMonth) {
                        const targetVal = cell.year * 12 + cell.monthIndex;
                        const currentVal = sheetYear * 12 + sheetMonth;
                        setMonthAnim((prev) => ({
                          key: prev.key + 1,
                          dir: targetVal > currentVal ? 'next' : 'prev',
                        }));
                        setSheetYear(cell.year);
                        setSheetMonth(cell.monthIndex);
                      }
                    },
                  ),
                )}
              </div>
            </div>
          </div>

          {/* Legend */}
          <div
            className="flex items-center justify-center gap-4 pt-2.5 text-xs p-muted"
            style={{ borderTop: '1px solid var(--p-divider)' }}
          >
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full" style={{ background: 'var(--p-brand)' }} />
              Có lịch học
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full" style={{ background: '#9333EA' }} />
              Ngày nghỉ / Lễ
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-full"
                style={{ background: 'var(--p-brand-soft)' }}
              />
              Hôm nay
            </span>
          </div>

          {/* Selected Day Preview: Holidays & Scheduled Sessions */}
          <div key={sheetSelectedIso} className="rounded-[18px] p-3 p-subtle space-y-2 text-xs anim-gentle-fade">
            <div className="font-bold flex items-center justify-between gap-2">
              <span>{formatViDate(sheetSelectedIso)}</span>
              <span className="p-muted tabular-nums">
                {sheetDaySessions.length} buổi · {sheetDayHolidays.length} ngày nghỉ
              </span>
            </div>

            {sheetDayHolidays.map(({ holiday, holidayType, skipsAttendance }) => {
              const col = holidayType
                ? HOLIDAY_COLOR_META[holidayType.color]
                : HOLIDAY_COLOR_META.purple;
              return (
                <div
                  key={holiday.id}
                  className="rounded-xl px-2.5 py-2 flex items-start gap-2"
                  style={{ background: col.bg, color: col.fg }}
                >
                  <CalendarSlash size={15} weight="bold" className="shrink-0 mt-0.5" />
                  <div className="min-w-0 flex-1">
                    <div className="font-bold clamp-1">{holiday.title}</div>
                    <div className="opacity-85">
                      {holidayType?.name || 'Ngày nghỉ'}
                      {skipsAttendance ? ' · Miễn điểm danh' : ''}
                    </div>
                  </div>
                </div>
              );
            })}

            {sheetDaySessions.length > 0 ? (
              <div className="space-y-1.5">
                {sheetDaySessions.map((s) => {
                  const typeMeta = SESSION_TYPE_META[s.sessionType];
                  const match = findMatchingHolidayForSession(s, holidays, holidayTypes);
                  const isWaived = Boolean(match?.skipsAttendance);
                  return (
                    <div
                      key={s.id}
                      className="rounded-xl px-2.5 py-2 p-surface flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className={`font-semibold clamp-1 ${isWaived ? 'line-through opacity-60' : ''}`}>
                          {s.title}
                        </div>
                        <div className="p-muted inline-flex items-center gap-1.5 mt-0.5 tabular-nums">
                          <span>{typeMeta.shortLabel}</span>
                          <span>·</span>
                          <span className="inline-flex items-center gap-0.5">
                            <Clock size={11} /> {s.startTime}–{s.endTime}
                          </span>
                        </div>
                      </div>
                      {isWaived && (
                        <span className="st-pill st-purple shrink-0">Miễn ĐD</span>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : sheetDayHolidays.length === 0 ? (
              <div className="p-muted">Không có buổi học hoặc ngày nghỉ nào trong ngày này.</div>
            ) : null}
          </div>

          {/* All Holidays in This Month Summary */}
          {sheetMonthHolidays.length > 0 && (
            <div className="space-y-1.5 text-xs">
              <div className="font-bold p-muted px-0.5">
                Ngày nghỉ / Lễ trong Tháng {sheetMonth + 1} ({sheetMonthHolidays.length})
              </div>
              <div className="space-y-1">
                {sheetMonthHolidays.map((h) => {
                  const ht = holidayTypes.find((t) => t.id === h.typeId);
                  const col = ht ? HOLIDAY_COLOR_META[ht.color] : HOLIDAY_COLOR_META.purple;
                  return (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => setSheetSelectedIso(h.startDate)}
                      className="w-full rounded-xl px-3 py-2 p-subtle flex items-center justify-between gap-2 text-left cursor-pointer hover:brightness-95 transition"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ background: col.dot }}
                        />
                        <span className="font-semibold clamp-1">{h.title}</span>
                      </div>
                      <span className="p-muted tabular-nums shrink-0">
                        {h.startDate === h.endDate
                          ? formatViDate(h.startDate).replace(/^[^,]+,\s*/, '')
                          : `${formatViDate(h.startDate).replace(/^[^,]+,\s*/, '')} – ${formatViDate(h.endDate).replace(/^[^,]+,\s*/, '')}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </BottomSheet>
    </>
  );
};
