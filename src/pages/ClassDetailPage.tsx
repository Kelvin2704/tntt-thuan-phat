import React, { useEffect, useState } from 'react';
import {
  CaretLeft,
  CaretRight,
  DotsThree,
  DownloadSimple,
  MagnifyingGlass,
  Plus,
} from '@phosphor-icons/react';
import { AssignedStaffSection } from '../components/AssignedStaffSection';
import { DIVISIONS, GRADES, PERSON_TYPES } from '../data/constants';
import type { ParishClass, Person } from '../types/parish';
import {
  analyzeProfile,
  getFullName,
  getInitials,
  normalizeVi,
} from '../utils/formatters';

interface ClassDetailPageProps {
  cls: ParishClass;
  people: Person[];
  search: string;
  onSearchChange: (val: string) => void;
  onBack: () => void;
  onAddStudent: () => void;
  onExportClass: () => void;
  onOpenMoreMenu: () => void;
  onOpenProfile: (personId: string) => void;
}

export const ClassDetailPage: React.FC<ClassDetailPageProps> = ({
  cls,
  people,
  search,
  onSearchChange,
  onBack,
  onAddStudent,
  onExportClass,
  onOpenMoreMenu,
  onOpenProfile,
}) => {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 72);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const div = DIVISIONS[cls.division];
  const grade = GRADES.find((g) => g.id === cls.gradeId);
  const allClassStudents = people
    .filter((p) => !PERSON_TYPES[p.personType].isStaff && p.classId === cls.id)
    .sort(
      (a, b) =>
        a.firstName.localeCompare(b.firstName, 'vi') ||
        a.lastMiddleName.localeCompare(b.lastMiddleName, 'vi'),
    );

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
      {/* Scroll-Morphing Subpage Header: Top = "Chi tiết lớp học" | Scrolled = Class Avatar + Name + Subtitle */}
      <header
        className="sticky top-0 z-20 px-4 py-2.5 flex items-center justify-between gap-2 backdrop-blur-md"
        style={{
          background: 'color-mix(in srgb, var(--p-canvas) 90%, transparent)',
          borderBottom: '1px solid var(--p-divider)',
        }}
      >
        <div className="flex items-center gap-1.5 min-w-0 flex-1">
          <button
            type="button"
            onClick={onBack}
            className="btn-ghost w-9 h-9 -ml-1.5 flex items-center justify-center cursor-pointer shrink-0"
            title="Quay lại"
            aria-label="Quay lại"
          >
            <CaretLeft size={21} weight="bold" />
          </button>

          <div className="relative h-9 flex-1 min-w-0 overflow-hidden">
            {/* Initial top-of-page title */}
            <div
              className={`absolute inset-0 flex items-center transition-all duration-300 ${
                scrolled ? '-translate-y-2 opacity-0 pointer-events-none' : 'translate-y-0 opacity-100'
              }`}
            >
              <span className="text-lg font-bold tracking-tight clamp-1">Chi tiết lớp học</span>
            </div>

            {/* Scrolled compact Class Avatar + Name + Subtitle */}
            <div
              className={`absolute inset-0 flex items-center gap-2 transition-all duration-300 ${
                scrolled ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0 pointer-events-none'
              }`}
            >
              <div className="w-8 h-8 rounded-full d-avatar flex items-center justify-center font-bold text-[11px] shrink-0">
                {cls.short}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[15px] font-bold leading-tight clamp-1">{cls.name}</div>
                <div className="text-[11px] p-muted leading-tight clamp-1">
                  {div.shortName} · {allClassStudents.length} em
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Highlighted Primary (+ Plus only!) · Secondary (Download) · More */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onAddStudent}
            className="header-btn-primary w-9 h-9 flex items-center justify-center cursor-pointer"
            title="Thêm thiếu nhi vào lớp"
            aria-label="Thêm thiếu nhi vào lớp"
          >
            <Plus size={20} weight="bold" />
          </button>
          <button
            type="button"
            onClick={onExportClass}
            className="btn-ghost w-9 h-9 flex items-center justify-center cursor-pointer"
            title="Tải thẻ QR / Danh sách lớp"
            aria-label="Tải xuống"
          >
            <DownloadSimple size={20} />
          </button>
          <button
            type="button"
            onClick={onOpenMoreMenu}
            className="btn-ghost w-9 h-9 flex items-center justify-center cursor-pointer"
            title="Tùy chọn lớp học"
            aria-label="Tùy chọn lớp học"
          >
            <DotsThree size={22} weight="bold" />
          </button>
        </div>
      </header>

      {/* Class Header Summary Card (Clear breathing room below header) */}
      <div className="px-4 pt-4 pb-3 space-y-3">
        <section className="p-surface rounded-[22px] p-4 p-shadow space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full d-avatar flex items-center justify-center font-bold text-sm shrink-0">
              {cls.short}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs p-muted clamp-1">
                {div.shortName} {grade ? `· Khối ${grade.name}` : ''}
              </div>
              <h1 className="text-lg font-bold leading-snug clamp-1">{cls.name}</h1>
              <div className="text-xs p-muted mt-0.5 clamp-1">
                Phòng học: <span className="font-medium" style={{ color: 'var(--p-fg)' }}>{cls.room || 'Chưa cập nhật'}</span>
              </div>
            </div>
          </div>

          <div
            className="grid grid-cols-3 text-center pt-2.5 text-xs"
            style={{ borderTop: '1px solid var(--p-divider)' }}
          >
            <div>
              <div className="text-base font-bold tabular-nums">{allClassStudents.length}</div>
              <div className="p-muted clamp-1">Tổng sĩ số</div>
            </div>
            <div style={{ borderLeft: '1px solid var(--p-divider)', borderRight: '1px solid var(--p-divider)' }}>
              <div className="text-base font-bold tabular-nums">
                {boys} / {girls}
              </div>
              <div className="p-muted clamp-1">Nam / Nữ</div>
            </div>
            <div>
              <div className="text-base font-bold tabular-nums" style={{ color: 'var(--p-success)' }}>
                {complete}/{allClassStudents.length}
              </div>
              <div className="p-muted clamp-1">Đủ hồ sơ</div>
            </div>
          </div>

          {/* Shared Consistent Assigned GLV / Staff Section */}
          <AssignedStaffSection
            staff={staff}
            onOpenProfile={onOpenProfile}
            emptyText="Chưa phân công — chọn ••• để sửa lớp."
          />
        </section>

        {/* Quick Search Inside Class */}
        <div className="relative">
          <MagnifyingGlass
            size={17}
            className="p-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={`Tìm trong ${allClassStudents.length} em...`}
            className="w-full pl-10 pr-4 py-2.5 rounded-full p-surface p-shadow text-base outline-none"
            style={{ color: 'var(--p-fg)' }}
          />
        </div>
      </div>

      {/* Zero-Radius Flat Hairline Student List WITH INITIALS AVATAR */}
      <div className="flex-1 p-surface pb-12" style={{ borderTop: '1px solid var(--p-divider)' }}>
        <div className="class-hdr px-4 py-2 flex items-center justify-between text-xs font-bold">
          <span>Danh sách thiếu nhi</span>
          <span className="tabular-nums">{filtered.length} em</span>
        </div>

        <div className="p-divider">
          {filtered.length === 0 ? (
            <div className="py-12 px-4 text-center text-sm p-muted">
              Chưa có thiếu nhi nào trong lớp này. Bấm nút <strong>+</strong> trên đầu trang để thêm.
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
                  className="list-row px-4 py-3 flex items-center justify-between gap-2.5 cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <span className="w-5 text-right font-mono text-xs p-muted tabular-nums shrink-0">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <div className="w-9 h-9 rounded-full d-avatar flex items-center justify-center font-bold text-xs shrink-0">
                      {getInitials(p)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs p-muted leading-tight clamp-1">{p.saintName || '—'}</div>
                      <div className="text-[15px] font-semibold leading-snug mt-0.5 clamp-2">
                        {getFullName(p)}
                      </div>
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
                    <CaretRight size={16} className="p-muted" />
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
