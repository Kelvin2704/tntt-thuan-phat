import React, { useState } from 'react';
import {
  CalendarSlash,
  CaretLeft,
  House,
  PencilSimple,
  Plus,
  Tag,
} from '@phosphor-icons/react';
import { HOLIDAY_COLOR_META, formatViDate } from '../data/scheduleDefaults';
import type { HolidayEvent, HolidayType, ParishClass } from '../types/parish';

interface HolidayConfigPageProps {
  classes: ParishClass[];
  holidayTypes: HolidayType[];
  holidays: HolidayEvent[];
  onBack: () => void;
  onGoHome?: () => void;
  onAddHolidayEvent: () => void;
  onEditHolidayEvent: (event: HolidayEvent) => void;
  onAddHolidayType: () => void;
  onEditHolidayType: (ht: HolidayType) => void;
}

export const HolidayConfigPage: React.FC<HolidayConfigPageProps> = ({
  classes,
  holidayTypes,
  holidays,
  onBack,
  onGoHome,
  onAddHolidayEvent,
  onEditHolidayEvent,
  onAddHolidayType,
  onEditHolidayType,
}) => {
  const [subTab, setSubTab] = useState<'events' | 'types'>('events');

  const sortedHolidays = [...holidays].sort((a, b) => a.startDate.localeCompare(b.startDate));

  const scopeText = (h: HolidayEvent) => {
    if (h.scope === 'ALL' || !h.classIds.length) return 'Toàn Xứ Đoàn';
    const names = h.classIds
      .map((id) => classes.find((c) => c.id === id)?.name)
      .filter(Boolean) as string[];
    return names.length <= 2 ? names.join(', ') : `${names[0]}, ${names[1]} +${names.length - 2}`;
  };

  return (
    <div className="page-enter flex-1 flex flex-col pb-12">
      {/* Clean Standardized Subpage Header */}
      <header
        className="sticky top-0 z-20 px-4 py-3 flex items-center justify-between gap-2 backdrop-blur-md"
        style={{
          background: 'color-mix(in srgb, var(--p-canvas) 90%, transparent)',
          borderBottom: '1px solid var(--p-divider)',
        }}
      >
        <div className="flex items-center gap-1 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="btn-ghost w-9 h-9 -ml-1.5 flex items-center justify-center cursor-pointer shrink-0"
            title="Quay lại"
            aria-label="Quay lại"
          >
            <CaretLeft size={21} weight="bold" />
          </button>
          {onGoHome && (
            <button
              type="button"
              onClick={onGoHome}
              className="btn-ghost w-8 h-8 flex items-center justify-center p-muted cursor-pointer shrink-0"
              title="Về Trang chủ"
              aria-label="Về Trang chủ"
            >
              <House size={18} />
            </button>
          )}
          <h1 className="text-lg font-bold tracking-tight clamp-1">Cấu hình ngày nghỉ</h1>
        </div>
        <button
          type="button"
          onClick={subTab === 'events' ? onAddHolidayEvent : onAddHolidayType}
          className="header-btn-primary w-9 h-9 flex items-center justify-center cursor-pointer shrink-0"
          title={subTab === 'events' ? 'Thêm ngày nghỉ' : 'Thêm loại ngày nghỉ'}
          aria-label="Thêm mới"
        >
          <Plus size={20} weight="bold" />
        </button>
      </header>

      {/* Segmented Switch: Lịch ngày nghỉ vs Loại ngày nghỉ */}
      <div className="px-4 pt-4 pb-3 space-y-3">
        <div className="grid grid-cols-2 p-1 rounded-full p-subtle">
          <button
            type="button"
            onClick={() => setSubTab('events')}
            className={`py-2 rounded-full text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition cursor-pointer ${
              subTab === 'events' ? 'p-surface p-shadow' : 'p-muted'
            }`}
          >
            <CalendarSlash size={16} />
            <span className="clamp-1">Lịch nghỉ ({holidays.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('types')}
            className={`py-2 rounded-full text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition cursor-pointer ${
              subTab === 'types' ? 'p-surface p-shadow' : 'p-muted'
            }`}
          >
            <Tag size={16} />
            <span className="clamp-1">Loại nghỉ ({holidayTypes.length})</span>
          </button>
        </div>

        <div className="rounded-[16px] px-3.5 py-2.5 text-xs p-muted leading-relaxed p-subtle">
          Khi một ngày thuộc <strong>Lịch nghỉ</strong> có bật <strong>Miễn điểm danh</strong>, các buổi học trùng ngày đó sẽ tự động bỏ qua bước điểm danh.
        </div>
      </div>

      {/* Edge-to-Edge Zero-Radius List */}
      <div className="flex-1 p-surface" style={{ borderTop: '1px solid var(--p-divider)' }}>
        {subTab === 'events' ? (
          sortedHolidays.length === 0 ? (
            <div className="py-12 px-4 text-center space-y-3">
              <div className="text-base font-semibold">Chưa có ngày nghỉ nào</div>
              <p className="text-sm p-muted clamp-2">
                Thêm ngày Lễ Trọng, Tết hoặc lịch nghỉ hè để hệ thống tự miễn điểm danh.
              </p>
              <button
                type="button"
                onClick={onAddHolidayEvent}
                className="btn-primary px-5 py-2.5 text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus size={16} weight="bold" /> Thêm ngày nghỉ
              </button>
            </div>
          ) : (
            <div className="p-divider">
              {sortedHolidays.map((h) => {
                const ht = holidayTypes.find((t) => t.id === h.typeId);
                const col = HOLIDAY_COLOR_META[ht?.color || 'amber'];
                const dateRange =
                  h.startDate === h.endDate
                    ? formatViDate(h.startDate)
                    : `${formatViDate(h.startDate)} → ${formatViDate(h.endDate)}`;
                return (
                  <div
                    key={h.id}
                    onClick={() => onEditHolidayEvent(h)}
                    className="list-row px-4 py-3.5 flex items-start justify-between gap-3 cursor-pointer"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="st-pill" style={{ backgroundColor: col.bg, color: col.fg }}>
                          {ht?.name || 'Ngày nghỉ'}
                        </span>
                        {h.skipAttendance && <span className="st-pill st-warning">Miễn điểm danh</span>}
                      </div>
                      <div className="text-[15px] font-semibold clamp-1">{h.title}</div>
                      <div className="text-xs font-medium tabular-nums">{dateRange}</div>
                      <div className="text-xs p-muted clamp-2">
                        Phạm vi: {scopeText(h)}
                        {h.note ? ` · ${h.note}` : ''}
                      </div>
                    </div>
                    <span className="btn-ghost w-8 h-8 flex items-center justify-center p-muted shrink-0">
                      <PencilSimple size={15} />
                    </span>
                  </div>
                );
              })}
            </div>
          )
        ) : holidayTypes.length === 0 ? (
          <div className="py-12 px-4 text-center space-y-3">
            <div className="text-base font-semibold">Chưa có loại ngày nghỉ</div>
            <button
              type="button"
              onClick={onAddHolidayType}
              className="btn-primary px-5 py-2.5 text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus size={16} weight="bold" /> Tạo loại ngày nghỉ
            </button>
          </div>
        ) : (
          <div className="p-divider">
            {holidayTypes.map((ht) => {
              const col = HOLIDAY_COLOR_META[ht.color];
              const usedCount = holidays.filter((h) => h.typeId === ht.id).length;
              return (
                <div
                  key={ht.id}
                  onClick={() => onEditHolidayType(ht)}
                  className="list-row px-4 py-3.5 flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <span
                      className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 font-bold text-xs"
                      style={{ backgroundColor: col.bg, color: col.fg }}
                    >
                      <span className="w-3 h-3 rounded-full" style={{ backgroundColor: col.dot }} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-[15px] font-semibold clamp-1">{ht.name}</div>
                      <div className="text-xs p-muted clamp-2">
                        {ht.skipAttendance ? 'Tự động miễn điểm danh' : 'Vẫn theo dõi điểm danh'}
                        {ht.description ? ` · ${ht.description}` : ''}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="st-pill st-info">{usedCount}</span>
                    <PencilSimple size={15} className="p-muted" />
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
