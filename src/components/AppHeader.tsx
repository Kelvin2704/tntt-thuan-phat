import React from 'react';
import {
  CalendarSlash,
  DotsThree,
  GearSix,
  UploadSimple,
} from '@phosphor-icons/react';
import { BrandLogo } from './BrandLogo';
import type { AppTab } from '../types/parish';

interface AppHeaderProps {
  activeTab: AppTab;
  onGoHome: () => void;
  onOpenSettings: () => void;
  onOpenImport: () => void;
  onOpenHolidays: () => void;
  onOpenMoreMenu: () => void;
}

const TAB_TITLES: Record<Exclude<AppTab, 'home'>, string> = {
  classes: 'Lớp học',
  students: 'Thiếu nhi',
  schedule: 'Lịch học',
  account: 'Tài khoản',
};

export const AppHeader: React.FC<AppHeaderProps> = ({
  activeTab,
  onGoHome,
  onOpenSettings,
  onOpenImport,
  onOpenHolidays,
  onOpenMoreMenu,
}) => {
  // Home page ONLY shows the official Xứ Đoàn logo
  if (activeTab === 'home') {
    return (
      <header className="px-4 pt-4 pb-3 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onGoHome}
          className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
        >
          <BrandLogo size={38} className="shadow-sm ring-1 ring-black/5 dark:ring-white/10" />
          <div className="min-w-0">
            <div className="font-bold text-base leading-tight clamp-1">Đoàn TNTT Thuận Phát</div>
          </div>
        </button>

        <div className="flex items-center gap-1 shrink-0">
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

  // All other top-level pages: short Page Title (no logo, no subtext) + max 1-2 right icon actions / More
  const title = TAB_TITLES[activeTab];

  return (
    <header className="px-4 pt-4 pb-3 flex items-center justify-between gap-3">
      <h1 className="text-xl font-bold tracking-tight clamp-1">{title}</h1>

      <div className="flex items-center gap-1 shrink-0">
        {activeTab === 'classes' && (
          <>
            <button
              type="button"
              onClick={onOpenImport}
              className="btn-ghost w-9 h-9 flex items-center justify-center cursor-pointer"
              title="Nhập danh sách lớp"
              aria-label="Nhập danh sách lớp"
            >
              <UploadSimple size={20} />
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
          <button
            type="button"
            onClick={onOpenMoreMenu}
            className="btn-ghost w-9 h-9 flex items-center justify-center cursor-pointer"
            title="Thêm tùy chọn"
            aria-label="Thêm tùy chọn"
          >
            <DotsThree size={22} weight="bold" />
          </button>
        )}

        {activeTab === 'schedule' && (
          <>
            <button
              type="button"
              onClick={onOpenHolidays}
              className="btn-ghost w-9 h-9 flex items-center justify-center cursor-pointer"
              title="Cấu hình ngày nghỉ"
              aria-label="Cấu hình ngày nghỉ"
            >
              <CalendarSlash size={20} />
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

        {activeTab === 'account' && (
          <button
            type="button"
            onClick={onOpenSettings}
            className="btn-ghost w-9 h-9 flex items-center justify-center cursor-pointer"
            title="Cài đặt"
            aria-label="Cài đặt"
          >
            <GearSix size={20} />
          </button>
        )}
      </div>
    </header>
  );
};
