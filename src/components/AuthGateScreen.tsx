import React from 'react';
import {
  ArrowSquareOut,
  EnvelopeSimple,
  GoogleLogo,
  ShieldCheck,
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
    <div className="min-h-[100dvh] flex flex-col justify-center px-4 py-8 max-w-md mx-auto w-full space-y-4">
      {/* Deep-link Invitation Banner */}
      {incomingInvite && (
        <section
          className="rounded-[22px] p-4 p-shadow space-y-2.5"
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
                      <strong className="font-mono">{incomingInvite.email}</strong> để kích hoạt ngay.
                    </>
                  ) : (
                    'Đăng nhập bằng tài khoản Google đã được mời để kích hoạt quyền ngay.'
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

      {/* Main Sign-In Gate Card */}
      <section className="p-surface rounded-[26px] p-6 p-shadow text-center space-y-5">
        <div className="flex justify-center">
          <BrandLogo size={84} className="shadow-md ring-2 ring-black/5 dark:ring-white/10" />
        </div>

        <div className="space-y-1.5">
          <div className="text-xs font-bold uppercase tracking-wider p-muted">
            {parish.diocese || 'Tổng Giáo Phận TP.HCM'}
          </div>
          <h1 className="text-xl font-bold tracking-tight">{parish.name}</h1>
          <p className="text-sm p-muted leading-relaxed">
            Cổng quản lý Thiếu Nhi, Giáo Lý Viên và Điểm danh QR. Vui lòng đăng nhập để truy cập dữ liệu theo phân quyền.
          </p>
        </div>

        <div className="space-y-2.5 pt-1">
          <button
            type="button"
            disabled={authLoading}
            onClick={onSignInGoogle}
            className="btn-primary w-full py-3.5 px-5 text-[15px] font-semibold inline-flex items-center justify-center gap-2.5 cursor-pointer"
          >
            <GoogleLogo size={20} weight="bold" />
            <span>{authLoading ? 'Đang kết nối Google...' : 'Đăng nhập bằng Google'}</span>
          </button>

          {(embedded || authNotice?.showExternalLink) && (
            <a
              href={getStandaloneSignInUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary w-full py-3 px-4 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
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

        <div
          className="pt-3 flex items-center justify-center gap-1.5 text-xs p-muted"
          style={{ borderTop: '1px solid var(--p-divider)' }}
        >
          <ShieldCheck size={15} weight="bold" style={{ color: 'var(--p-brand-text)' }} />
          <span>Bảo mật &amp; Phân quyền dữ liệu theo từng Giáo xứ</span>
        </div>
      </section>
    </div>
  );
};
