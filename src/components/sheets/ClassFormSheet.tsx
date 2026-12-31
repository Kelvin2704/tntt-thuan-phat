import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Trash } from '@phosphor-icons/react';
import { BottomSheet } from '../BottomSheet';
import { ConfirmSheet } from '../ConfirmSheet';
import { SearchableSelect } from '../SearchableSelect';
import { DIVISIONS, GRADES, PERSON_TYPES, STUDENT_DIV_CODES } from '../../data/constants';
import type { ParishClass, Person, StudentDivisionCode } from '../../types/parish';
import { getDisplayWithSaint, getInitials } from '../../utils/formatters';

interface ClassFormSheetProps {
  open: boolean;
  onClose: () => void;
  existing: ParishClass | null;
  defaultDivision?: StudentDivisionCode | null;
  classes: ParishClass[];
  people: Person[];
  canDelete?: boolean;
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
  defaultDivision = null,
  classes,
  people,
  canDelete = true,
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
  const [confirmSaveOpen, setConfirmSaveOpen] = useState(false);
  const [confirmExitOpen, setConfirmExitOpen] = useState(false);
  const initialSnapshotRef = useRef('');

  const assignableStaff = useMemo(
    () =>
      people.filter(
        (p) => PERSON_TYPES[p.personType].isStaff && !(p.assignedClasses || []).includes('ALL'),
      ),
    [people],
  );

  const staffOptions = useMemo(
    () =>
      assignableStaff.map((st) => ({
        value: st.id,
        label: getDisplayWithSaint(st),
        subtitle: `${PERSON_TYPES[st.personType].label} · ${st.userId}`,
        avatarText: getInitials(st),
        divClass: `div-${st.division}`,
        keywords: `${st.userId} ${st.roleTitle || ''}`,
      })),
    [assignableStaff],
  );

  useEffect(() => {
    if (!open) return;
    setConfirmDelete(false);
    setConfirmSaveOpen(false);
    setConfirmExitOpen(false);
    setTransferTo('UNASSIGN');
    if (existing) {
      const currentStaff = assignableStaff
        .filter((st) => (st.assignedClasses || []).includes(existing.id))
        .map((st) => st.id);
      const init = {
        division: existing.division,
        gradeId: existing.gradeId,
        name: existing.name,
        short: existing.short,
        room: existing.room || '',
        selectedStaff: currentStaff,
      };
      setDivision(init.division);
      setGradeId(init.gradeId);
      setName(init.name);
      setShort(init.short);
      setRoom(init.room);
      setSelectedStaff(init.selectedStaff);
      initialSnapshotRef.current = JSON.stringify(init);
    } else {
      const initDiv: StudentDivisionCode = defaultDivision || 'THIEU_NHI';
      const firstGrade = GRADES.find((g) => g.division === initDiv)?.id || 'g-ts1';
      const init = {
        division: initDiv,
        gradeId: firstGrade,
        name: '',
        short: '',
        room: 'Nhà Mục Vụ',
        selectedStaff: [] as string[],
      };
      setDivision(init.division);
      setGradeId(init.gradeId);
      setName(init.name);
      setShort(init.short);
      setRoom(init.room);
      setSelectedStaff(init.selectedStaff);
      initialSnapshotRef.current = JSON.stringify(init);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, existing, defaultDivision]);

  const isDirty =
    open &&
    initialSnapshotRef.current !== '' &&
    JSON.stringify({ division, gradeId, name, short, room, selectedStaff }) !==
      initialSnapshotRef.current;

  const divGrades = GRADES.filter((g) => g.division === division);

  const handleDivisionChange = (nextDiv: StudentDivisionCode) => {
    setDivision(nextDiv);
    const firstGrade = GRADES.find((g) => g.division === nextDiv);
    if (firstGrade) setGradeId(firstGrade.id);
  };

  const commitSave = () => {
    if (!name.trim()) {
      setConfirmSaveOpen(false);
      setConfirmExitOpen(false);
      return;
    }
    setConfirmSaveOpen(false);
    setConfirmExitOpen(false);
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (existing && isDirty) {
      setConfirmSaveOpen(true);
      return;
    }
    commitSave();
  };

  const handleRequestClose = () => {
    if (isDirty) setConfirmExitOpen(true);
    else onClose();
  };

  if (confirmDelete && existing) {
    const count = people.filter(
      (p) => !PERSON_TYPES[p.personType].isStaff && p.classId === existing.id,
    ).length;
    const otherClassOptions = [
      {
        value: 'UNASSIGN',
        label: 'Gỡ khỏi lớp (để "Chưa xếp lớp")',
        subtitle: 'Giữ nguyên toàn bộ hồ sơ thiếu nhi',
      },
      ...classes
        .filter((c) => c.id !== existing.id)
        .map((c) => ({
          value: c.id,
          label: `Chuyển sang lớp: ${c.name}`,
          subtitle: DIVISIONS[c.division].shortName,
          avatarText: c.short,
          divClass: `div-${c.division}`,
        })),
    ];

    return (
      <BottomSheet
        open={open}
        onClose={onClose}
        onBack={() => setConfirmDelete(false)}
        title={`Xóa lớp ${existing.name}?`}
        subtitle="Bước xác nhận xóa lớp học"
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
              className="w-full py-3 rounded-full text-sm font-semibold cursor-pointer"
              style={{ background: '#DC2626', color: '#FFFFFF' }}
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
              <SearchableSelect
                mode="single"
                value={transferTo}
                onChange={setTransferTo}
                options={otherClassOptions}
                placeholder="Gõ tìm lớp chuyển đến..."
              />
            </div>
          )}
        </div>
      </BottomSheet>
    );
  }

  return (
    <>
      <BottomSheet
        open={open}
        onClose={handleRequestClose}
        title={existing ? `Chỉnh sửa ${existing.name}` : 'Tạo lớp học mới'}
        footer={
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleRequestClose}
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
            {existing && canDelete && (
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

          {staffOptions.length > 0 && (
            <div className="rounded-[18px] p-3.5 space-y-2.5" style={{ border: '1px solid var(--p-border)' }}>
              <div className="font-bold uppercase tracking-wider p-muted text-[13px]">
                Phân công Giáo lý viên phụ trách ({selectedStaff.length})
              </div>
              <SearchableSelect
                mode="multi"
                values={selectedStaff}
                onChange={setSelectedStaff}
                options={staffOptions}
                sheetTitle="Chọn Giáo lý viên phụ trách"
                searchPlaceholder="Tìm tên Thánh, họ tên hoặc mã..."
                placeholder="Chọn Giáo lý viên / Sơ / Thầy phụ trách..."
              />
            </div>
          )}
        </form>
      </BottomSheet>

      <ConfirmSheet
        open={confirmSaveOpen}
        onClose={() => setConfirmSaveOpen(false)}
        variant="primary"
        title={`Xác nhận cập nhật lớp ${name.trim()}?`}
        description="Thông tin lớp học và danh sách Giáo lý viên phụ trách sẽ được cập nhật ngay."
        confirmLabel="Xác nhận lưu"
        onConfirm={commitSave}
      />

      <ConfirmSheet
        open={confirmExitOpen}
        onClose={() => setConfirmExitOpen(false)}
        variant="unsaved"
        title="Bạn có thay đổi chưa lưu"
        description="Thông tin lớp học bạn vừa chỉnh sửa chưa được lưu lại. Bạn muốn lưu trước khi thoát?"
        onConfirm={commitSave}
        onDiscard={() => {
          setConfirmExitOpen(false);
          onClose();
        }}
      />
    </>
  );
};
