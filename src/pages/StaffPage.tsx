import React, { useEffect, useRef } from 'react';
import { CaretRight, MagnifyingGlass, Plus, Sparkle } from '@phosphor-icons/react';
import { PERSON_TYPES, STAFF_GROUPS, STAFF_TABS } from '../data/constants';
import type { Person, StaffTabKey } from '../types/parish';
import { formatActivePeriod, getFullName, getInitials, normalizeVi } from '../utils/formatters';

interface StaffPageProps {
  isEmpty: boolean;
  people: Person[];
  selectedTab: StaffTabKey;
  search: string;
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
      <div className="px-4 pb-3.5 space-y-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Cha · Sơ · Thầy · GLV</h1>
          <p className="text-sm p-muted">Nhân sự Ban Giáo Lý &amp; thời gian phục vụ</p>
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
          className="px-4 py-2.5 flex items-center justify-between text-sm font-semibold"
          style={{ backgroundColor: 'var(--d-pri)', color: 'var(--d-on-pri)' }}
        >
          <span>{activeGrp.label} · Ban Giáo Lý</span>
          <span className="tabular-nums">{filtered.length} nhân sự</span>
        </div>

        <div className="flex-1 p-surface pb-28">
          {filtered.length === 0 ? (
            isEmpty ? (
              <div className="py-12 px-4 text-center space-y-3">
                <div className="text-base font-semibold">Chưa có dữ liệu nhân sự</div>
                <p className="text-sm p-muted">
                  Bắt đầu thêm mới hồ sơ hoặc nạp nhanh dữ liệu mẫu (14 Cha · Sơ · Thầy · GLV) để trải nghiệm demo.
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
              <div className="py-12 px-4 text-center text-[15px] p-muted">Không có nhân sự phù hợp.</div>
            )
          ) : (
            <div className="p-divider">
              {filtered.map((p, idx) => {
                const sub = `${p.roleTitle || PERSON_TYPES[p.personType].label} · ${formatActivePeriod(p)}`;
                return (
                  <div
                    key={p.id}
                    onClick={() => onOpenProfile(p.id)}
                    className={`div-${p.division} list-row px-4 py-3.5 flex items-center justify-between gap-2.5 cursor-pointer`}
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <span className="w-6 text-right font-mono text-sm p-muted tabular-nums shrink-0">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <div className="w-10 h-10 rounded-full d-avatar flex items-center justify-center font-bold text-sm shrink-0">
                        {getInitials(p)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-[13px] p-muted leading-tight">
                          {p.saintName || PERSON_TYPES[p.personType].label}
                        </div>
                        <div className="text-base font-semibold leading-snug mt-0.5 break-words">{getFullName(p)}</div>
                        <div className="text-sm p-muted mt-0.5 truncate">{sub}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className={`st-pill ${p.isCurrentActive ? 'st-success' : 'st-info'}`}>
                        {p.isCurrentActive ? 'Đang phục vụ' : `Đến ${p.activeTo || '—'}`}
                      </span>
                      <CaretRight size={17} className="p-muted" />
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
