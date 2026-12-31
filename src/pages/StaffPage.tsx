import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, CaretRight, MagnifyingGlass, Plus, Sparkle, X } from '@phosphor-icons/react';
import { BackButton } from '../components/BackButton';
import { PERSON_TYPES, STAFF_GROUPS, STAFF_TABS } from '../data/constants';
import type { Person, StaffTabKey } from '../types/parish';
import { formatActivePeriod, getFullName, getInitials, getSaintWithHonorific, normalizeVi } from '../utils/formatters';

interface StaffPageProps {
  isEmpty: boolean;
  people: Person[];
  selectedTab: StaffTabKey;
  search: string;
  canManageStaff?: boolean;
  onBack: () => void;
  onLongPressBack?: () => void;
  onSelectTab: (tab: StaffTabKey) => void;
  onSearchChange: (val: string) => void;
  onOpenProfile: (personId: string) => void;
  onLoadDemo: () => void;
  onOpenCreatePerson: () => void;
}

export const StaffPage: React.FC<StaffPageProps> = ({
  isEmpty,
  people,
  selectedTab,
  search,
  canManageStaff = true,
  onBack,
  onLongPressBack,
  onSelectTab,
  onSearchChange,
  onOpenProfile,
  onLoadDemo,
  onOpenCreatePerson,
}) => {
  const stripRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const allStaff = people.filter((p) => PERSON_TYPES[p.personType].isStaff);
  const activeGrp = STAFF_GROUPS[selectedTab];

  useEffect(() => {
    const strip = stripRef.current;
    if (!strip) return;
    const target = strip.querySelector<HTMLElement>(`[data-staff="${selectedTab}"]`);
    if (!target) return;
    const left = Math.max(0, target.offsetLeft - strip.clientWidth / 2 + target.offsetWidth / 2);
    strip.scrollTo({ left, behavior: 'auto' });
  }, [selectedTab]);

  const countForTab = (k: StaffTabKey) => {
    if (k === 'ALL') return allStaff.length;
    if (k === 'CATECHIST_ALL') {
      return allStaff.filter((p) => p.personType === 'EXECUTIVE_LEADER' || p.personType === 'CATECHIST').length;
    }
    return allStaff.filter((p) => p.personType === k).length;
  };

  const q = normalizeVi(search);
  const filtered = allStaff.filter((p) => {
    if (selectedTab === 'CATECHIST_ALL') {
      if (p.personType !== 'EXECUTIVE_LEADER' && p.personType !== 'CATECHIST') return false;
    } else if (selectedTab !== 'ALL' && p.personType !== selectedTab) {
      return false;
    }
    if (!q) return true;
    const hay = normalizeVi([p.saintName, p.lastMiddleName, p.firstName, p.roleTitle, p.userId].filter(Boolean).join(' '));
    return hay.includes(q);
  });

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
              <ArrowLeft size={20} weight="bold" />
            </button>
            <div className="relative flex-1 min-w-0">
              <MagnifyingGlass
                size={16}
                className="p-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <input
                ref={searchInputRef}
                type="text"
                value={search}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Tìm Cha, Sơ, Thầy, Huynh Trưởng..."
                className="w-full h-9 pl-9 pr-8 rounded-full p-subtle text-sm outline-none"
                style={{ color: 'var(--p-fg)' }}
              />
              {search && (
                <button
                  type="button"
                  onClick={() => {
                    onSearchChange('');
                    searchInputRef.current?.focus();
                  }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full flex items-center justify-center p-muted cursor-pointer"
                  aria-label="Xóa từ khóa"
                >
                  <X size={14} weight="bold" />
                </button>
              )}
            </div>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-1 min-w-0">
              <BackButton onBack={onBack} onLongPress={onLongPressBack} />
              <h1 className="text-lg font-bold tracking-tight clamp-1">Ban Giáo Lý</h1>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setSearchOpen(true);
                  window.setTimeout(() => searchInputRef.current?.focus(), 40);
                }}
                className="btn-ghost w-9 h-9 relative flex items-center justify-center cursor-pointer"
                title="Tìm thành viên Ban Giáo Lý"
                aria-label="Tìm kiếm"
              >
                <MagnifyingGlass size={20} weight={search ? 'bold' : 'regular'} />
                {search.trim() && (
                  <span
                    className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full"
                    style={{ background: 'var(--p-brand)' }}
                  />
                )}
              </button>
              {canManageStaff && (
                <button
                  type="button"
                  onClick={onOpenCreatePerson}
                  className="header-btn-primary w-9 h-9 flex items-center justify-center cursor-pointer"
                  title="Thêm thành viên Ban Giáo Lý"
                  aria-label="Thêm thành viên Ban Giáo Lý"
                >
                  <Plus size={20} weight="bold" />
                </button>
              )}
            </div>
          </>
        )}
      </header>

      {/* Folder Tabs for Staff Roles */}
      <div className={`div-${activeGrp.divStyle} flex-1 flex flex-col pt-3`}>
        <div ref={stripRef} className="flex items-end overflow-x-auto no-scrollbar pr-4">
          {STAFF_TABS.map((k, idx) => {
            const grp = STAFF_GROUPS[k];
            const active = selectedTab === k;
            return (
              <button
                key={k}
                type="button"
                data-staff={k}
                onClick={() => onSelectTab(k)}
                className={`div-${grp.divStyle} folder-tab ${active ? 'is-active' : ''}`}
              >
                {active && idx > 0 && (
                  <svg className="tab-fillet tab-fillet-left" viewBox="0 0 14 14">
                    <path d="M14 0 A14 14 0 0 1 0 14 L14 14 Z" style={{ fill: 'var(--d-pri)' }} />
                  </svg>
                )}
                <span>{grp.label}</span>
                <span className="tab-badge">{countForTab(k)}</span>
                {active && (
                  <svg className="tab-fillet tab-fillet-right" viewBox="0 0 14 14">
                    <path d="M0 0 A14 14 0 0 0 14 14 L0 14 Z" style={{ fill: 'var(--d-pri)' }} />
                  </svg>
                )}
              </button>
            );
          })}
        </div>

        <div
          className="px-4 py-2 flex items-center justify-between text-xs font-semibold"
          style={{ backgroundColor: 'var(--d-pri)', color: 'var(--d-on-pri)' }}
        >
          <span className="clamp-1">{activeGrp.label} · Ban Giáo Lý</span>
          <span className="tabular-nums shrink-0">{filtered.length} thành viên</span>
        </div>

        <div className="flex-1 p-surface pb-24">
          {filtered.length === 0 ? (
            isEmpty ? (
              <div className="py-12 px-4 text-center space-y-3">
                <div className="text-base font-semibold">Chưa có dữ liệu Ban Giáo Lý</div>
                <p className="text-sm p-muted clamp-2">
                  Thêm mới hồ sơ hoặc nạp dữ liệu mẫu (14 Cha · Sơ · Thầy · GLV).
                </p>
                <div className="flex items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={onLoadDemo}
                    className="btn-primary px-4 py-2.5 text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Sparkle size={16} weight="bold" /> Nạp dữ liệu mẫu
                  </button>
                  <button
                    type="button"
                    onClick={onOpenCreatePerson}
                    className="btn-secondary px-4 py-2.5 text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus size={16} /> Thêm thủ công
                  </button>
                </div>
              </div>
            ) : (
              <div className="py-12 px-4 text-center text-sm p-muted">Không có thành viên phù hợp.</div>
            )
          ) : (
            <div className="p-divider">
              {filtered.map((p, idx) => {
                const sub = `${p.roleTitle || PERSON_TYPES[p.personType].label} · ${formatActivePeriod(p)}`;
                return (
                  <div
                    key={p.id}
                    onClick={() => onOpenProfile(p.id)}
                    className={`div-${p.division} list-row px-4 py-3 flex items-center justify-between gap-2.5 cursor-pointer`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <span className="w-5 text-right font-mono text-xs p-muted tabular-nums shrink-0">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <div className="w-9 h-9 rounded-full d-avatar flex items-center justify-center font-bold text-xs shrink-0">
                        {getInitials(p)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs p-muted leading-tight clamp-1">
                          {getSaintWithHonorific(p) || PERSON_TYPES[p.personType].label}
                        </div>
                        <div className="text-[15px] font-semibold leading-snug mt-0.5 clamp-1">{getFullName(p)}</div>
                        <div className="text-xs p-muted mt-0.5 clamp-1">{sub}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className={`st-pill ${p.isCurrentActive ? 'st-success' : 'st-info'}`}>
                        {p.isCurrentActive ? 'Đang phục vụ' : `Đến ${p.activeTo || '—'}`}
                      </span>
                      <CaretRight size={16} className="p-muted" />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
