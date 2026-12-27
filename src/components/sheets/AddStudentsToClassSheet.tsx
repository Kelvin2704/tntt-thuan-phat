import React, { useEffect, useState } from 'react';
import { Check, MagnifyingGlass } from '@phosphor-icons/react';
import { BottomSheet } from '../BottomSheet';
import { PERSON_TYPES } from '../../data/constants';
import type { ParishClass, Person } from '../../types/parish';
import { getFullName, getInitials, normalizeVi } from '../../utils/formatters';

interface AddStudentsToClassSheetProps {
  open: boolean;
  onClose: () => void;
  cls: ParishClass | null;
  classes: ParishClass[];
  people: Person[];
  onConfirmAdd: (classId: string, studentIds: string[]) => void;
  onCreateNewStudent: (classId: string) => void;
}

export const AddStudentsToClassSheet: React.FC<AddStudentsToClassSheetProps> = ({
  open,
  onClose,
  cls,
  classes,
  people,
  onConfirmAdd,
  onCreateNewStudent,
}) => {
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  useEffect(() => {
    if (open) {
      setSearch('');
      setSelectedIds([]);
    }
  }, [open, cls?.id]);

  if (!cls) return null;

  const q = normalizeVi(search);
  const candidates = people
    .filter((p) => !PERSON_TYPES[p.personType].isStaff && p.classId !== cls.id)
    .filter((p) => {
      if (!q) return true;
      const cName = classes.find((c) => c.id === p.classId)?.name;
      return normalizeVi([p.saintName, p.lastMiddleName, p.firstName, cName].filter(Boolean).join(' ')).includes(q);
    })
    .sort((a, b) => {
      const sa = selectedIds.includes(a.id) ? 1 : 0;
      const sb = selectedIds.includes(b.id) ? 1 : 0;
      if (sb !== sa) return sb - sa;
      return a.firstName.localeCompare(b.firstName, 'vi');
    });

  const shown = candidates.slice(0, 50);
  const rest = candidates.length - shown.length;

  const toggle = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={`Thêm vào ${cls.name}`}
      subtitle="Chọn nhiều em có sẵn hoặc tạo hồ sơ mới"
      footer={
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="btn-ghost w-full py-3 text-[15px] font-semibold cursor-pointer"
          >
            Hủy
          </button>
          <button
            type="button"
            disabled={selectedIds.length === 0}
            onClick={() => onConfirmAdd(cls.id, selectedIds)}
            className={`btn-primary w-full py-3 text-[15px] font-semibold cursor-pointer ${
              selectedIds.length === 0 ? 'opacity-45' : ''
            }`}
          >
            Thêm vào lớp{selectedIds.length ? ` (${selectedIds.length})` : ''}
          </button>
        </div>
      }
    >
      <div className="space-y-3 text-sm pb-2">
        <div className="grid grid-cols-2 p-1 rounded-full p-subtle">
          <button type="button" className="py-2.5 rounded-full text-[15px] font-semibold p-surface p-shadow cursor-pointer">
            Chọn từ danh sách
          </button>
          <button
            type="button"
            onClick={() => onCreateNewStudent(cls.id)}
            className="py-2.5 rounded-full text-[15px] font-semibold p-muted cursor-pointer"
          >
            Tạo thiếu nhi mới
          </button>
        </div>

        <div className="relative">
          <MagnifyingGlass
            size={17}
            className="p-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm thiếu nhi đã tạo..."
            className="p-input pl-10 rounded-full"
          />
        </div>

        <div className="p-divider">
          {shown.length === 0 ? (
            <div className="py-8 text-center p-muted text-[15px]">Không còn thiếu nhi nào khác ngoài lớp này.</div>
          ) : (
            shown.map((p) => {
              const checked = selectedIds.includes(p.id);
              const curCls = classes.find((c) => c.id === p.classId);
              return (
                <div
                  key={p.id}
                  onClick={() => toggle(p.id)}
                  className={`div-${p.division} list-row py-3 flex items-center justify-between gap-3 cursor-pointer select-none`}
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <span
                      className="w-5 h-5 rounded-md flex items-center justify-center shrink-0 transition"
                      style={{
                        background: checked ? 'var(--p-brand)' : 'var(--p-subtle)',
                        color: checked ? 'var(--p-on-brand)' : 'transparent',
                      }}
                    >
                      <Check size={13} weight="bold" />
                    </span>
                    <div className="w-8 h-8 rounded-full d-avatar flex items-center justify-center font-bold text-[11px] shrink-0">
                      {getInitials(p)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[12px] p-muted leading-tight clamp-1">{p.saintName || ''}</div>
                      <div className="text-[15px] font-semibold leading-snug clamp-1">{getFullName(p)}</div>
                      <div className="text-xs p-muted clamp-1">{curCls ? `Đang ở ${curCls.name}` : 'Chưa xếp lớp'}</div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
          {rest > 0 && (
            <div className="py-3 text-center text-xs p-muted">
              Còn {rest} thiếu nhi khác · Gõ tên hoặc tên lớp để tìm nhanh
            </div>
          )}
        </div>
      </div>
    </BottomSheet>
  );
};
