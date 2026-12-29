import React, { useEffect, useState } from 'react';
import {
  Books,
  CalendarBlank,
  House,
  QrCode,
  UserCircle,
} from '@phosphor-icons/react';
import type { AppTab } from '../types/parish';

interface FloatingNavProps {
  visible: boolean;
  activeTab: AppTab;
  showQrFab?: boolean;
  onSelectTab: (tab: AppTab) => void;
  onQuickQrScan: () => void;
}

const MAIN_ITEMS: Array<{ id: AppTab; label: string; Icon: typeof House }> = [
  { id: 'home', label: 'Tổng quan', Icon: House },
  { id: 'classes', label: 'Lớp học', Icon: Books },
  { id: 'schedule', label: 'Lịch học', Icon: CalendarBlank },
  { id: 'account', label: 'Tài khoản', Icon: UserCircle },
];

export const FloatingNav: React.FC<FloatingNavProps> = ({
  visible,
  activeTab,
  showQrFab = true,
  onSelectTab,
  onQuickQrScan,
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

  if (!visible) return null;

  return (
    <div
      className={`floating-nav-wrap fixed inset-x-0 z-40 px-4 pointer-events-none ${
        hiddenOnScroll ? 'nav-hidden' : ''
      }`}
    >
      <div className="w-full max-w-md mx-auto flex items-center justify-between gap-2.5 pointer-events-auto">
        {/* Evenly spaced 4-tab pill dock matching FAB height (56px) */}
        <nav
          className="nav-dock flex-1 h-[56px] rounded-full p-1 grid grid-cols-4 gap-0.5 items-center"
          aria-label="Điều hướng chính"
        >
          {MAIN_ITEMS.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectTab(id)}
                className={`h-full rounded-full flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer px-1 ${
                  active ? 'nav-item-active' : 'hover:text-white opacity-85 hover:opacity-100'
                }`}
                aria-label={label}
                aria-current={active ? 'page' : undefined}
              >
                <Icon size={19} weight={active ? 'fill' : 'regular'} />
                <span className="text-[10.5px] font-semibold leading-none clamp-1">{label}</span>
              </button>
            );
          })}
        </nav>

        {/* Detached circular QR Scan FAB matching dock height (56px) */}
        {showQrFab && (
          <button
            type="button"
            onClick={onQuickQrScan}
            className="fab-btn rounded-full flex items-center justify-center shrink-0 cursor-pointer"
            style={{ width: 56, height: 56 }}
            title="Quét mã QR điểm danh & tra cứu"
            aria-label="Quét mã QR"
          >
            <QrCode size={25} weight="bold" />
          </button>
        )}
      </div>
    </div>
  );
};
