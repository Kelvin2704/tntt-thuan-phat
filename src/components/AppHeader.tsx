import React from 'react';
import {
  CalendarSlash,
  DotsThree,
  GearSix,
  SlidersHorizontal,
  UploadSimple,
  UserCircle,
} from '@phosphor-icons/react';
import { BrandLogo } from './BrandLogo';
import type { AppTab, UserAccountProfile } from '../types/parish';

interface AppHeaderProps {
  activeTab: AppTab;
  userAccount: UserAccountProfile | null;
  onGoHome: () => void;
  onOpenAccount: () => void;
  onOpenSettings: () => void;
  onOpenImport: () => void;
  onOpenFilter: () => void;
  onOpenHolidays: () => void;
  onOpenMoreMenu: () => void;
}

const TAB_TITLES: Record<Exclude<AppTab, 'home'>, string> = {
  classes: 'Lớp học',
  students: 'Thiếu nhi',
  schedule: 'Lịch học',
};

export const AppHeader: React.FC<AppHeaderProps> = ({
  activeTab,
  userAccount,
  onGoHome,
  onOpenAccount,
  onOpenSettings,
  onOpenImport,
  onOpenFilter,
  onOpenHolidays,
  onOpenMoreMenu,
}) => {
  const accountInitials = (userAccount?.displayName || 'TK').trim().slice(0, 2).toUpperCase();

  const headerStyle: React.CSSProperties = {
    background: 'color-mix(in srgb, var(--p-canvas) 90%, transparent)',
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

  // Home page ONLY shows official Xứ Đoàn logo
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
            onClick={onOpenSettings}
            className="header-btn-primary w-9 h-9 flex items-center justify-center cursor-pointer"
            title="Cài đặt"
            aria-label="Cài đặt"
          >
            <GearSix size={20} weight="bold" />
          </button>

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
        </div>
      </header>
    );
  }

  // Other main tabs: Left pure Page Title | Right: Highlighted Primary + More + Account Avatar
  const title = TAB_TITLES[activeTab];

  return (
    <header
      className="sticky top-0 z-20 px-4 py-3 flex items-center justify-between gap-3 backdrop-blur-md"
      style={headerStyle}
    >
      <h1 className="text-xl font-bold tracking-tight clamp-1">{title}</h1>

      <div className="flex items-center gap-1 shrink-0">
        {activeTab === 'classes' && (
          <button
            type="button"
            onClick={onOpenImport}
            className="header-btn-primary w-9 h-9 flex items-center justify-center cursor-pointer"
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
            className="header-btn-primary w-9 h-9 flex items-center justify-center cursor-pointer"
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
            className="header-btn-primary w-9 h-9 flex items-center justify-center cursor-pointer"
            title="Cấu hình ngày nghỉ"
            aria-label="Cấu hình ngày nghỉ"
          >
            <CalendarSlash size={20} weight="bold" />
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

        {accountButton}
      </div>
    </header>
  );
};
