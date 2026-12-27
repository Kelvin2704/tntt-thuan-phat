import React, { useEffect, useState } from 'react';
import { Trash } from '@phosphor-icons/react';
import { BottomSheet } from '../BottomSheet';
import { HOLIDAY_COLOR_META, SESSION_TYPE_META, toIsoDate } from '../../data/scheduleDefaults';
import type {
  ClassScheduleSession,
  HolidayColor,
  HolidayEvent,
  HolidayType,
  ParishClass,
  ScheduleScope,
  SessionType,
} from '../../types/parish';

/* 1. Create / Edit Class Schedule Session Sheet */
interface SessionFormSheetProps {
  open: boolean;
  onClose: () => void;
  existing: ClassScheduleSession | null;
  classes: ParishClass[];
  onSave: (session: Omit<ClassScheduleSession, 'id'>, existingId: string | null) => void;
  onDelete: (sessionId: string) => void;
}

const SESSION_TYPES: SessionType[] = ['CATECHISM', 'SUNDAY_MASS', 'WEEKDAY_MASS', 'EVENT'];

export const SessionFormSheet: React.FC<SessionFormSheetProps> = ({
  open,
  onClose,
  existing,
  classes,
  onSave,
  onDelete,
}) => {
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(toIsoDate(new Date()));
  const [startTime, setStartTime] = useState('08:45');
  const [endTime, setEndTime] = useState('10:00');
  const [sessionType, setSessionType] = useState<SessionType>('CATECHISM');
  const [scope, setScope] = useState<ScheduleScope>('ALL');
  const [classIds, setClassIds] = useState<string[]>([]);
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!open) return;
    if (existing) {
      setTitle(existing.title);
      setDate(existing.date);
      setStartTime(existing.startTime);
      setEndTime(existing.endTime);
      setSessionType(existing.sessionType);
      setScope(existing.scope);
      setClassIds(existing.classIds);
      setNote(existing.note);
    } else {
      setTitle('Giáo lý Chúa Nhật');
      setDate(toIsoDate(new Date()));
      setStartTime('08:45');
      setEndTime('10:00');
      setSessionType('CATECHISM');
      setScope('ALL');
      setClassIds([]);
      setNote('');
    }
  }, [open, existing]);

  const toggleClass = (id: string) => {
    setClassIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !date) return;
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
    );
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={existing ? 'Sửa lịch học' : 'Thêm lịch học / Thánh lễ'}
      footer={
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-2.5">
            <button type="button" onClick={onClose} className="btn-ghost w-full py-3 text-sm font-semibold cursor-pointer">
              Hủy
            </button>
            <button type="submit" form="session-form" className="btn-primary w-full py-3 text-sm font-semibold cursor-pointer">
              {existing ? 'Lưu thay đổi' : 'Tạo buổi học'}
            </button>
          </div>
          {existing && (
            <button
              type="button"
              onClick={() => onDelete(existing.id)}
              className="btn-destructive-ghost w-full py-2 text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Trash size={15} /> Xóa buổi học này
            </button>
          )}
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
            <label className="block p-muted mb-1.5">Ngày *</label>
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
            <div className="grid grid-cols-3 gap-1.5 pt-1 max-h-40 overflow-y-auto">
              {classes.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => toggleClass(c.id)}
                  className={`div-${c.division} filter-grid-chip ${classIds.includes(c.id) ? 'is-active' : ''}`}
                >
                  <span className="clamp-1">{c.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <label className="block p-muted mb-1.5">Ghi chú</label>
          <textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} className="p-input" placeholder="Ghi chú buổi học / Thánh lễ..." />
        </div>
      </form>
    </BottomSheet>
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

  useEffect(() => {
    if (!open) return;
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
    <BottomSheet
      open={open}
      onClose={onClose}
      title={existing ? 'Sửa loại ngày nghỉ' : 'Tạo loại ngày nghỉ'}
      footer={
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-2.5">
            <button type="button" onClick={onClose} className="btn-ghost w-full py-3 text-sm font-semibold cursor-pointer">
              Hủy
            </button>
            <button type="submit" form="holiday-type-form" className="btn-primary w-full py-3 text-sm font-semibold cursor-pointer">
              {existing ? 'Lưu thay đổi' : 'Tạo loại nghỉ'}
            </button>
          </div>
          {existing && (
            <button
              type="button"
              onClick={() => onDelete(existing.id)}
              className="btn-destructive-ghost w-full py-2 text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Trash size={15} /> Xóa loại ngày nghỉ
            </button>
          )}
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
      </form>
    </BottomSheet>
  );
};

/* 3. Create / Edit Holiday Event Sheet */
interface HolidayEventFormSheetProps {
  open: boolean;
  onClose: () => void;
  existing: HolidayEvent | null;
  holidayTypes: HolidayType[];
  classes: ParishClass[];
  onSave: (ev: Omit<HolidayEvent, 'id'>, existingId: string | null) => void;
  onDelete: (holidayId: string) => void;
}

export const HolidayEventFormSheet: React.FC<HolidayEventFormSheetProps> = ({
  open,
  onClose,
  existing,
  holidayTypes,
  classes,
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

  useEffect(() => {
    if (!open) return;
    if (existing) {
      setTitle(existing.title);
      setTypeId(existing.typeId);
      setStartDate(existing.startDate);
      setEndDate(existing.endDate);
      setScope(existing.scope);
      setClassIds(existing.classIds);
      setSkipAttendance(existing.skipAttendance);
      setNote(existing.note);
    } else {
      const defType = holidayTypes[0];
      setTitle('');
      setTypeId(defType?.id || 'ht-feast');
      const today = toIsoDate(new Date());
      setStartDate(today);
      setEndDate(today);
      setScope('ALL');
      setClassIds([]);
      setSkipAttendance(defType ? defType.skipAttendance : true);
      setNote('');
    }
  }, [open, existing, holidayTypes]);

  const toggleClass = (id: string) => {
    setClassIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !startDate) return;
    const finalEnd = endDate && endDate >= startDate ? endDate : startDate;
    onSave(
      {
        title: title.trim(),
        typeId,
        startDate,
        endDate: finalEnd,
        scope,
        classIds: scope === 'ALL' ? [] : classIds,
        skipAttendance,
        note: note.trim(),
      },
      existing?.id || null,
    );
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={existing ? 'Sửa ngày nghỉ' : 'Thêm ngày nghỉ mới'}
      footer={
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-2.5">
            <button type="button" onClick={onClose} className="btn-ghost w-full py-3 text-sm font-semibold cursor-pointer">
              Hủy
            </button>
            <button type="submit" form="holiday-event-form" className="btn-primary w-full py-3 text-sm font-semibold cursor-pointer">
              {existing ? 'Lưu thay đổi' : 'Lưu ngày nghỉ'}
            </button>
          </div>
          {existing && (
            <button
              type="button"
              onClick={() => onDelete(existing.id)}
              className="btn-destructive-ghost w-full py-2 text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Trash size={15} /> Xóa ngày nghỉ
            </button>
          )}
        </div>
      }
    >
      <form id="holiday-event-form" onSubmit={handleSubmit} className="space-y-4 text-sm pb-2">
        <div>
          <label className="block p-muted mb-1.5">Tên ngày nghỉ *</label>
          <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="VD: Nghỉ Lễ Phục Sinh..." className="p-input" />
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
            <strong>Không cần điểm danh</strong> đi học trong khoảng ngày nghỉ này.
          </span>
        </label>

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
            <div className="grid grid-cols-3 gap-1.5 pt-1 max-h-40 overflow-y-auto">
              {classes.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => toggleClass(c.id)}
                  className={`div-${c.division} filter-grid-chip ${classIds.includes(c.id) ? 'is-active' : ''}`}
                >
                  <span className="clamp-1">{c.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <label className="block p-muted mb-1.5">Ghi chú</label>
          <textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Thông báo thêm cho phụ huynh / GLV..." className="p-input" />
        </div>
      </form>
    </BottomSheet>
  );
};
