import React, { useEffect, useRef } from 'react';
import { CaretLeft, CaretRight, House, MagnifyingGlass, Plus, Sparkle } from '@phosphor-icons/react';
import { PERSON_TYPES, STAFF_GROUPS, STAFF_TABS } from '../data/constants';
import type { Person, StaffTabKey } from '../types/parish';
import { formatActivePeriod, getFullName, getInitials, normalizeVi } from '../utils/formatters';

interface StaffPageProps {
  isEmpty: boolean;
  people: Person[];
  selectedTab: StaffTabKey;
  search: string;
  onBack: () => void;
  onGoHome?: () => void;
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
  onBack,
  onGoHome,
  onSelectTab,
  onSearchChange,
  onOpenProfile,
  onLoadDemo,
  onOpenCreatePerson,
}) => {
  const stripRef = useRef<HTMLDivElement | null>(null);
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
      {/* Standardized Subpage Header */}
      <header
        className="sticky top-0 z-20 px-4 py-3 flex items-center justify-between gap-2 backdrop-blur-md"
        style={{
          background: 'color-mix(in srgb, var(--p-canvas) 90%, transparent)',
          borderBottom: '1px solid var(--p-divider)',
        }}
      >
        <div className="flex items-center gap-1 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="btn-ghost w-9 h-9 -ml-1.5 flex items-center justify-center cursor-pointer shrink-0"
            title="Quay lại"
            aria-label="Quay lại"
          >
            <CaretLeft size={21} weight="bold" />
          </button>
          {onGoHome && (
            <button
              type="button"
              onClick={onGoHome}
              className="btn-ghost w-8 h-8 flex items-center justify-center p-muted cursor-pointer shrink-0"
              title="Về Trang chủ"
              aria-label="Về Trang chủ"
            >
              <House size={18} />
            </button>
          )}
          <h1 className="text-lg font-bold tracking-tight clamp-1">Nhân sự</h1>
        </div>
        <button
          type="button"
          onClick={onOpenCreatePerson}
          className="header-btn-primary w-9 h-9 flex items-center justify-center cursor-pointer shrink-0"
          title="Thêm nhân sự"
          aria-label="Thêm nhân sự"
        >
          <Plus size={20} weight="bold" />
        </button>
      </header>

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
            placeholder="Tìm Cha, Sơ, Thầy, Huynh Trưởng..."
            className="w-full pl-10 pr-4 py-2.5 rounded-full p-surface p-shadow text-base outline-none"
            style={{ color: 'var(--p-fg)' }}
          />
        </div>
      </div>

      {/* Folder Tabs for Staff Roles */}
      <div className={`div-${activeGrp.divStyle} flex-1 flex flex-col`}>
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
          <span className="tabular-nums shrink-0">{filtered.length} nhân sự</span>
        </div>

        <div className="flex-1 p-surface pb-24">
          {filtered.length === 0 ? (
            isEmpty ? (
              <div className="py-12 px-4 text-center space-y-3">
                <div className="text-base font-semibold">Chưa có dữ liệu nhân sự</div>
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
              <div className="py-12 px-4 text-center text-sm p-muted">Không có nhân sự phù hợp.</div>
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
                          {p.saintName || PERSON_TYPES[p.personType].label}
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
