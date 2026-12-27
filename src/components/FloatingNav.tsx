import React, { useEffect, useState } from 'react';
import {
  Books,
  CalendarBlank,
  DownloadSimple,
  GraduationCap,
  House,
  PencilSimple,
  Plus,
  QrCode,
  ShareNetwork,
  UserCircle,
  UsersThree,
} from '@phosphor-icons/react';
import type { AppTab } from '../types/parish';

interface FloatingNavProps {
  mode: 'main' | 'class' | 'profile' | 'hidden';
  activeTab: AppTab;
  showFab?: boolean;
  onSelectTab: (tab: AppTab) => void;
  onMainFab: () => void;
  onClassYearEnd: () => void;
  onClassExport: () => void;
  onClassShare: () => void;
  onClassAddStudent: () => void;
  onProfileQr: () => void;
  onProfileDownloadQr: () => void;
  onProfileEdit: () => void;
}

const MAIN_ITEMS: Array<{ id: AppTab; label: string; Icon: typeof House }> = [
  { id: 'home', label: 'Tổng quan', Icon: House },
  { id: 'classes', label: 'Lớp học', Icon: Books },
  { id: 'students', label: 'Thiếu nhi', Icon: UsersThree },
  { id: 'schedule', label: 'Lịch học', Icon: CalendarBlank },
  { id: 'account', label: 'Tài khoản', Icon: UserCircle },
];

export const FloatingNav: React.FC<FloatingNavProps> = ({
  mode,
  activeTab,
  showFab = true,
  onSelectTab,
  onMainFab,
  onClassYearEnd,
  onClassExport,
  onClassShare,
  onClassAddStudent,
  onProfileQr,
  onProfileDownloadQr,
  onProfileEdit,
}) => {
  const [hiddenOnScroll, setHiddenOnScroll] = useState(false);

  useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (y > 90 && y - lastY > 12) setHiddenOnScroll(true);
      else if (lastY - y > 10 || y < 50) setHiddenOnScroll(false);
      lastY = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (mode === 'hidden') return null;

  return (
    <div
      className={`floating-nav-wrap fixed inset-x-0 z-40 px-3 pointer-events-none ${
        hiddenOnScroll ? 'nav-hidden' : ''
      }`}
    >
      <div className="max-w-md mx-auto flex items-center justify-center gap-2 pointer-events-auto">
        {mode === 'main' && (
          <>
            <nav className="nav-dock rounded-full p-1.5 flex items-center gap-0.5 justify-between">
              {MAIN_ITEMS.map(({ id, label, Icon }) => {
                const active = activeTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onSelectTab(id)}
                    className={`rounded-full py-2.5 flex items-center justify-center gap-1.5 text-[13px] font-semibold transition-all cursor-pointer ${
                      active ? 'nav-item-active px-3.5' : 'px-2.5 hover:text-white'
                    }`}
                    aria-label={label}
                  >
                    <Icon size={19} weight={active ? 'fill' : 'regular'} />
                    {active && <span className="clamp-1">{label}</span>}
                  </button>
                );
              })}
            </nav>

            {showFab && activeTab !== 'account' && (
              <button
                type="button"
                onClick={onMainFab}
                className="fab-btn rounded-full flex items-center justify-center shrink-0 cursor-pointer"
                style={{ width: 50, height: 50 }}
                title="Thêm mới"
                aria-label="Thêm mới"
              >
                <Plus size={22} weight="bold" />
              </button>
            )}
          </>
        )}

        {mode === 'class' && (
          <>
            <nav className="nav-dock rounded-full p-1.5 flex items-center gap-1 justify-between min-w-[266px]">
              <button
                type="button"
                onClick={onClassYearEnd}
                className="rounded-full px-3.5 py-2.5 flex items-center justify-center gap-1.5 text-[13.5px] font-semibold hover:bg-white/10 transition cursor-pointer"
              >
                <GraduationCap size={18} />
                <span>Xét lớp</span>
              </button>
              <button
                type="button"
                onClick={onClassExport}
                className="rounded-full px-3.5 py-2.5 flex items-center justify-center gap-1.5 text-[13.5px] font-semibold hover:bg-white/10 transition cursor-pointer"
              >
                <DownloadSimple size={18} />
                <span>Tải về</span>
              </button>
              <button
                type="button"
                onClick={onClassShare}
                className="rounded-full px-3.5 py-2.5 flex items-center justify-center gap-1.5 text-[13.5px] font-semibold hover:bg-white/10 transition cursor-pointer"
              >
                <ShareNetwork size={18} />
                <span>Chia sẻ</span>
              </button>
            </nav>

            <button
              type="button"
              onClick={onClassAddStudent}
              className="fab-btn rounded-full flex items-center justify-center shrink-0 cursor-pointer"
              style={{ width: 50, height: 50 }}
              title="Thêm thiếu nhi vào lớp"
              aria-label="Thêm thiếu nhi vào lớp"
            >
              <Plus size={22} weight="bold" />
            </button>
          </>
        )}

        {mode === 'profile' && (
          <>
            <nav className="nav-dock rounded-full p-1.5 flex items-center gap-1 justify-between min-w-[248px]">
              <button
                type="button"
                onClick={onProfileQr}
                className="rounded-full px-4 py-2.5 flex items-center justify-center gap-1.5 text-[13.5px] font-semibold hover:bg-white/10 transition cursor-pointer"
              >
                <QrCode size={18} />
                <span>Xem QR</span>
              </button>
              <button
                type="button"
                onClick={onProfileDownloadQr}
                className="rounded-full px-4 py-2.5 flex items-center justify-center gap-1.5 text-[13.5px] font-semibold hover:bg-white/10 transition cursor-pointer"
              >
                <DownloadSimple size={18} />
                <span>Tải thẻ</span>
              </button>
            </nav>

            <button
              type="button"
              onClick={onProfileEdit}
              className="fab-btn rounded-full flex items-center justify-center shrink-0 cursor-pointer"
              style={{ width: 50, height: 50 }}
              title="Chỉnh sửa hồ sơ"
              aria-label="Chỉnh sửa hồ sơ"
            >
              <PencilSimple size={20} weight="bold" />
            </button>
          </>
        )}
      </div>
    </div>
  );
};
