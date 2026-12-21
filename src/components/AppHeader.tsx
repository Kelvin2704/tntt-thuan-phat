import React from 'react';
import { Database, Info, Moon, Sparkle, Sun } from '@phosphor-icons/react';
import { BrandLogo } from './BrandLogo';

interface AppHeaderProps {
  isEmpty: boolean;
  dark: boolean;
  onDemoBtnClick: () => void;
  onToggleTheme: () => void;
  onOpenAbout: () => void;
  onGoHome: () => void;
}

export const AppHeader: React.FC<AppHeaderProps> = ({
  isEmpty,
  dark,
  onDemoBtnClick,
  onToggleTheme,
  onOpenAbout,
  onGoHome,
}) => {
  return (
    <header className="px-4 pt-4 pb-3 flex items-center justify-between gap-3">
      <button
        type="button"
        onClick={onGoHome}
        className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
      >
        <BrandLogo size={42} className="shadow-sm ring-1 ring-black/5 dark:ring-white/10" />
        <div className="min-w-0">
          <div className="font-bold text-base leading-tight truncate">Đoàn TNTT Thuận Phát</div>
          <div className="text-[13.5px] p-muted truncate">Giáo Xứ Thuận Phát · 2026–2027</div>
        </div>
      </button>

      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={onDemoBtnClick}
          className="btn-ghost px-3 py-2 text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          style={
            isEmpty
              ? { background: 'var(--p-brand-soft)', color: 'var(--p-brand-text)' }
              : { background: 'transparent', color: 'var(--p-muted)' }
          }
          title="Nạp hoặc xóa dữ liệu mẫu"
        >
          {isEmpty ? <Sparkle size={16} weight="bold" /> : <Database size={16} weight="regular" />}
          <span>{isEmpty ? 'Dữ liệu mẫu' : 'Dữ liệu'}</span>
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          className="btn-ghost w-10 h-10 flex items-center justify-center cursor-pointer"
          title="Sáng / Tối"
          aria-label="Chuyển giao diện Sáng Tối"
        >
          {dark ? <Sun size={20} weight="regular" /> : <Moon size={20} weight="regular" />}
        </button>

        <button
          type="button"
          onClick={onOpenAbout}
          className="btn-ghost w-10 h-10 flex items-center justify-center cursor-pointer"
          title="Thông tin"
          aria-label="Thông tin nền tảng"
        >
          <Info size={20} weight="regular" />
        </button>
      </div>
    </header>
  );
};
