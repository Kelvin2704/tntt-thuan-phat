import React from 'react';
import { APP_VERSION } from '../data/constants';
import {
  ArrowSquareOut,
  Books,
  CalendarCheck,
  EnvelopeSimple,
  GoogleLogo,
  QrCode,
  ShieldCheck,
  UsersThree,
  X,
} from '@phosphor-icons/react';
import { BrandLogo } from './BrandLogo';
import { getStandaloneSignInUrl, isEmbeddedWebview } from '../lib/firebase';
import type { IncomingInviteContext } from '../lib/inviteEmail';
import type { ParishTenant } from '../types/parish';
import { ROLE_META } from '../utils/permissions';

interface AuthGateScreenProps {
  parish: ParishTenant;
  authLoading: boolean;
  authInitializing: boolean;
  authNotice: { message: string; showExternalLink?: boolean } | null;
  incomingInvite: IncomingInviteContext | null;
  onSignInGoogle: () => void;
  onDismissIncomingInvite: () => void;
}

const HIGHLIGHTS = [
  {
    icon: QrCode,
    label: 'Điểm danh QR',
    sub: 'Quét thẻ nhanh 1 chạm',
    bg: 'rgba(185, 28, 28, 0.12)',
    fg: '#B91C1C',
  },
  {
    icon: UsersThree,
    label: 'Hồ sơ 360°',
    sub: 'Thiếu nhi & Ban Giáo Lý',
    bg: 'rgba(37, 99, 235, 0.12)',
    fg: '#2563EB',
  },
  {
    icon: CalendarCheck,
    label: 'Lớp & Lịch học',
    sub: 'Theo dõi chuyên cần',
    bg: 'rgba(22, 163, 74, 0.12)',
    fg: '#16A34A',
  },
];

export const AuthGateScreen: React.FC<AuthGateScreenProps> = ({
  parish,
  authLoading,
  authInitializing,
  authNotice,
  incomingInvite,
  onSignInGoogle,
  onDismissIncomingInvite,
}) => {
  const embedded = isEmbeddedWebview();

  if (authInitializing) {
    return (
      <div className="min-h-[100dvh] flex flex-col items-center justify-center px-6 py-10 text-center space-y-4">
        <BrandLogo size={76} className="animate-pulse shadow-md ring-2 ring-black/5" />
        <div className="text-sm font-semibold p-muted">Đang kiểm tra phiên đăng nhập...</div>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] flex flex-col justify-center px-4 py-6 max-w-md mx-auto w-full space-y-3.5">
      {/* Deep-link Invitation Banner */}
      {incomingInvite && (
        <section
          className="rounded-[22px] p-4 p-shadow space-y-2"
          style={{
            background: 'var(--p-brand-soft)',
            border: '1px solid var(--p-divider)',
          }}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2.5 min-w-0">
              <div
                className="w-9 h-9 rounded-full flex items-center justify-center shrink-0"
                style={{ background: 'var(--p-brand)', color: '#FFFFFF' }}
              >
                <EnvelopeSimple size={18} weight="bold" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold" style={{ color: 'var(--p-brand-text)' }}>
                  Lời mời tham gia {parish.name}
                </div>
                <div className="text-xs p-muted mt-0.5 leading-relaxed">
                  {incomingInvite.role
                    ? `Vai trò được cấp: ${ROLE_META[incomingInvite.role].label}. `
                    : ''}
                  {incomingInvite.email ? (
                    <>
                      Đăng nhập Google bằng đúng email{' '}
                      <strong className="font-mono">{incomingInvite.email}</strong> để nhận quyền ngay.
                    </>
                  ) : (
                    'Đăng nhập Google bằng tài khoản đã được mời để kích hoạt quyền ngay.'
                  )}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onDismissIncomingInvite}
              className="btn-ghost w-8 h-8 flex items-center justify-center shrink-0 cursor-pointer"
              aria-label="Đóng thông báo lời mời"
            >
              <X size={15} weight="bold" />
            </button>
          </div>
        </section>
      )}

      {/* Visual Hero & Sign-In Card */}
      <section className="p-surface rounded-[26px] overflow-hidden p-shadow">
        {/* Warm Brand Top Banner */}
        <div
          className="px-5 pt-6 pb-5 text-center space-y-3"
          style={{
            background:
              'linear-gradient(180deg, rgba(185,28,28,0.08) 0%, rgba(185,28,28,0.0) 100%)',
          }}
        >
          <div className="flex justify-center">
            <BrandLogo
              size={80}
              src={parish.logoUrl}
              alt={`Logo ${parish.name}`}
              className="shadow-md ring-4 ring-white/80 dark:ring-white/10"
            />
          </div>
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold p-subtle p-muted">
              <Books size={12} weight="bold" />
              <span>{parish.diocese || 'Tổng Giáo Phận TP.HCM'}</span>
            </div>
            <h1 className="text-xl font-bold tracking-tight">{parish.name}</h1>
            <p className="text-xs p-muted leading-relaxed max-w-xs mx-auto">
              Nền tảng quản lý Thiếu Nhi, Giáo Lý Viên và Điểm danh QR dành cho Xứ Đoàn.
            </p>
          </div>
        </div>

        <div className="px-5 pb-5 space-y-4">
          {/* 3-Column Borderless Feature Highlights (matching Truy cập nhanh) */}
          <div className="grid grid-cols-3 gap-x-2 gap-y-2 py-1">
            {HIGHLIGHTS.map(({ icon: Icon, label, bg, fg }) => (
              <div
                key={label}
                className="flex flex-col items-center justify-start gap-1.5 py-1 text-center"
              >
                <span
                  className="w-11 h-11 rounded-[16px] flex items-center justify-center shrink-0"
                  style={{ background: bg, color: fg }}
                >
                  <Icon size={22} weight="fill" />
                </span>
                <span className="text-[12px] font-semibold leading-tight text-center clamp-2 px-0.5">
                  {label}
                </span>
              </div>
            ))}
          </div>

          {/* Primary Google Sign-In CTA */}
          <div className="space-y-2.5">
            <button
              type="button"
              disabled={authLoading}
              onClick={onSignInGoogle}
              className="btn-primary w-full py-3.5 px-5 text-[15px] font-semibold inline-flex items-center justify-center gap-2.5 cursor-pointer shadow-sm"
            >
              <GoogleLogo size={20} weight="bold" />
              <span>{authLoading ? 'Đang kết nối Google...' : 'Đăng nhập bằng Google'}</span>
            </button>

            {(embedded || authNotice?.showExternalLink) && (
              <a
                href={getStandaloneSignInUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary w-full py-2.5 px-4 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
              >
                <ArrowSquareOut size={16} />
                <span>Mở bằng trình duyệt Safari / Chrome để đăng nhập</span>
              </a>
            )}
          </div>

          {authNotice?.message && (
            <div className="rounded-2xl p-3 text-xs font-medium st-warning text-left leading-relaxed">
              {authNotice.message}
            </div>
          )}

          {/* Compact 3-Step Visual Onboarding Hint */}
          <div
            className="pt-3 space-y-1.5 text-[11.5px] p-muted"
            style={{ borderTop: '1px solid var(--p-divider)' }}
          >
            <div className="flex items-center gap-1.5 font-semibold" style={{ color: 'var(--p-fg)' }}>
              <ShieldCheck size={15} weight="bold" style={{ color: 'var(--p-brand-text)' }} />
              <span>Quy trình truy cập an toàn</span>
            </div>
            <p className="leading-relaxed">
              Nếu email của bạn đã được Ban Điều Hành mời sẵn, hệ thống sẽ tự động mở đúng lớp phụ trách ngay sau khi đăng nhập.
            </p>
          </div>
        </div>
      </section>

      <footer className="text-center text-[11.5px] p-muted pt-1 pb-2">
        © 2026 Bản quyền thuộc về Ban Giáo lý Giáo xứ Thuận Phát ·{' '}
        <span className="font-mono font-semibold">{APP_VERSION}</span>
      </footer>
    </div>
  );
};
