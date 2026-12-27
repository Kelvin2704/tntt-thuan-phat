import React from 'react';
import {
  CalendarSlash,
  DotsThree,
  GearSix,
  IdentificationBadge,
  QrCode,
  SlidersHorizontal,
  Sparkle,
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
  onOpenStaff: () => void;
  onOpenFilter: () => void;
  onOpenBatchQr: () => void;
  onOpenHolidays: () => void;
  onQuickGenerateSundays: () => void;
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
  onOpenStaff,
  onOpenFilter,
  onOpenBatchQr,
  onOpenHolidays,
  onQuickGenerateSundays,
  onOpenMoreMenu,
}) => {
  const accountInitials = (userAccount?.displayName || 'TK').trim().slice(0, 2).toUpperCase();

  const headerStyle: React.CSSProperties = {
    background: 'color-mix(in srgb, var(--p-canvas) 90%, transparent)',
    borderBottom: '1px solid var(--p-divider)',
  };

  // Home page ONLY shows the official Xứ Đoàn logo + Account Avatar + Settings + More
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
            onClick={onOpenAccount}
            className="btn-ghost w-9 h-9 flex items-center justify-center cursor-pointer"
            title={userAccount ? `Tài khoản: ${userAccount.displayName}` : 'Tài khoản & Google Cloud'}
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
              <UserCircle size={22} weight="regular" style={{ color: 'var(--p-brand-text)' }} />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="btn-ghost w-9 h-9 flex items-center justify-center cursor-pointer"
            title="Cài đặt"
            aria-label="Cài đặt"
          >
            <GearSix size={20} />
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
        </div>
      </header>
    );
  }

  // Other main tabs: Left pure Page Title + Right 3 icon actions (Primary · Secondary · More)
  const title = TAB_TITLES[activeTab];

  return (
    <header
      className="sticky top-0 z-20 px-4 py-3 flex items-center justify-between gap-3 backdrop-blur-md"
      style={headerStyle}
    >
      <h1 className="text-xl font-bold tracking-tight clamp-1">{title}</h1>

      <div className="flex items-center gap-1 shrink-0">
        {activeTab === 'classes' && (
          <>
            <button
              type="button"
              onClick={onOpenImport}
              className="btn-ghost w-9 h-9 flex items-center justify-center cursor-pointer"
              style={{ color: 'var(--p-brand-text)' }}
              title="Nhập danh sách lớp"
              aria-label="Nhập danh sách lớp"
            >
              <UploadSimple size={20} weight="bold" />
            </button>
            <button
              type="button"
              onClick={onOpenStaff}
              className="btn-ghost w-9 h-9 flex items-center justify-center cursor-pointer"
              title="Ban Giáo Lý · Nhân sự"
              aria-label="Nhân sự"
            >
              <IdentificationBadge size={20} />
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
          </>
        )}

        {activeTab === 'students' && (
          <>
            <button
              type="button"
              onClick={onOpenFilter}
              className="btn-ghost w-9 h-9 flex items-center justify-center cursor-pointer"
              style={{ color: 'var(--p-brand-text)' }}
              title="Lọc & Sắp xếp"
              aria-label="Lọc & Sắp xếp"
            >
              <SlidersHorizontal size={20} weight="bold" />
            </button>
            <button
              type="button"
              onClick={onOpenBatchQr}
              className="btn-ghost w-9 h-9 flex items-center justify-center cursor-pointer"
              title="Tải thẻ QR định danh"
              aria-label="Tải thẻ QR định danh"
            >
              <QrCode size={20} />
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
          </>
        )}

        {activeTab === 'schedule' && (
          <>
            <button
              type="button"
              onClick={onOpenHolidays}
              className="btn-ghost w-9 h-9 flex items-center justify-center cursor-pointer"
              style={{ color: 'var(--p-brand-text)' }}
              title="Cấu hình ngày nghỉ"
              aria-label="Cấu hình ngày nghỉ"
            >
              <CalendarSlash size={20} weight="bold" />
            </button>
            <button
              type="button"
              onClick={onQuickGenerateSundays}
              className="btn-ghost w-9 h-9 flex items-center justify-center cursor-pointer"
              title="Tạo nhanh 4 Chúa Nhật tới"
              aria-label="Tạo nhanh 4 Chúa Nhật tới"
            >
              <Sparkle size={20} />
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
          </>
        )}
      </div>
    </header>
  );
};
