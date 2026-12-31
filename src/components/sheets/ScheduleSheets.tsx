import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowsClockwise, CalendarSlash, Trash } from '@phosphor-icons/react';
import { BottomSheet } from '../BottomSheet';
import { ConfirmSheet } from '../ConfirmSheet';
import { SearchableSelect } from '../SearchableSelect';
import { DIVISIONS } from '../../data/constants';
import {
  HOLIDAY_COLOR_META,
  SESSION_TYPE_META,
  formatViDate,
  toIsoDate,
} from '../../data/scheduleDefaults';
import type {
  ClassScheduleSession,
  HolidayColor,
  HolidayEvent,
  HolidayType,
  ParishClass,
  ScheduleScope,
  SessionType,
} from '../../types/parish';

function parseIsoLocal(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function addDaysIso(iso: string, delta: number): string {
  const dt = parseIsoLocal(iso);
  dt.setDate(dt.getDate() + delta);
  return toIsoDate(dt);
}

const WEEKDAY_FULL = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
const REPEAT_WEEK_PRESETS = [4, 8, 12, 16];

/* 1. Create / Edit Class Schedule Session Sheet */
interface SessionFormSheetProps {
  open: boolean;
  onClose: () => void;
  existing: ClassScheduleSession | null;
  classes: ParishClass[];
  onSave: (
    session: Omit<ClassScheduleSession, 'id'>,
    existingId: string | null,
    repeat?: { enabled: boolean; weeks: number },
  ) => void;
  onDelete: (sessionId: string) => void;
  onMarkAsHoliday?: (session: ClassScheduleSession) => void;
}

const SESSION_TYPES: SessionType[] = ['CATECHISM', 'SUNDAY_MASS', 'WEEKDAY_MASS', 'EVENT'];

export const SessionFormSheet: React.FC<SessionFormSheetProps> = ({
  open,
  onClose,
  existing,
  classes,
  onSave,
  onDelete,
  onMarkAsHoliday,
}) => {
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(toIsoDate(new Date()));
  const [startTime, setStartTime] = useState('08:45');
  const [endTime, setEndTime] = useState('10:00');
  const [sessionType, setSessionType] = useState<SessionType>('CATECHISM');
  const [scope, setScope] = useState<ScheduleScope>('ALL');
  const [classIds, setClassIds] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const [repeatWeekly, setRepeatWeekly] = useState(false);
  const [repeatWeeks, setRepeatWeeks] = useState(8);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [confirmExitOpen, setConfirmExitOpen] = useState(false);
  const initialSnapRef = useRef('');

  const classOptions = useMemo(
    () =>
      classes.map((c) => ({
        value: c.id,
        label: c.name,
        subtitle: DIVISIONS[c.division].shortName,
        avatarText: c.short,
        divClass: `div-${c.division}`,
      })),
    [classes],
  );

  useEffect(() => {
    if (!open) return;
    setConfirmDeleteOpen(false);
    setConfirmExitOpen(false);
    if (existing) {
      const init = {
        title: existing.title,
        date: existing.date,
        startTime: existing.startTime,
        endTime: existing.endTime,
        sessionType: existing.sessionType,
        scope: existing.scope,
        classIds: existing.classIds,
        note: existing.note,
        repeatWeekly: false,
        repeatWeeks: 8,
      };
      setTitle(init.title);
      setDate(init.date);
      setStartTime(init.startTime);
      setEndTime(init.endTime);
      setSessionType(init.sessionType);
      setScope(init.scope);
      setClassIds(init.classIds);
      setNote(init.note);
      setRepeatWeekly(false);
      setRepeatWeeks(8);
      initialSnapRef.current = JSON.stringify(init);
    } else {
      const init = {
        title: 'Giáo lý Chúa Nhật',
        date: toIsoDate(new Date()),
        startTime: '08:45',
        endTime: '10:00',
        sessionType: 'CATECHISM' as SessionType,
        scope: 'ALL' as ScheduleScope,
        classIds: [] as string[],
        note: '',
        repeatWeekly: false,
        repeatWeeks: 8,
      };
      setTitle(init.title);
      setDate(init.date);
      setStartTime(init.startTime);
      setEndTime(init.endTime);
      setSessionType(init.sessionType);
      setScope(init.scope);
      setClassIds(init.classIds);
      setNote(init.note);
      setRepeatWeekly(false);
      setRepeatWeeks(8);
      initialSnapRef.current = JSON.stringify(init);
    }
  }, [open, existing]);

  const isDirty =
    open &&
    initialSnapRef.current !== '' &&
    JSON.stringify({
      title,
      date,
      startTime,
      endTime,
      sessionType,
      scope,
      classIds,
      note,
      repeatWeekly,
      repeatWeeks,
    }) !== initialSnapRef.current;

  const repeatEndIso = useMemo(
    () => addDaysIso(date, Math.max(0, repeatWeeks - 1) * 7),
    [date, repeatWeeks],
  );

  const weekdayName = useMemo(() => {
    const dt = parseIsoLocal(date);
    return Number.isNaN(dt.getTime()) ? '' : WEEKDAY_FULL[dt.getDay()];
  }, [date]);

  const handleRepeatUntilChange = (untilIso: string) => {
    if (!untilIso || untilIso < date) {
      setRepeatWeeks(1);
      return;
    }
    const diffDays = Math.round(
      (parseIsoLocal(untilIso).getTime() - parseIsoLocal(date).getTime()) / (1000 * 60 * 60 * 24),
    );
    const weeks = Math.min(52, Math.max(1, Math.floor(diffDays / 7) + 1));
    setRepeatWeeks(weeks);
  };

  const commitSave = () => {
    if (!title.trim() || !date) {
      setConfirmExitOpen(false);
      return;
    }
    setConfirmExitOpen(false);
    onSave(
      {
        title: title.trim(),
        date,
        startTime,
        endTime,
        sessionType,
        scope,
        classIds: scope === 'ALL' ? [] : classIds,
        note: note.trim(),
      },
      existing?.id || null,
      !existing && repeatWeekly ? { enabled: true, weeks: repeatWeeks } : undefined,
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    commitSave();
  };

  const handleRequestClose = () => {
    if (isDirty) setConfirmExitOpen(true);
    else onClose();
  };

  return (
    <>
      <BottomSheet
        open={open}
        onClose={handleRequestClose}
        title={existing ? 'Sửa lịch học' : 'Thêm lịch học / Thánh lễ'}
        footer={
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleRequestClose}
              className="btn-ghost w-full py-3 text-sm font-semibold cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={commitSave}
              disabled={!title.trim() || !date}
              className={`btn-primary w-full py-3 text-sm font-semibold cursor-pointer ${
                !title.trim() || !date ? 'opacity-50' : ''
              }`}
            >
              {existing
                ? 'Lưu thay đổi'
                : repeatWeekly && repeatWeeks > 1
                  ? `Tạo ${repeatWeeks} buổi`
                  : 'Tạo buổi học'}
            </button>
          </div>
        }
      >
        <form id="session-form" onSubmit={handleSubmit} className="space-y-4 text-sm pb-2">
          <div className="space-y-1.5">
            <label className="block font-semibold p-muted">Loại buổi</label>
            <div className="grid grid-cols-2 gap-2">
              {SESSION_TYPES.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => {
                    setSessionType(st);
                    if (!existing) setTitle(SESSION_TYPE_META[st].label);
                  }}
                  className={`div-ALL filter-grid-chip ${sessionType === st ? 'is-active' : ''}`}
                >
                  <span className="clamp-1">{SESSION_TYPE_META[st].shortLabel}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block p-muted mb-1.5">Tiêu đề buổi *</label>
            <input required value={title} onChange={(e) => setTitle(e.target.value)} className="p-input" placeholder="Giáo lý Chúa Nhật..." />
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="col-span-3 sm:col-span-1">
              <label className="block p-muted mb-1.5">{!existing && repeatWeekly ? 'Bắt đầu từ ngày *' : 'Ngày *'}</label>
              <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} className="p-input" />
            </div>
            <div>
              <label className="block p-muted mb-1.5">Bắt đầu</label>
              <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="p-input" />
            </div>
            <div>
              <label className="block p-muted mb-1.5">Kết thúc</label>
              <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} className="p-input" />
            </div>
          </div>

          {/* Weekly Recurrence Config (when creating schedules) */}
          {!existing && (
            <div className="space-y-2.5">
              <label className="block font-semibold p-muted">Tần suất lặp lại</label>
              <div className="grid grid-cols-2 p-1 rounded-full p-subtle">
                <button
                  type="button"
                  onClick={() => setRepeatWeekly(false)}
                  className={`py-2 rounded-full text-sm font-semibold cursor-pointer transition ${
                    !repeatWeekly ? 'p-surface p-shadow' : 'p-muted'
                  }`}
                >
                  Chỉ 1 buổi
                </button>
                <button
                  type="button"
                  onClick={() => setRepeatWeekly(true)}
                  className={`py-2 rounded-full text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition ${
                    repeatWeekly ? 'p-surface p-shadow' : 'p-muted'
                  }`}
                >
                  <ArrowsClockwise size={15} weight="bold" />
                  <span>Lặp mỗi tuần</span>
                </button>
              </div>

              {repeatWeekly && (
                <div className="rounded-[18px] p-3 p-subtle space-y-2.5">
                  <div className="grid grid-cols-4 gap-1.5">
                    {REPEAT_WEEK_PRESETS.map((w) => (
                      <button
                        key={w}
                        type="button"
                        onClick={() => setRepeatWeeks(w)}
                        className={`div-ALL filter-grid-chip ${repeatWeeks === w ? 'is-active' : ''}`}
                      >
                        <span>{w} tuần</span>
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 items-end">
                    <div>
                      <label className="block text-xs p-muted mb-1">Số tuần (tối đa 52)</label>
                      <input
                        type="number"
                        min={1}
                        max={52}
                        value={repeatWeeks}
                        onChange={(e) =>
                          setRepeatWeeks(Math.min(52, Math.max(1, Number(e.target.value) || 1)))
                        }
                        className="p-input p-surface"
                      />
                    </div>
                    <div>
                      <label className="block text-xs p-muted mb-1">Đến ngày</label>
                      <input
                        type="date"
                        min={date}
                        value={repeatEndIso}
                        onChange={(e) => handleRepeatUntilChange(e.target.value)}
                        className="p-input p-surface"
                      />
                    </div>
                  </div>

                  <div className="text-xs leading-relaxed p-muted">
                    Sẽ tạo nhanh <strong style={{ color: 'var(--p-fg)' }}>{repeatWeeks} buổi</strong> vào mỗi{' '}
                    <strong style={{ color: 'var(--p-fg)' }}>{weekdayName}</strong> ({formatViDate(date)} → {formatViDate(repeatEndIso)}).
                    Các buổi trùng <strong>Lịch nghỉ</strong> sẽ tự động được đánh dấu miễn điểm danh.
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="space-y-2">
            <label className="block font-semibold p-muted">Áp dụng cho</label>
            <div className="grid grid-cols-2 p-1 rounded-full p-subtle">
              <button
                type="button"
                onClick={() => setScope('ALL')}
                className={`py-2 rounded-full text-sm font-semibold cursor-pointer ${
                  scope === 'ALL' ? 'p-surface p-shadow' : 'p-muted'
                }`}
              >
                Toàn Xứ Đoàn
              </button>
              <button
                type="button"
                onClick={() => setScope('CLASSES')}
                className={`py-2 rounded-full text-sm font-semibold cursor-pointer ${
                  scope === 'CLASSES' ? 'p-surface p-shadow' : 'p-muted'
                }`}
              >
                Chọn từng lớp
              </button>
            </div>
            {scope === 'CLASSES' && (
              <SearchableSelect
                mode="multi"
                values={classIds}
                onChange={setClassIds}
                options={classOptions}
                placeholder="Gõ tên lớp để chọn..."
              />
            )}
          </div>

          <div>
            <label className="block p-muted mb-1.5">Ghi chú</label>
            <textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} className="p-input" placeholder="Ghi chú buổi học / Thánh lễ..." />
          </div>

          {existing && (
            <div className="pt-4 space-y-2" style={{ borderTop: '1px solid var(--p-divider)' }}>
              <div className="text-xs font-bold uppercase tracking-wider p-muted">Thao tác khác</div>
              {onMarkAsHoliday && (
                <button
                  type="button"
                  onClick={() => {
                    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
                    onMarkAsHoliday(existing);
                  }}
                  className="btn-secondary w-full py-2.5 text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <CalendarSlash size={16} /> Đánh dấu ngày này là ngày nghỉ / lễ
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
                  setConfirmDeleteOpen(true);
                }}
                className="btn-destructive-ghost w-full py-2.5 text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Trash size={15} /> Xóa buổi học này
              </button>
            </div>
          )}
        </form>
      </BottomSheet>

      {existing && (
        <ConfirmSheet
          open={confirmDeleteOpen}
          onClose={() => setConfirmDeleteOpen(false)}
          variant="danger"
          title={`Xóa buổi "${existing.title}"?`}
          description={`Buổi học ngày ${formatViDate(existing.date)} sẽ bị xóa khỏi lịch học. Bạn có chắc chắn muốn xóa?`}
          confirmLabel="Xác nhận xóa"
          onConfirm={() => {
            setConfirmDeleteOpen(false);
            onDelete(existing.id);
          }}
        />
      )}

      <ConfirmSheet
        open={confirmExitOpen}
        onClose={() => setConfirmExitOpen(false)}
        variant="unsaved"
        title="Bạn có thay đổi chưa lưu"
        description="Thông tin lịch học bạn vừa nhập chưa được lưu. Bạn muốn lưu trước khi thoát?"
        onConfirm={commitSave}
        onDiscard={() => {
          setConfirmExitOpen(false);
          onClose();
        }}
      />
    </>
  );
};

/* 2. Create / Edit Holiday Type Sheet */
interface HolidayTypeFormSheetProps {
  open: boolean;
  onClose: () => void;
  existing: HolidayType | null;
  onSave: (ht: Omit<HolidayType, 'id'>, existingId: string | null) => void;
  onDelete: (typeId: string) => void;
}

const COLOR_KEYS: HolidayColor[] = ['purple', 'rose', 'amber', 'blue', 'green', 'slate'];

export const HolidayTypeFormSheet: React.FC<HolidayTypeFormSheetProps> = ({
  open,
  onClose,
  existing,
  onSave,
  onDelete,
}) => {
  const [name, setName] = useState('');
  const [color, setColor] = useState<HolidayColor>('purple');
  const [skipAttendance, setSkipAttendance] = useState(true);
  const [description, setDescription] = useState('');
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    setConfirmDeleteOpen(false);
    if (existing) {
      setName(existing.name);
      setColor(existing.color);
      setSkipAttendance(existing.skipAttendance);
      setDescription(existing.description);
    } else {
      setName('');
      setColor('purple');
      setSkipAttendance(true);
      setDescription('');
    }
  }, [open, existing]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave({ name: name.trim(), color, skipAttendance, description: description.trim() }, existing?.id || null);
  };

  return (
    <>
      <BottomSheet
        open={open}
        onClose={onClose}
        title={existing ? 'Sửa loại ngày nghỉ' : 'Tạo loại ngày nghỉ'}
        footer={
          <div className="grid grid-cols-2 gap-2.5">
            <button type="button" onClick={onClose} className="btn-ghost w-full py-3 text-sm font-semibold cursor-pointer">
              Hủy
            </button>
            <button
              type="submit"
              form="holiday-type-form"
              disabled={!name.trim()}
              className={`btn-primary w-full py-3 text-sm font-semibold cursor-pointer ${!name.trim() ? 'opacity-50' : ''}`}
            >
              {existing ? 'Lưu thay đổi' : 'Tạo loại nghỉ'}
            </button>
          </div>
        }
      >
        <form id="holiday-type-form" onSubmit={handleSubmit} className="space-y-4 text-sm pb-2">
          <div>
            <label className="block p-muted mb-1.5">Tên loại ngày nghỉ *</label>
            <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="VD: Lễ Trọng, Nghỉ Tết..." className="p-input" />
          </div>

          <div className="space-y-1.5">
            <label className="block font-semibold p-muted">Màu nhận diện</label>
            <div className="grid grid-cols-3 gap-2">
              {COLOR_KEYS.map((c) => {
                const m = HOLIDAY_COLOR_META[c];
                const active = color === c;
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    className="filter-grid-chip"
                    style={
                      active
                        ? { backgroundColor: m.dot, color: '#FFFFFF' }
                        : { backgroundColor: m.bg, color: m.fg }
                    }
                  >
                    <span className="clamp-1">{m.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <label className="flex items-start gap-2.5 p-3 rounded-2xl p-subtle cursor-pointer select-none">
            <input
              type="checkbox"
              checked={skipAttendance}
              onChange={(e) => setSkipAttendance(e.target.checked)}
              className="mt-1 w-4 h-4 shrink-0"
            />
            <span className="leading-relaxed">
              <strong>Tự động bỏ điểm danh</strong> cho mọi buổi học rơi vào loại ngày nghỉ này.
            </span>
          </label>

          <div>
            <label className="block p-muted mb-1.5">Mô tả</label>
            <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Mô tả ngắn..." className="p-input" />
          </div>

          {existing && (
            <div className="pt-4" style={{ borderTop: '1px solid var(--p-divider)' }}>
              <button
                type="button"
                onClick={() => {
                  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
                  setConfirmDeleteOpen(true);
                }}
                className="btn-destructive-ghost w-full py-2.5 text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Trash size={15} /> Xóa loại ngày nghỉ
              </button>
            </div>
          )}
        </form>
      </BottomSheet>

      {existing && (
        <ConfirmSheet
          open={confirmDeleteOpen}
          onClose={() => setConfirmDeleteOpen(false)}
          variant="danger"
          title={`Xóa loại "${existing.name}"?`}
          description="Loại ngày nghỉ này sẽ bị xóa khỏi cấu hình. Bạn có chắc chắn muốn tiếp tục?"
          confirmLabel="Xác nhận xóa"
          onConfirm={() => {
            setConfirmDeleteOpen(false);
            onDelete(existing.id);
          }}
        />
      )}
    </>
  );
};

/* 3. Create / Edit Holiday Event Sheet */
export interface HolidayPreset {
  date?: string;
  scope?: ScheduleScope;
  classIds?: string[];
  title?: string;
}

interface HolidayEventFormSheetProps {
  open: boolean;
  onClose: () => void;
  onBack?: () => void;
  existing: HolidayEvent | null;
  preset?: HolidayPreset | null;
  holidayTypes: HolidayType[];
  classes: ParishClass[];
  schedules: ClassScheduleSession[];
  onSave: (ev: Omit<HolidayEvent, 'id'>, existingId: string | null) => void;
  onDelete: (holidayId: string) => void;
}

export const HolidayEventFormSheet: React.FC<HolidayEventFormSheetProps> = ({
  open,
  onClose,
  onBack,
  existing,
  preset = null,
  holidayTypes,
  classes,
  schedules,
  onSave,
  onDelete,
}) => {
  const [title, setTitle] = useState('');
  const [typeId, setTypeId] = useState(holidayTypes[0]?.id || 'ht-feast');
  const [startDate, setStartDate] = useState(toIsoDate(new Date()));
  const [endDate, setEndDate] = useState(toIsoDate(new Date()));
  const [scope, setScope] = useState<ScheduleScope>('ALL');
  const [classIds, setClassIds] = useState<string[]>([]);
  const [skipAttendance, setSkipAttendance] = useState(true);
  const [note, setNote] = useState('');
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [confirmExitOpen, setConfirmExitOpen] = useState(false);
  const initialSnapRef = useRef('');

  const classOptions = useMemo(
    () =>
      classes.map((c) => ({
        value: c.id,
        label: c.name,
        subtitle: DIVISIONS[c.division].shortName,
        avatarText: c.short,
        divClass: `div-${c.division}`,
      })),
    [classes],
  );

  useEffect(() => {
    if (!open) return;
    setConfirmDeleteOpen(false);
    setConfirmExitOpen(false);
    if (existing) {
      const init = {
        title: existing.title,
        typeId: existing.typeId,
        startDate: existing.startDate,
        endDate: existing.endDate,
        scope: existing.scope,
        classIds: existing.classIds,
        skipAttendance: existing.skipAttendance,
        note: existing.note,
      };
      setTitle(init.title);
      setTypeId(init.typeId);
      setStartDate(init.startDate);
      setEndDate(init.endDate);
      setScope(init.scope);
      setClassIds(init.classIds);
      setSkipAttendance(init.skipAttendance);
      setNote(init.note);
      initialSnapRef.current = JSON.stringify(init);
    } else {
      const defType = holidayTypes[0];
      const d = preset?.date || toIsoDate(new Date());
      const init = {
        title: preset?.title || '',
        typeId: defType?.id || 'ht-feast',
        startDate: d,
        endDate: d,
        scope: (preset?.scope || 'ALL') as ScheduleScope,
        classIds: preset?.classIds || [],
        skipAttendance: defType ? defType.skipAttendance : true,
        note: '',
      };
      setTitle(init.title);
      setTypeId(init.typeId);
      setStartDate(init.startDate);
      setEndDate(init.endDate);
      setScope(init.scope);
      setClassIds(init.classIds);
      setSkipAttendance(init.skipAttendance);
      setNote(init.note);
      initialSnapRef.current = JSON.stringify(init);
    }
  }, [open, existing, preset, holidayTypes]);

  const isDirty =
    open &&
    initialSnapRef.current !== '' &&
    JSON.stringify({ title, typeId, startDate, endDate, scope, classIds, skipAttendance, note }) !==
      initialSnapRef.current;

  const effectiveEnd = endDate && endDate >= startDate ? endDate : startDate;

  const impactedSessions = useMemo(() => {
    if (!startDate) return [];
    return schedules
      .filter((s) => {
        if (s.date < startDate || s.date > effectiveEnd) return false;
        if (scope === 'ALL' || s.scope === 'ALL') return true;
        return s.classIds.some((cid) => classIds.includes(cid));
      })
      .sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime));
  }, [schedules, startDate, effectiveEnd, scope, classIds]);

  const commitSave = () => {
    if (!title.trim() || !startDate) {
      setConfirmExitOpen(false);
      return;
    }
    setConfirmExitOpen(false);
    onSave(
      {
        title: title.trim(),
        typeId,
        startDate,
        endDate: effectiveEnd,
        scope,
        classIds: scope === 'ALL' ? [] : classIds,
        skipAttendance,
        note: note.trim(),
      },
      existing?.id || null,
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    commitSave();
  };

  const handleRequestClose = () => {
    if (isDirty) setConfirmExitOpen(true);
    else onClose();
  };

  return (
    <>
      <BottomSheet
        open={open}
        onClose={handleRequestClose}
        onBack={onBack}
        title={existing ? 'Sửa ngày nghỉ' : 'Thêm ngày nghỉ / lễ'}
        footer={
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onBack || handleRequestClose}
              className="btn-ghost w-full py-3 text-sm font-semibold cursor-pointer"
            >
              {onBack ? 'Quay lại' : 'Hủy'}
            </button>
            <button
              type="button"
              onClick={commitSave}
              disabled={!title.trim() || !startDate}
              className={`btn-primary w-full py-3 text-sm font-semibold cursor-pointer ${
                !title.trim() || !startDate ? 'opacity-50' : ''
              }`}
            >
              {existing ? 'Lưu thay đổi' : 'Lưu ngày nghỉ'}
            </button>
          </div>
        }
      >
        <form id="holiday-event-form" onSubmit={handleSubmit} className="space-y-4 text-sm pb-2">
          <div>
            <label className="block p-muted mb-1.5">Tên ngày nghỉ / Ngày lễ *</label>
            <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="VD: Nghỉ Lễ Phục Sinh, Lễ Bổn Mạng..." className="p-input" />
          </div>

          <div className="space-y-1.5">
            <label className="block font-semibold p-muted">Loại ngày nghỉ</label>
            <div className="grid grid-cols-3 gap-1.5">
              {holidayTypes.map((ht) => {
                const col = HOLIDAY_COLOR_META[ht.color];
                const active = typeId === ht.id;
                return (
                  <button
                    key={ht.id}
                    type="button"
                    onClick={() => {
                      setTypeId(ht.id);
                      setSkipAttendance(ht.skipAttendance);
                    }}
                    className="filter-grid-chip"
                    style={active ? { backgroundColor: col.dot, color: '#FFFFFF' } : { backgroundColor: col.bg, color: col.fg }}
                  >
                    <span className="clamp-1">{ht.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block p-muted mb-1.5">Từ ngày *</label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  if (endDate < e.target.value) setEndDate(e.target.value);
                }}
                className="p-input"
              />
            </div>
            <div>
              <label className="block p-muted mb-1.5">Đến ngày *</label>
              <input
                type="date"
                required
                min={startDate}
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="p-input"
              />
            </div>
          </div>

          <label className="flex items-start gap-2.5 p-3 rounded-2xl p-subtle cursor-pointer select-none">
            <input
              type="checkbox"
              checked={skipAttendance}
              onChange={(e) => setSkipAttendance(e.target.checked)}
              className="mt-1 w-4 h-4 shrink-0"
            />
            <span className="leading-relaxed">
              <strong>Nghỉ học · Không cần điểm danh</strong> cho mọi buổi học trùng khoảng ngày này.
            </span>
          </label>

          {/* Live Impact Preview on Scheduled Sessions */}
          <div
            className="rounded-[18px] p-3 space-y-2 text-xs"
            style={
              impactedSessions.length > 0
                ? { background: 'rgba(147, 51, 234, 0.09)', color: 'var(--p-fg)' }
                : { background: 'var(--p-subtle)', color: 'var(--p-muted)' }
            }
          >
            <div className="flex items-center gap-1.5 font-bold">
              <CalendarSlash size={15} weight="bold" style={{ color: '#9333EA' }} />
              <span>
                {impactedSessions.length > 0
                  ? `Trùng ${impactedSessions.length} buổi học đã lên lịch`
                  : 'Chưa có buổi học nào trùng khoảng ngày này'}
              </span>
            </div>
            {impactedSessions.length > 0 ? (
              <>
                <div className="p-muted leading-relaxed">
                  {skipAttendance
                    ? 'Các buổi dưới đây sẽ tự động chuyển sang trạng thái Ngày nghỉ / Lễ và miễn điểm danh:'
                    : 'Các buổi dưới đây sẽ hiển thị ghi chú ngày lễ nhưng vẫn giữ điểm danh:'}
                </div>
                <div className="space-y-1">
                  {impactedSessions.slice(0, 4).map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl p-surface"
                    >
                      <span className="font-semibold clamp-1">{s.title}</span>
                      <span className="p-muted tabular-nums shrink-0">{formatViDate(s.date)}</span>
                    </div>
                  ))}
                  {impactedSessions.length > 4 && (
                    <div className="p-muted pl-1">+{impactedSessions.length - 4} buổi khác</div>
                  )}
                </div>
              </>
            ) : (
              <div className="leading-relaxed">
                Nếu bạn tạo thêm lịch lặp hàng tuần sau này, các buổi rơi vào ngày này cũng sẽ tự động áp dụng ngày nghỉ.
              </div>
            )}
          </div>

          <div className="space-y-2">
            <label className="block font-semibold p-muted">Phạm vi áp dụng</label>
            <div className="grid grid-cols-2 p-1 rounded-full p-subtle">
              <button
                type="button"
                onClick={() => setScope('ALL')}
                className={`py-2 rounded-full text-sm font-semibold cursor-pointer ${
                  scope === 'ALL' ? 'p-surface p-shadow' : 'p-muted'
                }`}
              >
                Toàn Xứ Đoàn
              </button>
              <button
                type="button"
                onClick={() => setScope('CLASSES')}
                className={`py-2 rounded-full text-sm font-semibold cursor-pointer ${
                  scope === 'CLASSES' ? 'p-surface p-shadow' : 'p-muted'
                }`}
              >
                Chọn lớp nghỉ
              </button>
            </div>
            {scope === 'CLASSES' && (
              <SearchableSelect
                mode="multi"
                values={classIds}
                onChange={setClassIds}
                options={classOptions}
                placeholder="Gõ tên lớp để chọn phạm vi nghỉ..."
              />
            )}
          </div>

          <div>
            <label className="block p-muted mb-1.5">Ghi chú</label>
            <textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Thông báo thêm cho phụ huynh / GLV..." className="p-input" />
          </div>

          {existing && (
            <div className="pt-4" style={{ borderTop: '1px solid var(--p-divider)' }}>
              <button
                type="button"
                onClick={() => {
                  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
                  setConfirmDeleteOpen(true);
                }}
                className="btn-destructive-ghost w-full py-2.5 text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Trash size={15} /> Xóa ngày nghỉ
              </button>
            </div>
          )}
        </form>
      </BottomSheet>

      {existing && (
        <ConfirmSheet
          open={confirmDeleteOpen}
          onClose={() => setConfirmDeleteOpen(false)}
          variant="danger"
          title={`Xóa ngày nghỉ "${existing.title}"?`}
          description="Các buổi học trùng khoảng ngày này sẽ quay lại trạng thái điểm danh bình thường."
          confirmLabel="Xác nhận xóa"
          onConfirm={() => {
            setConfirmDeleteOpen(false);
            onDelete(existing.id);
          }}
        />
      )}

      <ConfirmSheet
        open={confirmExitOpen}
        onClose={() => setConfirmExitOpen(false)}
        variant="unsaved"
        title="Bạn có thay đổi chưa lưu"
        description="Thông tin ngày nghỉ bạn vừa nhập chưa được lưu lại. Bạn muốn lưu trước khi thoát?"
        onConfirm={commitSave}
        onDiscard={() => {
          setConfirmExitOpen(false);
          onClose();
        }}
      />
    </>
  );
};
