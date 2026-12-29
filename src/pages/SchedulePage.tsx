import React, { useMemo } from 'react';
import {
  CalendarCheck,
  CalendarSlash,
  CaretRight,
  Clock,
  PencilSimple,
  Plus,
  QrCode,
  Sparkle,
} from '@phosphor-icons/react';
import { WeeklyCalendarStrip } from '../components/WeeklyCalendarStrip';
import {
  HOLIDAY_COLOR_META,
  SESSION_TYPE_META,
  findHolidaysForDate,
  findMatchingHolidayForSession,
  formatViDate,
  toIsoDate,
} from '../data/scheduleDefaults';
import type {
  AttendanceRecord,
  ClassScheduleSession,
  HolidayEvent,
  HolidayType,
  ParishClass,
} from '../types/parish';

interface SchedulePageProps {
  classes: ParishClass[];
  schedules: ClassScheduleSession[];
  holidayTypes: HolidayType[];
  holidays: HolidayEvent[];
  attendance: AttendanceRecord[];
  selectedDate: string | null;
  weekAnchor: string;
  canManageSchedules?: boolean;
  canManageHolidays?: boolean;
  canTakeAttendance?: boolean;
  onSelectDate: (isoDate: string | null) => void;
  onChangeWeek: (anchorIso: string) => void;
  onOpenHolidays: () => void;
  onAddSession: () => void;
  onEditSession: (session: ClassScheduleSession) => void;
  onMarkDateAsHoliday: (isoDate: string) => void;
  onOpenAttendanceSession: (sessionId: string) => void;
  onOpenScannerForSession: (sessionId: string) => void;
  onQuickGenerateSundays: () => void;
}

export const SchedulePage: React.FC<SchedulePageProps> = ({
  classes,
  schedules,
  holidayTypes,
  holidays,
  attendance,
  selectedDate,
  weekAnchor,
  canManageSchedules = true,
  canManageHolidays = true,
  canTakeAttendance = true,
  onSelectDate,
  onChangeWeek,
  onOpenHolidays,
  onAddSession,
  onEditSession,
  onMarkDateAsHoliday,
  onOpenAttendanceSession,
  onOpenScannerForSession,
  onQuickGenerateSundays,
}) => {
  const todayIso = toIsoDate(new Date());

  const sessionDateSet = useMemo(() => new Set(schedules.map((s) => s.date)), [schedules]);

  const holidayDateSet = useMemo(() => {
    const set = new Set<string>();
    holidays.forEach((h) => {
      const start = new Date(`${h.startDate}T00:00:00`);
      const end = new Date(`${h.endDate}T00:00:00`);
      for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        set.add(toIsoDate(d));
      }
    });
    return set;
  }, [holidays]);

  const selectedDayHolidays = useMemo(
    () => (selectedDate ? findHolidaysForDate(selectedDate, holidays, holidayTypes) : []),
    [selectedDate, holidays, holidayTypes],
  );

  const visibleSessions = useMemo(() => {
    const base = selectedDate
      ? schedules.filter((s) => s.date === selectedDate)
      : schedules;
    return [...base].sort(
      (a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime),
    );
  }, [schedules, selectedDate]);

  const scopeLabel = (s: ClassScheduleSession) => {
    if (s.scope === 'ALL' || !s.classIds.length) return 'Toàn Xứ Đoàn';
    const names = s.classIds
      .map((id) => classes.find((c) => c.id === id)?.name)
      .filter(Boolean) as string[];
    if (!names.length) return `${s.classIds.length} lớp`;
    return names.length <= 2 ? names.join(', ') : `${names[0]}, ${names[1]} +${names.length - 2}`;
  };

  return (
    <div className="page-enter flex-1 flex flex-col pb-28">
      {/* Canvas-Native 7-Day Weekly Calendar Strip + Holiday Config Entry */}
      <div className="px-4 pt-3 pb-3 space-y-3">
        <WeeklyCalendarStrip
          selectedDate={selectedDate}
          weekAnchor={weekAnchor}
          sessionDates={sessionDateSet}
          holidayDates={holidayDateSet}
          sessions={schedules}
          holidays={holidays}
          holidayTypes={holidayTypes}
          onSelectDate={onSelectDate}
          onChangeWeek={onChangeWeek}
        />

        {/* Selected Day Holiday Banner */}
        {selectedDayHolidays.map(({ holiday, holidayType, skipsAttendance }) => {
          const col = holidayType
            ? HOLIDAY_COLOR_META[holidayType.color]
            : HOLIDAY_COLOR_META.purple;
          return (
            <button
              key={holiday.id}
              type="button"
              onClick={canManageHolidays ? onOpenHolidays : undefined}
              className={`w-full rounded-[18px] px-3.5 py-3 flex items-start justify-between gap-2.5 text-left ${
                canManageHolidays ? 'cursor-pointer' : ''
              }`}
              style={{ backgroundColor: col.bg, color: col.fg }}
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <CalendarSlash size={18} weight="bold" className="shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <div className="text-sm font-bold leading-snug clamp-1">{holiday.title}</div>
                  <div className="text-xs opacity-90 mt-0.5 clamp-2">
                    {holidayType?.name || 'Ngày nghỉ'}
                    {skipsAttendance ? ' · Nghỉ học, không cần điểm danh' : ''}
                    {holiday.note ? ` — ${holiday.note}` : ''}
                  </div>
                </div>
              </div>
              {canManageHolidays && <CaretRight size={15} className="shrink-0 mt-1 opacity-75" />}
            </button>
          );
        })}

        {/* Compact Holiday Config Shortcut */}
        {canManageHolidays && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenHolidays}
              className="flex-1 p-surface rounded-[18px] px-3.5 py-2.5 p-shadow flex items-center justify-between gap-2.5 text-left cursor-pointer list-row min-w-0"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
                  style={{ background: 'var(--p-brand-soft)', color: 'var(--p-brand-text)' }}
                >
                  <CalendarSlash size={17} />
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-bold clamp-1">Cấu hình ngày nghỉ</div>
                  <div className="text-xs p-muted clamp-1">
                    {holidays.length} ngày nghỉ · {holidayTypes.length} loại
                  </div>
                </div>
              </div>
              <CaretRight size={16} className="p-muted shrink-0" />
            </button>

            {selectedDate && selectedDayHolidays.length === 0 && (
              <button
                type="button"
                onClick={() => onMarkDateAsHoliday(selectedDate)}
                className="btn-secondary px-3 py-2.5 rounded-[18px] text-xs font-semibold shrink-0 cursor-pointer"
                title="Đánh dấu ngày đang chọn là ngày nghỉ"
              >
                + Báo nghỉ
              </button>
            )}
          </div>
        )}
      </div>

      {/* Attendance Categories List for Selected Date (or All Dates) */}
      <div className="flex-1 p-surface" style={{ borderTop: '1px solid var(--p-divider)' }}>
        <div
          className="px-4 py-2.5 flex items-center justify-between text-xs font-bold p-muted"
          style={{ borderBottom: '1px solid var(--p-divider)' }}
        >
          <span className="clamp-1">
            {selectedDate
              ? `Hạng mục điểm danh · ${formatViDate(selectedDate)}`
              : 'Tất cả buổi điểm danh'}
          </span>
          <span className="tabular-nums shrink-0">{visibleSessions.length} mục</span>
        </div>

        {visibleSessions.length === 0 ? (
          <div className="py-10 px-4 text-center space-y-3">
            <div className="text-base font-semibold">
              {selectedDate
                ? `Không có mục điểm danh ngày ${formatViDate(selectedDate)}`
                : 'Chưa có buổi học nào'}
            </div>
            <p className="text-sm p-muted max-w-xs mx-auto clamp-2">
              {canManageSchedules
                ? 'Chạm vào ngày có chấm tròn trên lịch tuần, xem tất cả hoặc tạo mới buổi học / Thánh lễ.'
                : 'Chạm vào ngày có chấm tròn trên lịch tuần hoặc xem tất cả các buổi học.'}
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-2 pt-1 max-w-xs mx-auto">
              {selectedDate && schedules.length > 0 ? (
                <button
                  type="button"
                  onClick={() => onSelectDate(null)}
                  className="btn-secondary w-full py-2.5 px-4 text-sm font-semibold cursor-pointer"
                >
                  Xem tất cả ({schedules.length} buổi)
                </button>
              ) : (
                canManageSchedules && (
                  <button
                    type="button"
                    onClick={onQuickGenerateSundays}
                    className="btn-primary w-full py-2.5 px-4 text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Sparkle size={16} weight="bold" /> Tạo nhanh 4 tuần CN
                  </button>
                )
              )}
              {canManageSchedules && (
                <button
                  type="button"
                  onClick={onAddSession}
                  className="btn-primary w-full py-2.5 px-4 text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus size={16} weight="bold" /> Tạo buổi mới
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="p-divider">
            {visibleSessions.map((s) => {
              const typeMeta = SESSION_TYPE_META[s.sessionType];
              const match = findMatchingHolidayForSession(s, holidays, holidayTypes);
              const isWaived = Boolean(match?.skipsAttendance);
              const isFuture = s.date > todayIso;
              const holColor = match?.holidayType
                ? HOLIDAY_COLOR_META[match.holidayType.color]
                : HOLIDAY_COLOR_META.amber;
              const presentCount = attendance.filter(
                (r) => r.sessionId === s.id && r.status === 'PRESENT',
              ).length;
              const excusedCount = attendance.filter(
                (r) => r.sessionId === s.id && r.status === 'EXCUSED',
              ).length;

              return (
                <div
                  key={s.id}
                  onClick={() => onOpenAttendanceSession(s.id)}
                  className="list-row px-4 py-3.5 flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className={`st-pill ${typeMeta.badgeClass}`}>{typeMeta.shortLabel}</span>
                      {isWaived ? (
                        <span
                          className="st-pill"
                          style={{ backgroundColor: holColor.bg, color: holColor.fg }}
                        >
                          Ngày nghỉ · Không điểm danh
                        </span>
                      ) : isFuture ? (
                        <span className="st-pill p-subtle p-muted">
                          Sắp tới{excusedCount > 0 ? ` · ${excusedCount} xin phép` : ' · Xin phép trước'}
                        </span>
                      ) : presentCount > 0 ? (
                        <span className="st-pill st-success inline-flex items-center gap-1 tabular-nums">
                          <CalendarCheck size={12} weight="bold" /> {presentCount} có mặt
                        </span>
                      ) : (
                        <span className="st-pill p-subtle p-muted">Chưa điểm danh</span>
                      )}
                    </div>

                    <div
                      className={`text-[15px] font-semibold leading-snug clamp-1 ${
                        isWaived ? 'line-through opacity-65' : ''
                      }`}
                    >
                      {s.title}
                    </div>

                    <div className="flex items-center gap-2 text-xs p-muted">
                      <span className="font-semibold tabular-nums" style={{ color: 'var(--p-fg)' }}>
                        {formatViDate(s.date)}
                      </span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Clock size={12} /> {s.startTime}–{s.endTime}
                      </span>
                    </div>

                    <div className="text-xs p-muted clamp-1">
                      Phạm vi: {scopeLabel(s)}
                      {isWaived && match ? ` · Lý do: ${match.holiday.title}` : ''}
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {canTakeAttendance && !isWaived && !isFuture && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenScannerForSession(s.id);
                        }}
                        className="header-btn-primary w-9 h-9 flex items-center justify-center cursor-pointer"
                        title="Quét QR điểm danh"
                        aria-label="Quét QR điểm danh"
                      >
                        <QrCode size={18} weight="bold" />
                      </button>
                    )}
                    {canManageSchedules && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onEditSession(s);
                        }}
                        className="btn-ghost w-8 h-8 flex items-center justify-center p-muted cursor-pointer"
                        title="Sửa buổi học"
                        aria-label="Sửa buổi học"
                      >
                        <PencilSimple size={16} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
