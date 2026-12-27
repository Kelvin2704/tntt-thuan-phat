import React, { useEffect, useState } from 'react';
import { Trash } from '@phosphor-icons/react';
import { BottomSheet } from '../BottomSheet';
import { DIVISIONS, GRADES, PERSON_TYPES, STUDENT_DIV_CODES } from '../../data/constants';
import type { ParishClass, Person, StudentDivisionCode } from '../../types/parish';
import { getDisplayWithSaint, getInitials } from '../../utils/formatters';

interface ClassFormSheetProps {
  open: boolean;
  onClose: () => void;
  existing: ParishClass | null;
  classes: ParishClass[];
  people: Person[];
  onSave: (
    cls: Omit<ParishClass, 'id'>,
    staffIds: string[],
    existingId: string | null,
  ) => void;
  onDelete: (classId: string, transferToClassId: string | null) => void;
}

export const ClassFormSheet: React.FC<ClassFormSheetProps> = ({
  open,
  onClose,
  existing,
  classes,
  people,
  onSave,
  onDelete,
}) => {
  const [division, setDivision] = useState<StudentDivisionCode>('THIEU_NHI');
  const [gradeId, setGradeId] = useState('g-ts1');
  const [name, setName] = useState('');
  const [short, setShort] = useState('');
  const [room, setRoom] = useState('');
  const [selectedStaff, setSelectedStaff] = useState<string[]>([]);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [transferTo, setTransferTo] = useState('UNASSIGN');

  const assignableStaff = people.filter(
    (p) => PERSON_TYPES[p.personType].isStaff && !(p.assignedClasses || []).includes('ALL'),
  );

  useEffect(() => {
    if (!open) return;
    setConfirmDelete(false);
    setTransferTo('UNASSIGN');
    if (existing) {
      setDivision(existing.division);
      setGradeId(existing.gradeId);
      setName(existing.name);
      setShort(existing.short);
      setRoom(existing.room || '');
      const currentStaff = assignableStaff
        .filter((st) => (st.assignedClasses || []).includes(existing.id))
        .map((st) => st.id);
      setSelectedStaff(currentStaff);
    } else {
      setDivision('THIEU_NHI');
      setGradeId('g-ts1');
      setName('');
      setShort('');
      setRoom('Nhà Mục Vụ');
      setSelectedStaff([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, existing]);

  const divGrades = GRADES.filter((g) => g.division === division);

  const handleDivisionChange = (nextDiv: StudentDivisionCode) => {
    setDivision(nextDiv);
    const firstGrade = GRADES.find((g) => g.division === nextDiv);
    if (firstGrade) setGradeId(firstGrade.id);
  };

  const toggleStaff = (id: string) => {
    setSelectedStaff((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave(
      {
        division,
        gradeId,
        name: name.trim(),
        short: (short.trim() || name.trim().slice(-2)).toUpperCase(),
        room: room.trim(),
      },
      selectedStaff,
      existing?.id || null,
    );
  };

  if (confirmDelete && existing) {
    const count = people.filter((p) => !PERSON_TYPES[p.personType].isStaff && p.classId === existing.id).length;
    const otherClasses = classes.filter((c) => c.id !== existing.id);

    return (
      <BottomSheet
        open={open}
        onClose={onClose}
        title={`Xóa lớp ${existing.name}?`}
        footer={
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="btn-ghost w-full py-3 text-sm font-semibold cursor-pointer"
            >
              Quay lại
            </button>
            <button
              type="button"
              onClick={() => onDelete(existing.id, transferTo === 'UNASSIGN' ? null : transferTo)}
              className="btn-destructive-ghost w-full py-3 text-sm font-semibold cursor-pointer"
              style={{ background: 'rgba(220,38,38,0.12)', color: '#DC2626' }}
            >
              Xác nhận xóa
            </button>
          </div>
        }
      >
        <div className="space-y-3 text-sm pb-2">
          <p className="text-[15px] p-muted leading-relaxed">
            Lớp <strong>{existing.name}</strong> hiện có <strong>{count} thiếu nhi</strong>. Hồ sơ &amp; User ID của các em vẫn được giữ nguyên.
          </p>
          {count > 0 && (
            <div>
              <label className="block p-muted mb-1.5">Xử lý {count} thiếu nhi trong lớp này</label>
              <select value={transferTo} onChange={(e) => setTransferTo(e.target.value)} className="p-input">
                <option value="UNASSIGN">Gỡ khỏi lớp (để "Chưa xếp lớp")</option>
                {otherClasses.map((c) => (
                  <option key={c.id} value={c.id}>
                    Chuyển sang lớp: {c.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </BottomSheet>
    );
  }

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={existing ? `Chỉnh sửa ${existing.name}` : 'Tạo lớp học mới'}
      footer={
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="btn-ghost w-full py-3 text-[15px] font-semibold cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              form="class-react-form"
              className="btn-primary w-full py-3 text-[15px] font-semibold cursor-pointer"
            >
              {existing ? 'Lưu thay đổi' : 'Tạo lớp'}
            </button>
          </div>
          {existing && (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="btn-destructive-ghost w-full py-2.5 text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Trash size={16} /> Xóa lớp học này
            </button>
          )}
        </div>
      }
    >
      <form id="class-react-form" onSubmit={handleSubmit} className="space-y-4 text-sm pb-3">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block p-muted mb-1.5">Ngành</label>
            <select
              value={division}
              onChange={(e) => handleDivisionChange(e.target.value as StudentDivisionCode)}
              className="p-input"
            >
              {STUDENT_DIV_CODES.map((code) => (
                <option key={code} value={code}>
                  {DIVISIONS[code].shortName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block p-muted mb-1.5">Khối</label>
            <select value={gradeId} onChange={(e) => setGradeId(e.target.value)} className="p-input">
              {divGrades.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </div>
          <div className="col-span-2">
            <label className="block p-muted mb-1.5">Tên lớp *</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="VD: Thêm Sức 1C"
              className="p-input"
            />
          </div>
          <div>
            <label className="block p-muted mb-1.5">Ký hiệu ngắn</label>
            <input
              value={short}
              onChange={(e) => setShort(e.target.value)}
              maxLength={4}
              placeholder="1C"
              className="p-input"
            />
          </div>
          <div>
            <label className="block p-muted mb-1.5">Phòng học</label>
            <input
              value={room}
              onChange={(e) => setRoom(e.target.value)}
              placeholder="Nhà Mục Vụ · P.207"
              className="p-input"
            />
          </div>
        </div>

        {assignableStaff.length > 0 && (
          <div className="rounded-[18px] p-3.5 space-y-2.5" style={{ border: '1px solid var(--p-border)' }}>
            <div className="font-bold uppercase tracking-wider p-muted text-[13px]">
              Phân công Giáo lý viên phụ trách
            </div>
            <div className="space-y-2 max-h-44 overflow-y-auto">
              {assignableStaff.map((st) => (
                <label
                  key={st.id}
                  className={`div-${st.division} flex items-center gap-2.5 py-1 text-[15px] cursor-pointer select-none`}
                >
                  <input
                    type="checkbox"
                    className="w-4 h-4 shrink-0"
                    checked={selectedStaff.includes(st.id)}
                    onChange={() => toggleStaff(st.id)}
                  />
                  <span className="w-7 h-7 rounded-full d-avatar flex items-center justify-center font-bold text-[10px] shrink-0">
                    {getInitials(st)}
                  </span>
                  <span className="font-medium clamp-1">{getDisplayWithSaint(st)}</span>
                </label>
              ))}
            </div>
          </div>
        )}
      </form>
    </BottomSheet>
  );
};
