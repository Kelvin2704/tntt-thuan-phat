import React, { useEffect, useMemo, useState } from 'react';
import { Check, MagnifyingGlass } from '@phosphor-icons/react';
import { BottomSheet } from '../BottomSheet';
import { ConfirmSheet } from '../ConfirmSheet';
import { SearchableSelect } from '../SearchableSelect';
import { DIVISIONS, PERSON_TYPES } from '../../data/constants';
import type { ParishClass, Person, YearEndOutcome } from '../../types/parish';
import {
  getDisplayWithSaint,
  getFullName,
  getInitials,
  normalizeVi,
  suggestNextClassId,
} from '../../utils/formatters';

interface YearEndSheetProps {
  open: boolean;
  onClose: () => void;
  classId: string | null;
  singlePersonId: string | null;
  classes: ParishClass[];
  people: Person[];
  onSubmit: (payload: {
    selectedIds: string[];
    outcome: YearEndOutcome;
    nextClassId: string;
    reason: string;
    applyMoveNow: boolean;
  }) => void;
}

export const YearEndSheet: React.FC<YearEndSheetProps> = ({
  open,
  onClose,
  classId,
  singlePersonId,
  classes,
  people,
  onSubmit,
}) => {
  const singleP = singlePersonId ? people.find((p) => p.id === singlePersonId) ?? null : null;
  const [pickedClassId, setPickedClassId] = useState<string>('');
  const effectiveClassId = classId || singleP?.classId || pickedClassId || null;
  const cls = classes.find((c) => c.id === effectiveClassId) ?? null;

  const classStudents = useMemo(
    () =>
      cls
        ? people
            .filter((p) => !PERSON_TYPES[p.personType].isStaff && p.classId === cls.id)
            .sort((a, b) => a.firstName.localeCompare(b.firstName, 'vi'))
        : [],
    [cls, people],
  );

  const [outcome, setOutcome] = useState<YearEndOutcome>('PROMOTED');
  const [nextClassId, setNextClassId] = useState('');
  const [reason, setReason] = useState('');
  const [applyMoveNow, setApplyMoveNow] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [studentSearch, setStudentSearch] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    setConfirmOpen(false);
    setStudentSearch('');
    const fallbackCls =
      classId ||
      singleP?.classId ||
      classes.find((c) => people.some((p) => !PERSON_TYPES[p.personType].isStaff && p.classId === c.id))?.id ||
      classes[0]?.id ||
      '';
    setPickedClassId(fallbackCls);
    const initOutcome: YearEndOutcome = singleP?.yearEndDecision?.outcome || 'PROMOTED';
    setOutcome(initOutcome);
    setNextClassId(
      singleP?.yearEndDecision?.nextClassId || suggestNextClassId(classes, fallbackCls || null, initOutcome),
    );
    setReason(singleP?.yearEndDecision?.reason || '');
    setApplyMoveNow(false);
    const initStudents = fallbackCls
      ? people.filter((p) => !PERSON_TYPES[p.personType].isStaff && p.classId === fallbackCls)
      : [];
    setSelectedIds(singleP ? [singleP.id] : initStudents.map((s) => s.id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, classId, singlePersonId]);

  const handleChangeSourceClass = (newCid: string) => {
    setPickedClassId(newCid);
    setNextClassId(suggestNextClassId(classes, newCid || null, outcome));
    const nextStudents = people.filter(
      (p) => !PERSON_TYPES[p.personType].isStaff && p.classId === newCid,
    );
    setSelectedIds(nextStudents.map((s) => s.id));
  };

  const nextClassOptions = useMemo(
    () => [
      ...classes.map((c) => ({
        value: c.id,
        label: c.name,
        subtitle: DIVISIONS[c.division].shortName,
        avatarText: c.short,
        divClass: `div-${c.division}`,
      })),
      {
        value: 'GRADUATED',
        label: 'Hoàn tất Hiệp Sĩ / Lên Dự Trưởng',
        subtitle: 'Tốt nghiệp chương trình giáo lý thiếu nhi',
        avatarText: 'DT',
      },
    ],
    [classes],
  );

  const visibleStudents = useMemo(() => {
    const q = normalizeVi(studentSearch);
    if (!q) return classStudents;
    return classStudents.filter((s) =>
      normalizeVi(`${s.saintName} ${s.lastMiddleName} ${s.firstName} ${s.userId}`).includes(q),
    );
  }, [classStudents, studentSearch]);

  const handleOutcomeSwitch = (nextOutcome: YearEndOutcome) => {
    setOutcome(nextOutcome);
    setNextClassId(suggestNextClassId(classes, effectiveClassId, nextOutcome));
  };

  const quickReasons =
    outcome === 'PROMOTED'
      ? ['Hoàn thành chương trình & chuyên cần tốt', 'Đạt bài kiểm tra cuối năm', 'Đặc cách lên lớp theo độ tuổi']
      : ['Vắng nhiều buổi học / Thánh lễ', 'Chưa đạt bài kiểm tra giáo lý', 'Gia đình xin học lại để vững kiến thức'];

  const toggleStudent = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const commitSubmit = () => {
    setConfirmOpen(false);
    onSubmit({ selectedIds, outcome, nextClassId, reason: reason.trim(), applyMoveNow });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim() || selectedIds.length === 0) return;
    if (applyMoveNow || selectedIds.length > 1) {
      setConfirmOpen(true);
      return;
    }
    commitSubmit();
  };

  return (
    <>
      <BottomSheet
        open={open}
        onClose={onClose}
        title={singleP ? 'Xét lên lớp / Ở lại' : `Xét cuối năm · ${cls?.name || ''}`}
        subtitle={
          singleP
            ? `${getDisplayWithSaint(singleP)} (${singleP.userId})`
            : 'Áp dụng chung cho nhiều em hoặc từng em'
        }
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
              type="submit"
              form="year-end-react-form"
              disabled={selectedIds.length === 0}
              className={`btn-primary w-full py-3 text-[15px] font-semibold cursor-pointer ${
                selectedIds.length === 0 ? 'opacity-45' : ''
              }`}
            >
              Lưu ({selectedIds.length} em)
            </button>
          </div>
        }
      >
        <form id="year-end-react-form" onSubmit={handleSubmit} className="space-y-4 text-sm pb-3">
          {!classId && !singleP && (
            <div>
              <label className="block font-semibold p-muted mb-1.5">Chọn lớp cần xét cuối năm</label>
              <SearchableSelect
                mode="single"
                value={pickedClassId}
                onChange={handleChangeSourceClass}
                options={classes.map((c) => ({
                  value: c.id,
                  label: c.name,
                  subtitle: DIVISIONS[c.division].shortName,
                  avatarText: c.short,
                  divClass: `div-${c.division}`,
                }))}
                placeholder="Tìm và chọn lớp..."
              />
            </div>
          )}

          <div className="space-y-2">
            <div className="font-semibold p-muted">1. Trạng thái cuối năm (2026–2027)</div>
            <div className="grid grid-cols-2 p-1 rounded-full p-subtle">
              <button
                type="button"
                onClick={() => handleOutcomeSwitch('PROMOTED')}
                className={`py-2.5 rounded-full text-[15px] font-semibold transition cursor-pointer ${
                  outcome === 'PROMOTED' ? 'p-surface p-shadow' : 'p-muted'
                }`}
                style={outcome === 'PROMOTED' ? { color: 'var(--p-success)' } : undefined}
              >
                Lên lớp
              </button>
              <button
                type="button"
                onClick={() => handleOutcomeSwitch('RETAINED')}
                className={`py-2.5 rounded-full text-[15px] font-semibold transition cursor-pointer ${
                  outcome === 'RETAINED' ? 'p-surface p-shadow' : 'p-muted'
                }`}
                style={outcome === 'RETAINED' ? { color: 'var(--p-warning)' } : undefined}
              >
                Ở lại
              </button>
            </div>
          </div>

          <div>
            <label className="block font-semibold p-muted mb-1.5">2. Ghi nhận lớp cho năm học mới (2027–2028)</label>
            <SearchableSelect
              mode="single"
              value={nextClassId}
              onChange={setNextClassId}
              options={nextClassOptions}
              placeholder="Gõ tìm lớp năm học mới..."
            />
          </div>

          <div className="space-y-2">
            <label className="block font-semibold p-muted">3. Lý do xét trạng thái *</label>
            <div className="flex flex-wrap gap-1.5">
              {quickReasons.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setReason(r)}
                  className="btn-ghost px-3 py-1.5 text-[13px] font-medium cursor-pointer"
                  style={{ background: 'var(--p-subtle)' }}
                >
                  {r}
                </button>
              ))}
            </div>
            <textarea
              required
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Nhập lý do lên lớp hoặc ở lại..."
              className="p-input"
            />
          </div>

          <label
            className="flex items-start gap-2.5 p-3.5 rounded-2xl text-[14.5px] cursor-pointer select-none"
            style={{ background: 'var(--p-subtle)' }}
          >
            <input
              type="checkbox"
              checked={applyMoveNow}
              onChange={(e) => setApplyMoveNow(e.target.checked)}
              className="mt-1 w-4 h-4 shrink-0"
            />
            <span className="leading-relaxed">
              <strong>Chuyển ngay sang lớp năm mới</strong> và tự động lưu lớp hiện tại + lý do vào <em>Lịch sử lớp học</em> của từng em.
            </span>
          </label>

          {!singleP && (
            <div className="rounded-[18px] p-3.5 space-y-2.5" style={{ border: '1px solid var(--p-border)' }}>
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold p-muted">
                  4. Áp dụng cho thiếu nhi ({selectedIds.length}/{classStudents.length})
                </span>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => setSelectedIds(classStudents.map((s) => s.id))}
                    className="btn-ghost px-2 py-1 text-xs font-semibold whitespace-nowrap cursor-pointer"
                  >
                    Chọn hết
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedIds([])}
                    className="btn-ghost px-2 py-1 text-xs font-semibold p-muted whitespace-nowrap cursor-pointer"
                  >
                    Bỏ chọn
                  </button>
                </div>
              </div>

              <div className="relative">
                <MagnifyingGlass
                  size={16}
                  className="p-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                />
                <input
                  type="text"
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                  placeholder="Tìm tên thiếu nhi trong lớp..."
                  className="p-input pl-10 rounded-full"
                />
              </div>

              <div className="p-divider max-h-52 overflow-y-auto">
                {visibleStudents.length === 0 ? (
                  <div className="py-5 text-center text-xs p-muted">Không tìm thấy thiếu nhi phù hợp.</div>
                ) : (
                  visibleStudents.map((p) => {
                    const checked = selectedIds.includes(p.id);
                    const dec = p.yearEndDecision;
                    return (
                      <div
                        key={p.id}
                        onClick={() => toggleStudent(p.id)}
                        className={`div-${p.division} list-row py-2.5 flex items-center justify-between gap-2 cursor-pointer select-none`}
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
                            <div className="text-xs p-muted leading-tight clamp-1">{p.saintName || ''}</div>
                            <div className="text-[15px] font-semibold clamp-1">{getFullName(p)}</div>
                          </div>
                        </div>
                        {dec && (
                          <span
                            className={`st-pill ${dec.outcome === 'PROMOTED' ? 'st-success' : 'st-warning'} shrink-0`}
                          >
                            {dec.outcome === 'PROMOTED' ? 'Lên lớp' : 'Ở lại'}
                          </span>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </form>
      </BottomSheet>

      <ConfirmSheet
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        variant="primary"
        title={`Xác nhận xét cuối năm (${selectedIds.length} em)?`}
        description={
          applyMoveNow
            ? `Hệ thống sẽ ghi nhận trạng thái "${outcome === 'PROMOTED' ? 'Lên lớp' : 'Ở lại'}" và chuyển ngay ${selectedIds.length} em sang lớp mới.`
            : `Hệ thống sẽ ghi nhận kết quả "${outcome === 'PROMOTED' ? 'Lên lớp' : 'Ở lại'}" cho ${selectedIds.length} thiếu nhi.`
        }
        confirmLabel="Xác nhận lưu"
        onConfirm={commitSubmit}
      />
    </>
  );
};
