import React from 'react';
import {
  Bell,
  Books,
  CalendarBlank,
  CalendarSlash,
  DotsThree,
  GearSix,
  Plus,
  UploadSimple,
  UserCircle,
} from '@phosphor-icons/react';
import { BrandLogo } from './BrandLogo';
import type { AppTab, UserAccountProfile } from '../types/parish';

interface AppHeaderProps {
  activeTab: AppTab;
  userAccount: UserAccountProfile | null;
  parishName?: string;
  notificationCount?: number;
  canCreateClass?: boolean;
  canBulkImport?: boolean;
  canManageSchedules?: boolean;
  canManageHolidays?: boolean;
  onGoHome: () => void;
  onOpenNotifications: () => void;
  onOpenImport: () => void;
  onOpenHolidays: () => void;
  onOpenSettings: () => void;
  onPrimaryAdd: () => void;
  onOpenMoreMenu: () => void;
}

const TAB_TITLES: Record<Exclude<AppTab, 'home'>, string> = {
  classes: 'Lớp học',
  schedule: 'Lịch học',
  account: 'Tài khoản',
};

const TAB_ICONS: Record<Exclude<AppTab, 'home'>, typeof Books> = {
  classes: Books,
  schedule: CalendarBlank,
  account: UserCircle,
};

export const AppHeader: React.FC<AppHeaderProps> = ({
  activeTab,
  userAccount,
  parishName = 'Đoàn TNTT Thuận Phát',
  notificationCount = 0,
  canCreateClass = true,
  canBulkImport = true,
  canManageSchedules = true,
  canManageHolidays = true,
  onGoHome,
  onOpenNotifications,
  onOpenImport,
  onOpenHolidays,
  onOpenSettings,
  onPrimaryAdd,
  onOpenMoreMenu,
}) => {
  const headerStyle: React.CSSProperties = {
    background: 'var(--p-surface)',
    borderBottom: '1px solid var(--p-divider)',
  };

  // Home page: Official Xứ Đoàn logo | Right: More + Notifications Bell
  if (activeTab === 'home') {
    return (
      <header
        className="sticky top-0 z-20 px-4 py-3 flex items-center justify-between gap-3 backdrop-blur-md"
        style={headerStyle}
      >
        <button
          type="button"
          onClick={onGoHome}
          className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
        >
          <BrandLogo size={36} className="shadow-sm ring-1 ring-black/5 dark:ring-white/10" />
          <div className="min-w-0">
            <div className="font-bold text-[16px] leading-tight clamp-1">{parishName}</div>
          </div>
        </button>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onOpenMoreMenu}
            className="btn-ghost w-9 h-9 flex items-center justify-center cursor-pointer"
            title="Thêm tùy chọn"
            aria-label="Thêm tùy chọn"
          >
            <DotsThree size={22} weight="bold" />
          </button>

          <button
            type="button"
            onClick={onOpenNotifications}
            className="btn-ghost w-9 h-9 flex items-center justify-center cursor-pointer relative"
            title="Thông báo"
            aria-label="Thông báo"
          >
            <Bell size={20} weight={notificationCount > 0 ? 'fill' : 'regular'} />
            {notificationCount > 0 && (
              <span
                className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full ring-2 ring-white dark:ring-[#1C1C1E]"
                style={{ background: 'var(--p-brand)' }}
              />
            )}
          </button>
        </div>
      </header>
    );
  }

  // Other main tabs: Left [36px Module Icon + Page Title] | Right: More + Secondary + Highlighted Primary (rightmost)
  const title = TAB_TITLES[activeTab];
  const SectionIcon = TAB_ICONS[activeTab];

  return (
    <header
      className="sticky top-0 z-20 px-4 py-3 flex items-center justify-between gap-3 backdrop-blur-md"
      style={headerStyle}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        {activeTab === 'account' && userAccount?.photoURL ? (
          <img
            src={userAccount.photoURL}
            alt={userAccount.displayName}
            className="w-9 h-9 rounded-full object-cover ring-1 ring-black/10 shrink-0"
          />
        ) : (
          <span
            className="w-9 h-9 rounded-full flex items-center justify-center shrink-0"
            style={{ background: 'var(--p-brand-soft)', color: 'var(--p-brand-text)' }}
            aria-hidden="true"
          >
            <SectionIcon size={20} weight="fill" />
          </span>
        )}
        <h1 className="text-xl font-bold tracking-tight clamp-1">{title}</h1>
      </div>

      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={onOpenMoreMenu}
          className="btn-ghost w-9 h-9 flex items-center justify-center cursor-pointer"
          title="Thêm tùy chọn"
          aria-label="Thêm tùy chọn"
        >
          <DotsThree size={22} weight="bold" />
        </button>

        {activeTab === 'classes' && (
          <>
            {canBulkImport && (
              <button
                type="button"
                onClick={onOpenImport}
                className="btn-ghost w-9 h-9 flex items-center justify-center cursor-pointer"
                title="Nhập danh sách lớp"
                aria-label="Nhập danh sách lớp"
              >
                <UploadSimple size={20} weight="bold" />
              </button>
            )}
            {canCreateClass && (
              <button
                type="button"
                onClick={onPrimaryAdd}
                className="header-btn-primary w-9 h-9 flex items-center justify-center cursor-pointer"
                title="Tạo lớp học mới"
                aria-label="Tạo lớp học mới"
              >
                <Plus size={20} weight="bold" />
              </button>
            )}
          </>
        )}

        {activeTab === 'schedule' && (
          <>
            {canManageHolidays && (
              <button
                type="button"
                onClick={onOpenHolidays}
                className="btn-ghost w-9 h-9 flex items-center justify-center cursor-pointer"
                title="Cấu hình ngày nghỉ"
                aria-label="Cấu hình ngày nghỉ"
              >
                <CalendarSlash size={20} weight="bold" />
              </button>
            )}
            {canManageSchedules && (
              <button
                type="button"
                onClick={onPrimaryAdd}
                className="header-btn-primary w-9 h-9 flex items-center justify-center cursor-pointer"
                title="Thêm buổi học / Thánh lễ"
                aria-label="Thêm buổi học / Thánh lễ"
              >
                <Plus size={20} weight="bold" />
              </button>
            )}
          </>
        )}

        {activeTab === 'account' && (
          <button
            type="button"
            onClick={onOpenSettings}
            className="header-btn-primary w-9 h-9 flex items-center justify-center cursor-pointer"
            title="Cài đặt"
            aria-label="Cài đặt"
          >
            <GearSix size={20} weight="bold" />
          </button>
        )}
      </div>
    </header>
  );
};
