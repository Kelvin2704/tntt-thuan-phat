import React, { useEffect, useRef } from 'react';
import {
  CaretRight,
  MagnifyingGlass,
  Sparkle,
  UploadSimple,
} from '@phosphor-icons/react';
import { DIVISIONS, GRADES, PERSON_TYPES, STUDENT_DIV_TABS } from '../data/constants';
import type { DivisionCode, ParishClass, Person } from '../types/parish';
import { getDisplayWithSaint, getInitials, normalizeVi } from '../utils/formatters';

interface ClassesPageProps {
  classes: ParishClass[];
  people: Person[];
  currentUserStaffId?: string;
  academicYear?: string;
  visibleDivisions?: DivisionCode[];
  canLoadDemo?: boolean;
  canBulkImport?: boolean;
  selectedDiv: DivisionCode;
  search: string;
  onSelectDiv: (div: DivisionCode) => void;
  onSearchChange: (val: string) => void;
  onOpenClassDetail: (classId: string) => void;
  onOpenImport: () => void;
  onLoadDemo: () => void;
}

export const ClassesPage: React.FC<ClassesPageProps> = ({
  classes,
  people,
  currentUserStaffId,
  academicYear = '2025-2026',
  visibleDivisions,
  canLoadDemo = true,
  canBulkImport = true,
  selectedDiv,
  search,
  onSelectDiv,
  onSearchChange,
  onOpenClassDetail,
  onOpenImport,
  onLoadDemo,
}) => {
  const stripRef = useRef<HTMLDivElement | null>(null);
  const isEmpty = classes.length === 0 && people.length === 0;
  const students = people.filter((p) => !PERSON_TYPES[p.personType].isStaff);
  const tabsToShow: DivisionCode[] =
    visibleDivisions && visibleDivisions.length > 0
      ? (['ALL', ...visibleDivisions] as DivisionCode[])
      : STUDENT_DIV_TABS;
  const effectiveDiv: DivisionCode = tabsToShow.includes(selectedDiv) ? selectedDiv : 'ALL';
  const activeDiv = DIVISIONS[effectiveDiv];

  useEffect(() => {
    const strip = stripRef.current;
    if (!strip) return;
    const target = strip.querySelector<HTMLElement>(`[data-div="${effectiveDiv}"]`);
    if (!target) return;
    const left = Math.max(0, target.offsetLeft - strip.clientWidth / 2 + target.offsetWidth / 2);
    strip.scrollTo({ left, behavior: 'auto' });
  }, [effectiveDiv]);

  const q = normalizeVi(search);
  const filteredClasses = classes.filter((c) => {
    if (effectiveDiv !== 'ALL' && c.division !== effectiveDiv) return false;
    if (!q) return true;
    const staff = people.filter(
      (p) => PERSON_TYPES[p.personType].isStaff && (p.assignedClasses || []).includes(c.id),
    );
    const hay = normalizeVi([c.name, DIVISIONS[c.division].shortName, ...staff.map(getDisplayWithSaint)].join(' '));
    return hay.includes(q);
  });

  const groupedByGrade = GRADES.map((grade) => ({
    grade,
    items: filteredClasses.filter((c) => c.gradeId === grade.id),
  })).filter((g) => g.items.length > 0);

  return (
    <div className="page-enter flex-1 flex flex-col">
      {/* Compact Search Bar with clean spacing below sticky header */}
      <div className="px-4 pt-4 pb-3">
        <div className="relative">
          <MagnifyingGlass
            size={17}
            className="p-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Tìm tên lớp, ngành hoặc GLV..."
            className="w-full pl-10 pr-4 py-2.5 rounded-full p-surface p-shadow text-base outline-none"
            style={{ color: 'var(--p-fg)' }}
          />
        </div>
      </div>

      {/* Edge-to-Edge Division Folder Tabs */}
      <div className={`div-${effectiveDiv} flex-1 flex flex-col`}>
        <div ref={stripRef} className="flex items-end overflow-x-auto no-scrollbar pr-4">
          {tabsToShow.map((code, idx) => {
            const d = DIVISIONS[code];
            const active = effectiveDiv === code;
            const cnt = code === 'ALL' ? classes.length : classes.filter((c) => c.division === code).length;
            return (
              <button
                key={code}
                type="button"
                data-div={code}
                onClick={() => onSelectDiv(code)}
                className={`div-${code} folder-tab ${active ? 'is-active' : ''}`}
              >
                {active && idx > 0 && (
                  <svg className="tab-fillet tab-fillet-left" viewBox="0 0 14 14">
                    <path d="M14 0 A14 14 0 0 1 0 14 L14 14 Z" style={{ fill: 'var(--d-pri)' }} />
                  </svg>
                )}
                <span>{d.shortName}</span>
                <span className="tab-badge">{cnt}</span>
                {active && (
                  <svg className="tab-fillet tab-fillet-right" viewBox="0 0 14 14">
                    <path d="M0 0 A14 14 0 0 0 14 14 L0 14 Z" style={{ fill: 'var(--d-pri)' }} />
                  </svg>
                )}
              </button>
            );
          })}
        </div>

        {/* Colored Folder Lip (0px radius) */}
        <div
          className="px-4 py-2 flex items-center justify-between gap-2 text-xs font-semibold"
          style={{ backgroundColor: 'var(--d-pri)', color: 'var(--d-on-pri)' }}
        >
          <span className="clamp-1">{activeDiv.desc}</span>
          <span className="shrink-0 tabular-nums">
            Niên khóa {academicYear.replace('-', '–')} · {filteredClasses.length} lớp
          </span>
        </div>

        {/* Zero-Radius Edge-to-Edge Class List */}
        <div className="flex-1 p-surface pb-6">
          {filteredClasses.length === 0 ? (
            isEmpty ? (
              <div className="py-12 px-4 text-center space-y-3">
                <div className="text-base font-semibold">Chưa có lớp học nào</div>
                <p className="text-sm p-muted clamp-2">
                  {canLoadDemo || canBulkImport
                    ? 'Tải file PDF/CSV, dán đường dẫn hoặc nạp dữ liệu mẫu để bắt đầu ngay.'
                    : 'Chưa có lớp nào trong phạm vi phân công của bạn.'}
                </p>
                {(canLoadDemo || canBulkImport) && (
                  <div className="flex flex-col sm:flex-row items-center justify-center gap-2 pt-1 max-w-xs mx-auto">
                    {canLoadDemo && (
                      <button
                        type="button"
                        onClick={onLoadDemo}
                        className="btn-primary w-full py-2.5 px-4 text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Sparkle size={16} weight="bold" /> Nạp dữ liệu mẫu
                      </button>
                    )}
                    {canBulkImport && (
                      <button
                        type="button"
                        onClick={onOpenImport}
                        className="btn-secondary w-full py-2.5 px-4 text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <UploadSimple size={16} /> Nhập file / Link
                      </button>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="py-12 px-4 text-center text-sm p-muted">Không tìm thấy lớp học phù hợp.</div>
            )
          ) : (
            groupedByGrade.map(({ grade, items }) => (
              <div key={grade.id} className={`div-${grade.division}`}>
                <div className="class-hdr px-4 py-2 flex items-center justify-between text-xs font-bold">
                  <span className="clamp-1">Khối {grade.name}</span>
                  <span className="tabular-nums opacity-80 shrink-0">{items.length} lớp</span>
                </div>
                <div className="p-divider">
                  {items.map((cls) => {
                    const count = students.filter((s) => s.classId === cls.id).length;
                    const staff = people
                      .filter(
                        (p) => PERSON_TYPES[p.personType].isStaff && (p.assignedClasses || []).includes(cls.id),
                      )
                      .sort((a, b) =>
                        currentUserStaffId
                          ? a.id === currentUserStaffId
                            ? -1
                            : b.id === currentUserStaffId
                              ? 1
                              : 0
                          : 0,
                      );
                    const staffNames = staff
                      .map((st) =>
                        currentUserStaffId && st.id === currentUserStaffId
                          ? `${getDisplayWithSaint(st)} (Bạn)`
                          : getDisplayWithSaint(st),
                      )
                      .join(', ');
                    return (
                      <div
                        key={cls.id}
                        onClick={() => onOpenClassDetail(cls.id)}
                        className="list-row px-4 py-3 flex items-center justify-between gap-3 cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <div className="w-9 h-9 rounded-full d-avatar flex items-center justify-center font-bold text-xs shrink-0">
                            {cls.short}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-[15px] font-semibold leading-snug clamp-1">{cls.name}</div>
                            {staff.length > 0 ? (
                              <div className="flex items-center gap-1.5 mt-1 min-w-0">
                                <div className="flex -space-x-1.5 shrink-0">
                                  {staff.slice(0, 3).map((st) => (
                                    <span
                                      key={st.id}
                                      className={`div-${st.division} w-5 h-5 rounded-full d-avatar flex items-center justify-center text-[9px] font-bold ring-1 ring-white dark:ring-black`}
                                    >
                                      {getInitials(st)}
                                    </span>
                                  ))}
                                </div>
                                <span className="text-xs p-muted clamp-1">{staffNames}</span>
                              </div>
                            ) : (
                              <div className="text-xs p-muted clamp-1 mt-0.5">Chưa phân công GLV</div>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="d-pill px-2.5 py-0.5 rounded-full text-xs font-bold tabular-nums">
                            {count} em
                          </span>
                          <CaretRight size={16} className="p-muted" />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
