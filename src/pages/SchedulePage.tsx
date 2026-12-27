import React, { useState } from 'react';
import {
  CalendarCheck,
  CalendarPlus,
  CalendarSlash,
  CaretRight,
  Clock,
  PencilSimple,
  Sparkle,
} from '@phosphor-icons/react';
import {
  HOLIDAY_COLOR_META,
  SESSION_TYPE_META,
  findMatchingHolidayForSession,
  formatViDate,
} from '../data/scheduleDefaults';
import type {
  ClassScheduleSession,
  HolidayEvent,
  HolidayType,
  ParishClass,
  SessionType,
} from '../types/parish';

interface SchedulePageProps {
  classes: ParishClass[];
  schedules: ClassScheduleSession[];
  holidayTypes: HolidayType[];
  holidays: HolidayEvent[];
  onOpenHolidays: () => void;
  onAddSession: () => void;
  onEditSession: (session: ClassScheduleSession) => void;
  onQuickGenerateSundays: () => void;
}

const FILTER_OPTIONS: Array<{ id: 'ALL' | SessionType; label: string }> = [
  { id: 'ALL', label: 'Tất cả' },
  { id: 'CATECHISM', label: 'Giáo lý' },
  { id: 'SUNDAY_MASS', label: 'Lễ CN' },
  { id: 'WEEKDAY_MASS', label: 'Lễ tuần' },
];

export const SchedulePage: React.FC<SchedulePageProps> = ({
  classes,
  schedules,
  holidayTypes,
  holidays,
  onOpenHolidays,
  onAddSession,
  onEditSession,
  onQuickGenerateSundays,
}) => {
  const [filterType, setFilterType] = useState<'ALL' | SessionType>('ALL');

  const sorted = [...schedules]
    .filter((s) => filterType === 'ALL' || s.sessionType === filterType)
    .sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime));

  const waivedCount = schedules.filter((s) => {
    const m = findMatchingHolidayForSession(s, holidays, holidayTypes);
    return Boolean(m?.skipsAttendance);
  }).length;

  const activeAttendanceCount = schedules.length - waivedCount;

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
      {/* Compact KPI + Holiday Config Entry with clean top padding */}
      <div className="px-4 pt-4 pb-3 space-y-3">
        <section className="p-surface rounded-[20px] p-3.5 p-shadow grid grid-cols-3 text-center">
          <div className="py-0.5">
            <div className="text-lg font-bold tabular-nums" style={{ color: 'var(--p-brand-text)' }}>
              {activeAttendanceCount}
            </div>
            <div className="text-xs p-muted clamp-1">Buổi điểm danh</div>
          </div>
          <div
            className="py-0.5"
            style={{ borderLeft: '1px solid var(--p-divider)', borderRight: '1px solid var(--p-divider)' }}
          >
            <div className="text-lg font-bold tabular-nums" style={{ color: 'var(--p-warning)' }}>
              {waivedCount}
            </div>
            <div className="text-xs p-muted clamp-1">Miễn do nghỉ</div>
          </div>
          <button type="button" onClick={onOpenHolidays} className="py-0.5 cursor-pointer">
            <div className="text-lg font-bold tabular-nums">{holidays.length}</div>
            <div className="text-xs p-muted clamp-1">Ngày nghỉ</div>
          </button>
        </section>

        {/* Dedicated Holiday Config Banner */}
        <button
          type="button"
          onClick={onOpenHolidays}
          className="w-full p-surface rounded-[18px] px-4 py-3 p-shadow flex items-center justify-between gap-3 text-left cursor-pointer list-row"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span
              className="w-9 h-9 rounded-full flex items-center justify-center shrink-0"
              style={{ background: 'var(--p-brand-soft)', color: 'var(--p-brand-text)' }}
            >
              <CalendarSlash size={18} />
            </span>
            <div className="min-w-0">
              <div className="text-sm font-bold clamp-1">Cấu hình loại ngày nghỉ &amp; lịch nghỉ</div>
              <div className="text-xs p-muted clamp-1">
                {holidayTypes.length} loại ngày nghỉ · Tự động bỏ điểm danh khi trùng ngày nghỉ
              </div>
            </div>
          </div>
          <CaretRight size={16} className="p-muted shrink-0" />
        </button>

        {/* 4-column high-contrast filter chips */}
        <div className="grid grid-cols-4 gap-1.5">
          {FILTER_OPTIONS.map((opt) => {
            const active = filterType === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFilterType(opt.id)}
                className={`div-ALL filter-grid-chip ${active ? 'is-active' : ''}`}
              >
                <span className="clamp-1">{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Edge-to-Edge Zero-Radius Schedule List */}
      <div className="flex-1 p-surface" style={{ borderTop: '1px solid var(--p-divider)' }}>
        <div className="px-4 py-2.5 flex items-center justify-between text-xs font-bold p-muted" style={{ borderBottom: '1px solid var(--p-divider)' }}>
          <span>Lịch học &amp; Thánh lễ</span>
          <span className="tabular-nums">{sorted.length} buổi</span>
        </div>

        {sorted.length === 0 ? (
          <div className="py-12 px-4 text-center space-y-3">
            <div className="text-base font-semibold">Chưa có buổi học nào</div>
            <p className="text-sm p-muted max-w-xs mx-auto clamp-2">
              Tạo lịch học Chúa Nhật, Thánh lễ trong tuần hoặc sinh hoạt cho các lớp.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-2 pt-1 max-w-xs mx-auto">
              <button
                type="button"
                onClick={onQuickGenerateSundays}
                className="btn-primary w-full py-2.5 px-4 text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Sparkle size={16} weight="bold" /> Tạo nhanh 4 tuần CN
              </button>
              <button
                type="button"
                onClick={onAddSession}
                className="btn-secondary w-full py-2.5 px-4 text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <CalendarPlus size={16} /> Tạo buổi lẻ
              </button>
            </div>
          </div>
        ) : (
          <div className="p-divider">
            {sorted.map((s) => {
              const typeMeta = SESSION_TYPE_META[s.sessionType];
              const match = findMatchingHolidayForSession(s, holidays, holidayTypes);
              const isWaived = Boolean(match?.skipsAttendance);
              const holColor = match?.holidayType ? HOLIDAY_COLOR_META[match.holidayType.color] : HOLIDAY_COLOR_META.amber;

              return (
                <div
                  key={s.id}
                  onClick={() => onEditSession(s)}
                  className="list-row px-4 py-3.5 flex items-start justify-between gap-3 cursor-pointer"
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
                      ) : (
                        <span className="st-pill st-success inline-flex items-center gap-1">
                          <CalendarCheck size={12} weight="bold" /> Điểm danh
                        </span>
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

                  <span className="btn-ghost w-8 h-8 flex items-center justify-center p-muted shrink-0 mt-1">
                    <PencilSimple size={15} />
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
