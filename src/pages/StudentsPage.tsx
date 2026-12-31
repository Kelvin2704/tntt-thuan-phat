import React, { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import {
  CaretRight,
  DotsThree,
  MagnifyingGlass,
  Plus,
  SlidersHorizontal,
  Sparkle,
  UploadSimple,
  X,
} from '@phosphor-icons/react';
import { BackButton } from '../components/BackButton';
import { SearchableSelect } from '../components/SearchableSelect';
import { DIVISIONS, GRADES, PERSON_TYPES, STUDENT_DIV_TABS } from '../data/constants';
import type { DivisionCode, ParishClass, Person, StudentSort } from '../types/parish';
import { analyzeProfile, getFullName, getInitials, normalizeVi } from '../utils/formatters';

interface StudentsPageProps {
  classes: ParishClass[];
  people: Person[];
  visibleDivisions?: DivisionCode[];
  canCreateStudent?: boolean;
  canLoadDemo?: boolean;
  canBulkImport?: boolean;
  selectedDiv: DivisionCode;
  selectedGrade: string;
  selectedClass: string;
  search: string;
  sort: StudentSort;
  onBack: () => void;
  onLongPressBack?: () => void;
  onSelectDiv: (div: DivisionCode) => void;
  onSelectGrade: (gradeId: string) => void;
  onSelectClass: (classId: string) => void;
  onSearchChange: (val: string) => void;
  onOpenFilterSheet: () => void;
  onOpenCreateStudent: () => void;
  onOpenMoreMenu: () => void;
  onOpenClassDetail: (classId: string) => void;
  onOpenProfile: (personId: string) => void;
  onLoadDemo: () => void;
  onOpenImport: () => void;
}

export const StudentsPage: React.FC<StudentsPageProps> = ({
  classes,
  people,
  visibleDivisions,
  canCreateStudent = true,
  canLoadDemo = true,
  canBulkImport = true,
  selectedDiv,
  selectedGrade,
  selectedClass,
  search,
  sort,
  onBack,
  onLongPressBack,
  onSelectDiv,
  onSelectGrade,
  onSelectClass,
  onSearchChange,
  onOpenFilterSheet,
  onOpenCreateStudent,
  onOpenMoreMenu,
  onOpenClassDetail,
  onOpenProfile,
  onLoadDemo,
  onOpenImport,
}) => {
  const divStripRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const isEmpty = classes.length === 0 && people.length === 0;
  const divisionTabs = visibleDivisions
    ? STUDENT_DIV_TABS.filter((code) => code === 'ALL' || visibleDivisions.includes(code))
    : STUDENT_DIV_TABS;

  const allStudents = people.filter((p) => !PERSON_TYPES[p.personType].isStaff);
  const activeDiv = DIVISIONS[selectedDiv];
  const divGrades = selectedDiv === 'ALL' ? [] : GRADES.filter((g) => g.division === selectedDiv);
  const hasExtraFilter = selectedClass !== 'ALL' || sort !== 'NAME_ASC';

  useEffect(() => {
    const strip = divStripRef.current;
    if (!strip) return;
    const target = strip.querySelector<HTMLElement>(`[data-div="${selectedDiv}"]`);
    if (!target) return;
    const left = Math.max(0, target.offsetLeft - strip.clientWidth / 2 + target.offsetWidth / 2);
    strip.scrollTo({ left, behavior: 'auto' });
  }, [selectedDiv]);

  const q = normalizeVi(search);
  const filtered = allStudents
    .filter((p) => {
      if (selectedDiv !== 'ALL' && p.division !== selectedDiv) return false;
      const cls = classes.find((c) => c.id === p.classId);
      if (selectedGrade !== 'ALL' && cls?.gradeId !== selectedGrade) return false;
      if (selectedClass !== 'ALL' && p.classId !== selectedClass) return false;
      if (q) {
        const hay = normalizeVi(
          [
            p.saintName,
            p.lastMiddleName,
            p.firstName,
            p.userId,
            p.guardians?.father,
            p.guardians?.mother,
            ...(p.guardians?.phones || []),
            cls?.name,
          ]
            .filter(Boolean)
            .join(' '),
        );
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (sort === 'COMPLETENESS_ASC') return analyzeProfile(a).pct - analyzeProfile(b).pct;
      const c = a.firstName.localeCompare(b.firstName, 'vi');
      return c !== 0 ? c : a.lastMiddleName.localeCompare(b.lastMiddleName, 'vi');
    });

  const byClass = new Map<string, Person[]>();
  classes.forEach((c) => byClass.set(c.id, []));
  filtered.forEach((p) => {
    const key = p.classId || 'unassigned';
    if (!byClass.has(key)) byClass.set(key, []);
    byClass.get(key)!.push(p);
  });

  const isPreviewAll = selectedDiv === 'ALL' && !search && filtered.length > 200;

  return (
    <div className="page-enter flex-1 flex flex-col">
      {/* Standardized Subpage Header with Inline Search */}
      <header
        className="sticky top-0 z-20 px-4 py-2.5 flex items-center justify-between gap-2 backdrop-blur-md"
        style={{
          background: 'var(--p-surface)',
          borderBottom: '1px solid var(--p-divider)',
        }}
      >
        {searchOpen ? (
          <div className="flex items-center gap-2 w-full h-9">
            <div className="relative flex-1 min-w-0">
              <MagnifyingGlass
                size={16}
                className="p-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <input
                ref={searchInputRef}
                type="text"
                autoFocus
                value={search}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Tìm tên em, Tên Thánh, lớp, phụ huynh..."
                className="w-full h-9 pl-9 pr-3 rounded-full p-subtle text-base outline-none"
                style={{ color: 'var(--p-fg)' }}
              />
            </div>
            <button
              type="button"
              onClick={() => {
                setSearchOpen(false);
                onSearchChange('');
              }}
              className="btn-ghost w-9 h-9 flex items-center justify-center shrink-0 cursor-pointer"
              title="Đóng tìm kiếm"
              aria-label="Đóng tìm kiếm"
            >
              <X size={20} weight="bold" />
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-1 min-w-0">
              <BackButton onBack={onBack} onLongPress={onLongPressBack} />
              <h1 className="text-lg font-bold tracking-tight clamp-1">Thiếu nhi</h1>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  flushSync(() => setSearchOpen(true));
                  searchInputRef.current?.focus();
                }}
                className="btn-ghost w-9 h-9 relative flex items-center justify-center cursor-pointer"
                title="Tìm thiếu nhi"
                aria-label="Tìm thiếu nhi"
              >
                <MagnifyingGlass size={20} weight={search ? 'bold' : 'regular'} />
                {search.trim() && (
                  <span
                    className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full"
                    style={{ background: 'var(--p-brand)' }}
                  />
                )}
              </button>
              <button
                type="button"
                onClick={onOpenFilterSheet}
                className="btn-ghost w-9 h-9 flex items-center justify-center cursor-pointer"
                title="Lọc & Sắp xếp"
                aria-label="Lọc & Sắp xếp"
              >
                <SlidersHorizontal size={20} weight="bold" />
              </button>
              {canCreateStudent && (
                <button
                  type="button"
                  onClick={onOpenCreateStudent}
                  className="header-btn-primary w-9 h-9 flex items-center justify-center cursor-pointer"
                  title="Thêm thiếu nhi"
                  aria-label="Thêm thiếu nhi"
                >
                  <Plus size={20} weight="bold" />
                </button>
              )}
              <button
                type="button"
                onClick={onOpenMoreMenu}
                className="btn-ghost w-9 h-9 flex items-center justify-center cursor-pointer"
                title="Thêm tùy chọn"
                aria-label="Thêm tùy chọn"
              >
                <DotsThree size={22} weight="bold" />
              </button>
            </div>
          </>
        )}
      </header>

      {/* Edge-to-Edge Division Folder Tabs */}
      <div className={`div-${selectedDiv} flex-1 flex flex-col pt-3`}>
        <div ref={divStripRef} className="flex items-end overflow-x-auto no-scrollbar pr-4">
          {divisionTabs.map((code, idx) => {
            const d = DIVISIONS[code];
            const active = selectedDiv === code;
            const cnt = code === 'ALL' ? allStudents.length : allStudents.filter((p) => p.division === code).length;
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

        {/* Colored Folder Lip */}
        <div
          className="px-4 py-2 flex items-center justify-between gap-2 text-xs font-semibold"
          style={{ backgroundColor: 'var(--d-pri)', color: 'var(--d-on-pri)' }}
        >
          <span className="clamp-1">{activeDiv.desc}</span>
          <span className="shrink-0 tabular-nums">{filtered.length} em</span>
        </div>

        {/* Zero-Radius White List Section */}
        <div className="flex-1 p-surface pb-28">
          {/* Single-Row Compact Dropdown Filter Bar */}
          <div className="drill-bar px-4 py-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-1 min-w-0">
              {divGrades.length > 0 && (
                <div className="min-w-0 max-w-[48%]">
                  <SearchableSelect
                    mode="single"
                    compact
                    prefixLabel="Khối:"
                    value={selectedGrade}
                    onChange={onSelectGrade}
                    sheetTitle="Chọn khối lọc"
                    searchPlaceholder="Tìm nhanh tên khối..."
                    options={[
                      { value: 'ALL', label: 'Tất cả' },
                      ...divGrades.map((g) => {
                        const gClsIds = classes.filter((c) => c.gradeId === g.id).map((c) => c.id);
                        const cnt = allStudents.filter((p) => p.classId && gClsIds.includes(p.classId)).length;
                        return {
                          value: g.id,
                          label: g.name,
                          badgeText: `${cnt} em`,
                          avatarText: DIVISIONS[g.division].abbr,
                          divClass: `div-${g.division}`,
                        };
                      }),
                    ]}
                  />
                </div>
              )}

              <div className="min-w-0 flex-1 max-w-[52%]">
                <SearchableSelect
                  mode="single"
                  compact
                  prefixLabel="Lớp:"
                  value={selectedClass}
                  onChange={onSelectClass}
                  sheetTitle="Chọn lớp học"
                  searchPlaceholder="Tìm nhanh tên lớp..."
                  options={[
                    { value: 'ALL', label: 'Tất cả' },
                    ...(selectedGrade !== 'ALL'
                      ? classes.filter((c) => c.gradeId === selectedGrade)
                      : selectedDiv === 'ALL'
                        ? classes
                        : classes.filter((c) => c.division === selectedDiv)
                    ).map((c) => {
                      const cnt = allStudents.filter((p) => p.classId === c.id).length;
                      return {
                        value: c.id,
                        label: c.name,
                        subtitle: DIVISIONS[c.division].shortName,
                        badgeText: `${cnt} em`,
                        avatarText: c.short,
                        divClass: `div-${c.division}`,
                      };
                    }),
                  ]}
                />
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenFilterSheet}
              className="btn-ghost px-2.5 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
              style={{ color: hasExtraFilter ? 'var(--d-fg)' : 'var(--p-fg)' }}
            >
              <SlidersHorizontal size={16} />
              <span>Lọc</span>
              {hasExtraFilter && <span className="w-1.5 h-1.5 rounded-full" style={{ background: 'var(--d-pri)' }} />}
            </button>
          </div>

          {/* Flat Hairline Student List Grouped by Class (WITH AVATARS!) */}
          {filtered.length === 0 ? (
            isEmpty ? (
              <div className="py-12 px-4 text-center space-y-3">
                <div className="text-base font-semibold">Chưa có thiếu nhi nào</div>
                <p className="text-sm p-muted clamp-2">
                  {canLoadDemo || canBulkImport
                    ? 'Nạp dữ liệu mẫu để demo hoặc tải lên từ file / đường dẫn.'
                    : 'Chưa có thiếu nhi nào trong phạm vi lớp được phân công.'}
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
              <div className="py-12 px-4 text-center space-y-2">
                <div className="text-base font-semibold">Chưa có thiếu nhi phù hợp</div>
                <button
                  type="button"
                  onClick={() => onSelectGrade('ALL')}
                  className="btn-ghost px-4 py-2 text-sm font-semibold cursor-pointer"
                >
                  Xem tất cả
                </button>
              </div>
            )
          ) : (
            Array.from(byClass.entries()).map(([cid, list]) => {
              if (!list.length) return null;
              const cls = classes.find((c) => c.id === cid);
              const divCode = cls?.division || 'NGHIA_SI';
              const shown = isPreviewAll ? list.slice(0, 6) : list;
              const remaining = list.length - shown.length;

              return (
                <div key={cid} className={`div-${divCode}`}>
                  <div
                    onClick={() => cls && onOpenClassDetail(cls.id)}
                    className={`class-hdr px-4 py-2 flex items-center justify-between gap-2 text-xs font-bold ${
                      cls ? 'cursor-pointer' : ''
                    }`}
                  >
                    <span className="clamp-1">{cls ? cls.name : 'Chưa xếp lớp'}</span>
                    <span className="inline-flex items-center gap-1 tabular-nums shrink-0">
                      <span>{list.length} em</span>
                      {cls && <CaretRight size={14} weight="bold" />}
                    </span>
                  </div>

                  <div className="p-divider">
                    {shown.map((p, idx) => {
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
                    })}

                    {remaining > 0 && cls && (
                      <button
                        type="button"
                        onClick={() => onOpenClassDetail(cls.id)}
                        className="w-full py-2.5 px-4 text-center text-xs font-semibold p-muted hover:underline cursor-pointer"
                      >
                        Xem đầy đủ {list.length} em lớp {cls.name} →
                      </button>
                    )}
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
