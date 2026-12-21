import React from 'react';
import {
  CaretLeft,
  CaretRight,
  MagnifyingGlass,
  PencilSimple,
  UploadSimple,
} from '@phosphor-icons/react';
import { DIVISIONS, GRADES, PERSON_TYPES } from '../data/constants';
import type { ParishClass, Person } from '../types/parish';
import { analyzeProfile, getDisplayWithSaint, getFullName, normalizeVi } from '../utils/formatters';

interface ClassDetailPageProps {
  cls: ParishClass;
  people: Person[];
  search: string;
  onSearchChange: (val: string) => void;
  onBack: () => void;
  onEditClass: () => void;
  onOpenImport: () => void;
  onOpenProfile: (personId: string) => void;
}

export const ClassDetailPage: React.FC<ClassDetailPageProps> = ({
  cls,
  people,
  search,
  onSearchChange,
  onBack,
  onEditClass,
  onOpenImport,
  onOpenProfile,
}) => {
  const div = DIVISIONS[cls.division];
  const grade = GRADES.find((g) => g.id === cls.gradeId);
  const allClassStudents = people
    .filter((p) => !PERSON_TYPES[p.personType].isStaff && p.classId === cls.id)
    .sort((a, b) => a.firstName.localeCompare(b.firstName, 'vi') || a.lastMiddleName.localeCompare(b.lastMiddleName, 'vi'));

  const q = normalizeVi(search);
  const filtered = allClassStudents.filter((p) => {
    if (!q) return true;
    const hay = normalizeVi([p.saintName, p.lastMiddleName, p.firstName, p.userId].filter(Boolean).join(' '));
    return hay.includes(q);
  });

  const staff = people.filter(
    (p) => PERSON_TYPES[p.personType].isStaff && (p.assignedClasses || []).includes(cls.id),
  );
  const boys = allClassStudents.filter((s) => s.gender === 'Nam').length;
  const girls = allClassStudents.length - boys;
  const complete = allClassStudents.filter((s) => analyzeProfile(s).pct === 100).length;

  return (
    <div className={`div-${cls.division} page-enter flex-1 flex flex-col`}>
      {/* Sticky Top Bar (16px top padding) */}
      <div
        className="sticky top-0 z-20 px-4 pt-4 pb-3 flex items-center justify-between gap-2 backdrop-blur-md"
        style={{ background: 'color-mix(in srgb, var(--p-canvas) 88%, transparent)' }}
      >
        <button
          type="button"
          onClick={onBack}
          className="btn-ghost px-2.5 py-1.5 text-sm font-semibold inline-flex items-center gap-1 cursor-pointer"
        >
          <CaretLeft size={18} weight="bold" />
          <span>Quay lại</span>
        </button>

        <span className="d-pill px-3 py-1 rounded-full text-sm font-bold">{div.shortName}</span>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onOpenImport}
            className="btn-ghost px-2.5 py-1.5 text-sm font-semibold inline-flex items-center gap-1 cursor-pointer"
            title="Nhập danh sách từ file hoặc đường dẫn"
          >
            <UploadSimple size={16} />
            <span className="hidden sm:inline">Nhập lớp</span>
          </button>
          <button
            type="button"
            onClick={onEditClass}
            className="btn-ghost px-2.5 py-1.5 text-sm font-semibold inline-flex items-center gap-1 cursor-pointer"
          >
            <PencilSimple size={16} />
            <span>Sửa lớp</span>
          </button>
        </div>
      </div>

      {/* Class Header Summary Card */}
      <div className="px-4 pb-3.5 space-y-3">
        <section className="p-surface rounded-[22px] p-4 p-shadow space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full d-avatar flex items-center justify-center font-bold text-base shrink-0">
              {cls.short}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm p-muted">
                {div.shortName} {grade ? `· Khối ${grade.name}` : ''}
              </div>
              <h1 className="text-xl font-bold leading-snug">{cls.name}</h1>
              <div className="text-sm p-muted mt-0.5">
                Phòng học: <span className="font-medium" style={{ color: 'var(--p-fg)' }}>{cls.room || 'Chưa cập nhật'}</span>
              </div>
            </div>
          </div>

          <div
            className="grid grid-cols-3 text-center pt-2.5 text-sm"
            style={{ borderTop: '1px solid var(--p-divider)' }}
          >
            <div>
              <div className="text-lg font-bold tabular-nums">{allClassStudents.length}</div>
              <div className="p-muted">Tổng sĩ số</div>
            </div>
            <div style={{ borderLeft: '1px solid var(--p-divider)', borderRight: '1px solid var(--p-divider)' }}>
              <div className="text-lg font-bold tabular-nums">
                {boys} / {girls}
              </div>
              <div className="p-muted">Nam / Nữ</div>
            </div>
            <div>
              <div className="text-lg font-bold tabular-nums" style={{ color: 'var(--p-success)' }}>
                {complete}/{allClassStudents.length}
              </div>
              <div className="p-muted">Đủ hồ sơ</div>
            </div>
          </div>

          {/* Full Names of Assigned GLV / Staff */}
          <div className="pt-2.5 space-y-2" style={{ borderTop: '1px solid var(--p-divider)' }}>
            <div className="text-sm p-muted font-medium">Giáo lý viên phụ trách</div>
            {staff.length ? (
              <div className="flex flex-wrap gap-1.5">
                {staff.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => onOpenProfile(st.id)}
                    className="btn-ghost px-3 py-1.5 text-sm font-semibold cursor-pointer"
                    style={{ border: '1px solid var(--p-border)' }}
                  >
                    {getDisplayWithSaint(st)}
                  </button>
                ))}
              </div>
            ) : (
              <div className="text-sm p-muted">Chưa phân công — bấm Sửa lớp để gắn GLV.</div>
            )}
          </div>
        </section>

        {/* Quick Search Inside Class */}
        <div className="relative">
          <MagnifyingGlass
            size={18}
            className="p-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={`Tìm trong ${allClassStudents.length} em lớp ${cls.name}...`}
            className="w-full pl-10 pr-4 py-2.5 rounded-full p-surface p-shadow text-base outline-none"
            style={{ color: 'var(--p-fg)' }}
          />
        </div>
      </div>

      {/* Zero-Radius Flat Hairline Student List */}
      <div className="flex-1 p-surface pb-28" style={{ borderTop: '1px solid var(--p-divider)' }}>
        <div className="class-hdr px-4 py-2.5 flex items-center justify-between text-sm font-bold">
          <span>Danh sách thiếu nhi</span>
          <span className="tabular-nums">{filtered.length} em</span>
        </div>

        <div className="p-divider">
          {filtered.length === 0 ? (
            <div className="py-12 px-4 text-center text-[15px] p-muted">
              Chưa có thiếu nhi nào trong lớp này. Bấm nút <strong>+</strong> bên dưới để thêm em vào lớp.
            </div>
          ) : (
            filtered.map((p, idx) => {
              const analysis = analyzeProfile(p);
              const isComplete = analysis.pct === 100;
              const dec = p.yearEndDecision;
              return (
                <div
                  key={p.id}
                  onClick={() => onOpenProfile(p.id)}
                  className="list-row px-4 py-3.5 flex items-center justify-between gap-2.5 cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <span className="w-6 text-right font-mono text-sm p-muted tabular-nums shrink-0">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-[13px] p-muted leading-tight">{p.saintName || '—'}</div>
                      <div className="text-base font-semibold leading-snug mt-0.5 break-words">{getFullName(p)}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {dec && (
                      <span className={`st-pill ${dec.outcome === 'PROMOTED' ? 'st-info' : 'st-warning'}`}>
                        {dec.outcome === 'PROMOTED' ? 'Lên lớp' : 'Ở lại'}
                      </span>
                    )}
                    <span className={`st-pill ${isComplete ? 'st-success' : 'st-warning'}`}>
                      {isComplete ? 'Đủ' : 'Thiếu'}
                    </span>
                    <CaretRight size={17} className="p-muted" />
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
