import React, { useEffect, useRef } from 'react';
import {
  CaretRight,
  MagnifyingGlass,
  Plus,
  Sparkle,
  UploadSimple,
} from '@phosphor-icons/react';
import { DIVISIONS, GRADES, PERSON_TYPES, STUDENT_DIV_TABS } from '../data/constants';
import type { DivisionCode, ParishClass, Person } from '../types/parish';
import { getDisplayWithSaint, normalizeVi } from '../utils/formatters';

interface ClassesPageProps {
  classes: ParishClass[];
  people: Person[];
  selectedDiv: DivisionCode;
  search: string;
  onSelectDiv: (div: DivisionCode) => void;
  onSearchChange: (val: string) => void;
  onOpenClassDetail: (classId: string) => void;
  onOpenImport: () => void;
  onOpenCreateClass: () => void;
  onLoadDemo: () => void;
}

export const ClassesPage: React.FC<ClassesPageProps> = ({
  classes,
  people,
  selectedDiv,
  search,
  onSelectDiv,
  onSearchChange,
  onOpenClassDetail,
  onOpenImport,
  onOpenCreateClass,
  onLoadDemo,
}) => {
  const stripRef = useRef<HTMLDivElement | null>(null);
  const isEmpty = classes.length === 0 && people.length === 0;
  const students = people.filter((p) => !PERSON_TYPES[p.personType].isStaff);
  const activeDiv = DIVISIONS[selectedDiv];

  useEffect(() => {
    const strip = stripRef.current;
    if (!strip) return;
    const target = strip.querySelector<HTMLElement>(`[data-div="${selectedDiv}"]`);
    if (!target) return;
    const left = Math.max(0, target.offsetLeft - strip.clientWidth / 2 + target.offsetWidth / 2);
    strip.scrollTo({ left, behavior: 'auto' });
  }, [selectedDiv]);

  const q = normalizeVi(search);
  const filteredClasses = classes.filter((c) => {
    if (selectedDiv !== 'ALL' && c.division !== selectedDiv) return false;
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
      <div className="px-4 pb-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Danh sách Lớp học</h1>
            <p className="text-sm p-muted">Phân theo Ngành &amp; Khối · Chạm lớp để xem chi tiết</p>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={onOpenImport}
              className="btn-ghost px-3 py-1.5 text-sm font-semibold inline-flex items-center gap-1 cursor-pointer"
              style={{ color: 'var(--p-brand-text)' }}
            >
              <UploadSimple size={16} />
              <span>Nhập lớp</span>
            </button>
            <button
              type="button"
              onClick={onOpenCreateClass}
              className="btn-ghost px-2.5 py-1.5 text-sm font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus size={16} />
              <span>Tạo</span>
            </button>
          </div>
        </div>

        <div className="relative">
          <MagnifyingGlass
            size={18}
            className="p-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Tìm tên lớp, ngành hoặc giáo lý viên..."
            className="w-full pl-10 pr-4 py-2.5 rounded-full p-surface p-shadow text-base outline-none"
            style={{ color: 'var(--p-fg)' }}
          />
        </div>
      </div>

      {/* Edge-to-Edge Division Folder Tabs */}
      <div className={`div-${selectedDiv} flex-1 flex flex-col`}>
        <div ref={stripRef} className="flex items-end overflow-x-auto no-scrollbar pr-4">
          {STUDENT_DIV_TABS.map((code, idx) => {
            const d = DIVISIONS[code];
            const active = selectedDiv === code;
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
          className="px-4 py-2.5 flex items-center justify-between gap-2 text-sm font-semibold"
          style={{ backgroundColor: 'var(--d-pri)', color: 'var(--d-on-pri)' }}
        >
          <span className="truncate">{activeDiv.desc}</span>
          <span className="shrink-0 tabular-nums">{filteredClasses.length} lớp</span>
        </div>

        {/* Zero-Radius Edge-to-Edge Class List */}
        <div className="flex-1 p-surface pb-28">
          {filteredClasses.length === 0 ? (
            isEmpty ? (
              <div className="py-12 px-4 text-center space-y-3">
                <div className="text-base font-semibold">Chưa có lớp học nào</div>
                <p className="text-sm p-muted">
                  Tải lên file PDF/CSV hoặc dán đường dẫn để tự động tạo lớp, hoặc nạp dữ liệu mẫu 23 lớp để demo ngay.
                </p>
                <div className="flex flex-col sm:flex-row items-center justify-center gap-2 pt-1 max-w-xs mx-auto">
                  <button
                    type="button"
                    onClick={onLoadDemo}
                    className="btn-primary w-full py-3 px-4 text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Sparkle size={16} weight="bold" /> Nạp dữ liệu mẫu
                  </button>
                  <button
                    type="button"
                    onClick={onOpenImport}
                    className="btn-secondary w-full py-3 px-4 text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <UploadSimple size={16} /> Nhập file / Link
                  </button>
                </div>
              </div>
            ) : (
              <div className="py-12 px-4 text-center text-[15px] p-muted">Không tìm thấy lớp học phù hợp.</div>
            )
          ) : (
            groupedByGrade.map(({ grade, items }) => (
              <div key={grade.id} className={`div-${grade.division}`}>
                <div className="class-hdr px-4 py-2.5 flex items-center justify-between text-sm font-bold">
                  <span>Khối {grade.name}</span>
                  <span className="tabular-nums opacity-80">{items.length} lớp</span>
                </div>
                <div className="p-divider">
                  {items.map((cls) => {
                    const count = students.filter((s) => s.classId === cls.id).length;
                    const staff = people.filter(
                      (p) => PERSON_TYPES[p.personType].isStaff && (p.assignedClasses || []).includes(cls.id),
                    );
                    const staffNames = staff.map(getDisplayWithSaint).join(', ');
                    return (
                      <div
                        key={cls.id}
                        onClick={() => onOpenClassDetail(cls.id)}
                        className="list-row px-4 py-3.5 flex items-center justify-between gap-3 cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <div className="w-10 h-10 rounded-full d-avatar flex items-center justify-center font-bold text-sm shrink-0">
                            {cls.short}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-base font-semibold leading-snug">{cls.name}</div>
                            <div className="text-sm p-muted truncate mt-0.5">
                              {staffNames || 'Chưa phân công GLV'}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="d-pill px-3 py-1 rounded-full text-sm font-bold tabular-nums">
                            {count} em
                          </span>
                          <CaretRight size={17} className="p-muted" />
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
