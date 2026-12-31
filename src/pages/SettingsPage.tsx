import React, { useRef } from 'react';
import {
  CalendarHeart,
  CalendarSlash,
  CaretRight,
  CloudArrowDown,
  CloudArrowUp,
  CloudCheck,
  Database,
  DownloadSimple,
  GoogleLogo,
  Moon,
  Sparkle,
  Sun,
  Trash,
  UploadSimple,
} from '@phosphor-icons/react';
import { BackButton } from '../components/BackButton';
import { BrandLogo } from '../components/BrandLogo';
import type { FontScale, UserAccountProfile } from '../types/parish';

interface SettingsPageProps {
  dark: boolean;
  fontScale: FontScale;
  classCount: number;
  studentCount: number;
  staffCount: number;
  scheduleCount: number;
  holidayCount: number;
  saintFeastCount?: number;
  userAccount: UserAccountProfile | null;
  cloudSyncing: boolean;
  lastSyncedLabel: string | null;
  canManageSystemData?: boolean;
  canManageHolidays?: boolean;
  canPushCloud?: boolean;
  parishName?: string;
  parishLogoUrl?: string;
  onBack: () => void;
  onLongPressBack?: () => void;
  onToggleTheme: () => void;
  onChangeFontScale: (scale: FontScale) => void;
  onOpenHolidays: () => void;
  onOpenSaints: () => void;
  onLoadDemo: () => void;
  onClearAll: () => void;
  onExportBackup: () => void;
  onRestoreBackup: (file: File) => void;
  onSignInGoogle: () => void;
  onPushCloud: () => void;
  onPullCloud: () => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  dark,
  fontScale,
  classCount,
  studentCount,
  staffCount,
  scheduleCount,
  holidayCount,
  saintFeastCount = 0,
  userAccount,
  cloudSyncing,
  lastSyncedLabel,
  canManageSystemData = true,
  canManageHolidays = true,
  canPushCloud = true,
  parishName = 'Đoàn TNTT Thuận Phát',
  parishLogoUrl,
  onBack,
  onLongPressBack,
  onToggleTheme,
  onChangeFontScale,
  onOpenHolidays,
  onOpenSaints,
  onLoadDemo,
  onClearAll,
  onExportBackup,
  onRestoreBackup,
  onSignInGoogle,
  onPushCloud,
  onPullCloud,
}) => {
  const backupInputRef = useRef<HTMLInputElement | null>(null);
  return (
    <div className="page-enter flex-1 flex flex-col pb-12">
      {/* Standardized Subpage Header */}
      <header
        className="sticky top-0 z-20 px-4 py-3 flex items-center justify-between gap-2 backdrop-blur-md"
        style={{
          background: 'var(--p-surface)',
          borderBottom: '1px solid var(--p-divider)',
        }}
      >
        <div className="flex items-center gap-1 min-w-0">
          <BackButton onBack={onBack} onLongPress={onLongPressBack} />
          <h1 className="text-lg font-bold tracking-tight clamp-1">Cài đặt</h1>
        </div>
      </header>

      <div className="px-4 pt-4 space-y-4">
        {/* Section 1: Google Cloud Storage & Sync */}
        <section className="p-surface rounded-[22px] p-4 p-shadow space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold uppercase tracking-wider p-muted">Lưu trữ Google Cloud</h2>
            <span className={`st-pill ${userAccount ? 'st-success' : 'st-info'}`}>
              {userAccount ? 'Đã kết nối' : 'Miễn phí'}
            </span>
          </div>

          {userAccount ? (
            <div className="space-y-3">
              <div className="flex items-center gap-2.5 text-sm">
                <CloudCheck size={20} style={{ color: 'var(--p-success)' }} className="shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="font-semibold clamp-1">{userAccount.email || userAccount.phone}</div>
                  <div className="text-xs p-muted clamp-1">
                    {parishName} {lastSyncedLabel ? `· ${lastSyncedLabel}` : '· Tự động đồng bộ'}
                  </div>
                </div>
              </div>
              <div className={`grid ${canPushCloud ? 'grid-cols-2' : 'grid-cols-1'} gap-2`}>
                {canPushCloud && (
                  <button
                    type="button"
                    disabled={cloudSyncing}
                    onClick={onPushCloud}
                    className="btn-secondary py-2.5 px-3 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <CloudArrowUp size={16} />
                    <span className="clamp-1">{cloudSyncing ? 'Đang lưu...' : 'Đẩy lên Cloud'}</span>
                  </button>
                )}
                <button
                  type="button"
                  disabled={cloudSyncing}
                  onClick={onPullCloud}
                  className="btn-secondary py-2.5 px-3 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <CloudArrowDown size={16} />
                  <span className="clamp-1">Tải mới từ Cloud</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              <p className="text-sm p-muted leading-relaxed clamp-2">
                Đăng nhập Google để lưu toàn bộ lớp học, thiếu nhi và lịch học miễn phí trên Google Cloud.
              </p>
              <button
                type="button"
                onClick={onSignInGoogle}
                className="btn-primary w-full py-2.5 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <GoogleLogo size={17} weight="bold" />
                <span>Đăng nhập Google để đồng bộ</span>
              </button>
            </div>
          )}
        </section>

        {/* Section 2: Data Configuration */}
        <section className="p-surface rounded-[22px] p-4 p-shadow space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wider p-muted">Cấu hình dữ liệu</h2>
            <Database size={16} className="p-muted" />
          </div>

          <div className="grid grid-cols-3 gap-2 text-center py-2 rounded-2xl p-subtle text-xs">
            <div>
              <div className="text-base font-bold tabular-nums">{classCount}</div>
              <div className="p-muted">Lớp học</div>
            </div>
            <div style={{ borderLeft: '1px solid var(--p-divider)', borderRight: '1px solid var(--p-divider)' }}>
              <div className="text-base font-bold tabular-nums">{studentCount}</div>
              <div className="p-muted">Thiếu nhi</div>
            </div>
            <div>
              <div className="text-base font-bold tabular-nums">{staffCount}</div>
              <div className="p-muted">Ban Giáo Lý</div>
            </div>
          </div>

          <div className="text-xs p-muted flex items-center justify-between px-1">
            <span>Lịch học: {scheduleCount} buổi</span>
            <span>Ngày nghỉ: {holidayCount} mục</span>
          </div>

          {canManageSystemData && (
            <div className="space-y-2 pt-1">
              <input
                ref={backupInputRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (file) onRestoreBackup(file);
                }}
              />
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onExportBackup}
                  className="btn-secondary w-full py-2.5 px-3 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <DownloadSimple size={15} weight="bold" />
                  <span>Sao lưu (.json)</span>
                </button>
                <button
                  type="button"
                  onClick={() => backupInputRef.current?.click()}
                  className="btn-secondary w-full py-2.5 px-3 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <UploadSimple size={15} weight="bold" />
                  <span>Khôi phục file</span>
                </button>
              </div>
              <button
                type="button"
                onClick={onLoadDemo}
                className="btn-primary w-full py-2.5 text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Sparkle size={16} weight="bold" />
                <span>Nạp dữ liệu mẫu (23 lớp &amp; Lịch học)</span>
              </button>
              <button
                type="button"
                onClick={onClearAll}
                className="btn-destructive-ghost w-full py-2.5 text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                style={{ background: 'rgba(220,38,38,0.08)', color: '#DC2626' }}
              >
                <Trash size={16} />
                <span>Xóa sạch toàn bộ dữ liệu</span>
              </button>
            </div>
          )}
        </section>

        {/* Section 3: App Preferences & Holiday Config */}
        <section className="p-surface rounded-[22px] p-4 p-shadow p-divider">
          {canManageHolidays && (
            <button
              type="button"
              onClick={onOpenHolidays}
              className="w-full py-3 flex items-center justify-between gap-3 text-left cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <CalendarSlash size={20} style={{ color: 'var(--p-brand-text)' }} className="shrink-0" />
                <div className="min-w-0">
                  <div className="text-[15px] font-semibold clamp-1">Loại ngày nghỉ &amp; Lịch nghỉ</div>
                  <div className="text-xs p-muted clamp-1">Tự động miễn điểm danh vào ngày nghỉ</div>
                </div>
              </div>
              <CaretRight size={16} className="p-muted shrink-0" />
            </button>
          )}

          <button
            type="button"
            onClick={onOpenSaints}
            className="w-full py-3 flex items-center justify-between gap-3 text-left cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <CalendarHeart size={20} style={{ color: 'var(--p-brand-text)' }} className="shrink-0" />
              <div className="min-w-0">
                <div className="text-[15px] font-semibold clamp-1">Tên Thánh &amp; Ngày Bổn Mạng</div>
                <div className="text-xs p-muted clamp-1">
                  {saintFeastCount > 0 ? `${saintFeastCount} Tên Thánh đã cấu hình` : 'Gắn ngày bổn mạng cho từng Tên Thánh'}
                </div>
              </div>
            </div>
            <CaretRight size={16} className="p-muted shrink-0" />
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            className="w-full py-3 flex items-center justify-between gap-3 text-left cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              {dark ? <Sun size={20} className="shrink-0" /> : <Moon size={20} className="shrink-0" />}
              <div className="min-w-0">
                <div className="text-[15px] font-semibold clamp-1">Giao diện hiển thị</div>
                <div className="text-xs p-muted clamp-1">{dark ? 'Chế độ Tối (Dark)' : 'Chế độ Sáng (Light)'}</div>
              </div>
            </div>
            <span className="st-pill st-info shrink-0">{dark ? 'Tối' : 'Sáng'}</span>
          </button>

          {/* Apple-style Font Size (Cỡ chữ) Control */}
          <div className="pt-3.5 pb-1 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="text-[15px] font-semibold">Cỡ chữ hiển thị</div>
              <span className="st-pill st-info shrink-0">
                {fontScale === 'sm' ? 'Nhỏ' : fontScale === 'lg' ? 'Lớn' : 'Vừa'}
              </span>
            </div>

            <div className="rounded-2xl p-3 p-subtle text-center">
              <p className="text-sm leading-relaxed">
                Đoàn TNTT Thuận Phát · Kéo chọn cỡ chữ phù hợp để đọc thoải mái trên điện thoại.
              </p>
            </div>

            <div className="grid grid-cols-3 p-1 rounded-full p-subtle gap-1">
              {(
                [
                  { id: 'sm', label: 'Nhỏ', sampleSize: 13 },
                  { id: 'md', label: 'Vừa', sampleSize: 16 },
                  { id: 'lg', label: 'Lớn', sampleSize: 20 },
                ] as const
              ).map((opt) => {
                const active = fontScale === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeFontScale(opt.id)}
                    className={`py-2 px-2 rounded-full flex items-center justify-center gap-1.5 transition cursor-pointer ${
                      active ? 'p-surface p-shadow font-bold' : 'p-muted font-semibold'
                    }`}
                  >
                    <span style={{ fontSize: opt.sampleSize, lineHeight: 1 }}>A</span>
                    <span className="text-xs">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Section 4: About Xứ Đoàn */}
        <section className="p-surface rounded-[22px] p-4 p-shadow flex items-center gap-3">
          <BrandLogo size={46} src={parishLogoUrl} alt={`Logo ${parishName}`} />
          <div className="min-w-0">
            <div className="text-sm font-bold clamp-1">{parishName}</div>
            <div className="text-xs p-muted clamp-2">
              Liên Đoàn Anrê Phú Yên · TGP Sài Gòn · React + TypeScript + Google Cloud Firestore
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
