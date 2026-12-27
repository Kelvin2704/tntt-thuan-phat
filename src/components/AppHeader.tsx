import React from 'react';
import {
  Bell,
  Books,
  CalendarBlank,
  CalendarSlash,
  DotsThree,
  Plus,
  SlidersHorizontal,
  UploadSimple,
  UserCircle,
  UsersThree,
} from '@phosphor-icons/react';
import { BrandLogo } from './BrandLogo';
import type { AppTab, UserAccountProfile } from '../types/parish';

interface AppHeaderProps {
  activeTab: AppTab;
  userAccount: UserAccountProfile | null;
  notificationCount?: number;
  onGoHome: () => void;
  onOpenAccount: () => void;
  onOpenNotifications: () => void;
  onOpenImport: () => void;
  onOpenFilter: () => void;
  onOpenHolidays: () => void;
  onPrimaryAdd: () => void;
  onOpenMoreMenu: () => void;
}

const TAB_TITLES: Record<Exclude<AppTab, 'home'>, string> = {
  classes: 'Lớp học',
  students: 'Thiếu nhi',
  schedule: 'Lịch học',
};

const TAB_ICONS: Record<Exclude<AppTab, 'home'>, typeof Books> = {
  classes: Books,
  students: UsersThree,
  schedule: CalendarBlank,
};

const TAB_ADD_LABELS: Record<Exclude<AppTab, 'home'>, string> = {
  classes: 'Tạo lớp học mới',
  students: 'Thêm thiếu nhi',
  schedule: 'Thêm buổi học / Thánh lễ',
};

export const AppHeader: React.FC<AppHeaderProps> = ({
  activeTab,
  userAccount,
  notificationCount = 0,
  onGoHome,
  onOpenAccount,
  onOpenNotifications,
  onOpenImport,
  onOpenFilter,
  onOpenHolidays,
  onPrimaryAdd,
  onOpenMoreMenu,
}) => {
  const accountInitials = (userAccount?.displayName || 'TK').trim().slice(0, 2).toUpperCase();

  const headerStyle: React.CSSProperties = {
    background: 'var(--p-surface)',
    borderBottom: '1px solid var(--p-divider)',
  };

  // Account Avatar Button — available consistently on EVERY main tab header
  const accountButton = (
    <button
      type="button"
      onClick={onOpenAccount}
      className="btn-ghost w-9 h-9 flex items-center justify-center cursor-pointer shrink-0"
      title={userAccount ? `Tài khoản: ${userAccount.displayName}` : 'Tài khoản'}
      aria-label="Tài khoản"
    >
      {userAccount?.photoURL ? (
        <img
          src={userAccount.photoURL}
          alt={userAccount.displayName}
          className="w-7 h-7 rounded-full object-cover ring-1 ring-black/10"
        />
      ) : userAccount ? (
        <span
          className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold"
          style={{ background: 'var(--p-brand-soft)', color: 'var(--p-brand-text)' }}
        >
          {accountInitials}
        </span>
      ) : (
        <UserCircle size={22} weight="regular" />
      )}
    </button>
  );

  // Home page ONLY shows official Xứ Đoàn logo + More, Notifications Bell, and Account Avatar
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
            <div className="font-bold text-[16px] leading-tight clamp-1">Đoàn TNTT Thuận Phát</div>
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

          {accountButton}
        </div>
      </header>
    );
  }

  // Other main tabs: Left [Module Icon + Page Title] | Right: More + Account Avatar + Secondary + Highlighted + Primary (rightmost)
  const title = TAB_TITLES[activeTab];
  const SectionIcon = TAB_ICONS[activeTab];
  const addLabel = TAB_ADD_LABELS[activeTab];

  return (
    <header
      className="sticky top-0 z-20 px-4 py-3 flex items-center justify-between gap-3 backdrop-blur-md"
      style={headerStyle}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <span
          className="w-9 h-9 rounded-full flex items-center justify-center shrink-0"
          style={{ background: 'var(--p-brand-soft)', color: 'var(--p-brand-text)' }}
          aria-hidden="true"
        >
          <SectionIcon size={20} weight="fill" />
        </span>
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

        {accountButton}

        {activeTab === 'classes' && (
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

        {activeTab === 'students' && (
          <button
            type="button"
            onClick={onOpenFilter}
            className="btn-ghost w-9 h-9 flex items-center justify-center cursor-pointer"
            title="Lọc & Sắp xếp"
            aria-label="Lọc & Sắp xếp"
          >
            <SlidersHorizontal size={20} weight="bold" />
          </button>
        )}

        {activeTab === 'schedule' && (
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

        <button
          type="button"
          onClick={onPrimaryAdd}
          className="header-btn-primary w-9 h-9 flex items-center justify-center cursor-pointer"
          title={addLabel}
          aria-label={addLabel}
        >
          <Plus size={20} weight="bold" />
        </button>
      </div>
    </header>
  );
};
