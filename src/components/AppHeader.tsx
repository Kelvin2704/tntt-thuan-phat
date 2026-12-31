import React, { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import {
  Bell,
  Books,
  CalendarBlank,
  CalendarSlash,
  DotsThree,
  GearSix,
  MagnifyingGlass,
  Plus,
  UploadSimple,
  UserCircle,
  X,
} from '@phosphor-icons/react';
import { BrandLogo } from './BrandLogo';
import type { AppTab, UserAccountProfile } from '../types/parish';

interface AppHeaderProps {
  activeTab: AppTab;
  userAccount: UserAccountProfile | null;
  parishName?: string;
  parishLogoUrl?: string;
  notificationCount?: number;
  search?: string;
  canCreateClass?: boolean;
  canBulkImport?: boolean;
  canManageSchedules?: boolean;
  canManageHolidays?: boolean;
  onGoHome: () => void;
  onSearchChange?: (val: string) => void;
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
  userAccount: _userAccount,
  parishName = 'Đoàn TNTT Thuận Phát',
  parishLogoUrl,
  notificationCount = 0,
  search = '',
  canCreateClass = true,
  canBulkImport = true,
  canManageSchedules = true,
  canManageHolidays = true,
  onGoHome,
  onSearchChange,
  onOpenNotifications,
  onOpenImport,
  onOpenHolidays,
  onOpenSettings,
  onPrimaryAdd,
  onOpenMoreMenu,
}) => {
  const [searchOpen, setSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (activeTab !== 'classes') {
      setSearchOpen(false);
    }
  }, [activeTab]);

  const headerStyle: React.CSSProperties = {
    background: 'var(--p-surface)',
    borderBottom: '1px solid var(--p-divider)',
  };

  // Home page: Official Xứ Đoàn logo | Right: Notifications Bell · More (rightmost)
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
          <BrandLogo
            size={36}
            src={parishLogoUrl}
            alt={`Logo ${parishName}`}
            className="shadow-sm ring-1 ring-black/5 dark:ring-white/10"
          />
          <div className="min-w-0">
            <div className="font-bold text-[16px] leading-tight clamp-1">{parishName}</div>
          </div>
        </button>

        <div className="flex items-center gap-1 shrink-0">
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

  // Other main tabs: Left [36px Module Icon + Page Title] | Right: Actions · More (rightmost)
  const title = TAB_TITLES[activeTab];
  const SectionIcon = TAB_ICONS[activeTab];

  return (
    <header
      className="sticky top-0 z-20 px-4 py-3 flex items-center justify-between gap-3 backdrop-blur-md"
      style={headerStyle}
    >
      {searchOpen && activeTab === 'classes' && onSearchChange ? (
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
              placeholder="Tìm tên lớp, ngành hoặc GLV..."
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
            {activeTab === 'classes' && (
              <>
                {onSearchChange && (
                  <button
                    type="button"
                    onClick={() => {
                      flushSync(() => setSearchOpen(true));
                      searchInputRef.current?.focus();
                    }}
                    className="btn-ghost w-9 h-9 relative flex items-center justify-center cursor-pointer"
                    title="Tìm lớp học"
                    aria-label="Tìm lớp học"
                  >
                    <MagnifyingGlass size={20} weight={search ? 'bold' : 'regular'} />
                    {search.trim() && (
                      <span
                        className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full"
                        style={{ background: 'var(--p-brand)' }}
                      />
                    )}
                  </button>
                )}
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
  );
};
