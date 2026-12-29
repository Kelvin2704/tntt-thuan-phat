import React, { useEffect, useMemo, useState } from 'react';
import type { ConfirmationResult } from 'firebase/auth';
import {
  ArrowSquareOut,
  Books,
  CalendarSlash,
  CaretRight,
  CloudCheck,
  DeviceMobile,
  EnvelopeSimple,
  Eye,
  GearSix,
  GoogleLogo,
  IdentificationBadge,
  ShieldCheck,
  SignOut,
  UserCircle,
  X,
} from '@phosphor-icons/react';
import { BackButton } from '../components/BackButton';
import { BottomSheet } from '../components/BottomSheet';
import { ConfirmSheet } from '../components/ConfirmSheet';
import { SearchableSelect } from '../components/SearchableSelect';
import { DIVISIONS, PERSON_TYPES, STUDENT_DIV_CODES } from '../data/constants';
import {
  getStandaloneSignInUrl,
  isEmbeddedWebview,
  sendPhoneOtp,
  verifyPhoneOtp,
} from '../lib/firebase';
import type { IncomingInviteContext } from '../lib/inviteEmail';
import type {
  AccessScopeType,
  EditableParishRole,
  ParishClass,
  ParishTenant,
  Person,
  RolePreviewConfig,
  StudentDivisionCode,
  UserAccountProfile,
} from '../types/parish';
import { getDisplayWithSaint, getInitials } from '../utils/formatters';
import {
  EDITABLE_ROLES,
  formatPhoneLocal,
  ROLE_META,
  type EffectiveAccess,
} from '../utils/permissions';

/* 1. Account Main Tab Page (rendered beneath AppHeader in bottom navigation) */
interface AccountPageProps {
  userAccount: UserAccountProfile | null;
  activeParish: ParishTenant;
  access: EffectiveAccess;
  pendingMemberCount: number;
  rolePreview: RolePreviewConfig;
  incomingInvite?: IncomingInviteContext | null;
  assignedClassIds: string[];
  authLoading: boolean;
  authNotice: { message: string; showExternalLink?: boolean } | null;
  classes: ParishClass[];
  people: Person[];
  onSignInGoogle: () => void;
  onPhoneSignInSuccess: (label: string) => void;
  onSignOut: () => void;
  onDismissIncomingInvite?: () => void;
  onOpenAccountProfile: () => void;
  onOpenAccountClasses: () => void;
  onOpenAccessControl: () => void;
  onUpdateRolePreview: (next: RolePreviewConfig) => void;
  onOpenStaff: () => void;
  onOpenHolidays: () => void;
  onOpenSettings: () => void;
}

export const AccountPage: React.FC<AccountPageProps> = ({
  userAccount,
  activeParish,
  access,
  pendingMemberCount,
  rolePreview,
  incomingInvite,
  assignedClassIds,
  authLoading,
  authNotice,
  classes,
  people,
  onSignInGoogle,
  onPhoneSignInSuccess,
  onSignOut,
  onDismissIncomingInvite,
  onOpenAccountProfile,
  onOpenAccountClasses,
  onOpenAccessControl,
  onUpdateRolePreview,
  onOpenStaff,
  onOpenHolidays,
  onOpenSettings,
}) => {
  const [authTab, setAuthTab] = useState<'google' | 'phone'>('google');
  const [phoneInput, setPhoneInput] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [otpConfirmation, setOtpConfirmation] = useState<ConfirmationResult | null>(null);
  const [phoneBusy, setPhoneBusy] = useState(false);
  const [phoneMsg, setPhoneMsg] = useState<string | null>(null);

  // SuperAdmin Role Preview modal state
  const [previewSheetOpen, setPreviewSheetOpen] = useState(false);
  const [pvRole, setPvRole] = useState<EditableParishRole>(rolePreview.role);
  const [pvScope, setPvScope] = useState<AccessScopeType>(rolePreview.scopeType);
  const [pvDivs, setPvDivs] = useState<StudentDivisionCode[]>(rolePreview.divisionIds);
  const [pvClasses, setPvClasses] = useState<string[]>(rolePreview.classIds);

  const assignedCount = assignedClassIds.filter((id) =>
    classes.some((c) => c.id === id),
  ).length;
  const staffCount = people.filter((p) => PERSON_TYPES[p.personType].isStaff).length;
  const embedded = isEmbeddedWebview();
  const roleMeta = ROLE_META[access.role];

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setPhoneBusy(true);
    setPhoneMsg(null);
    const res = await sendPhoneOtp(phoneInput, 'phone-recaptcha-container');
    setPhoneBusy(false);
    if (res.errorMessage || !res.confirmationResult) {
      setPhoneMsg(res.errorMessage || 'Không thể gửi mã OTP.');
      return;
    }
    setOtpConfirmation(res.confirmationResult);
    setPhoneMsg(`Đã gửi mã OTP 6 số đến ${formatPhoneLocal(res.e164)}.`);
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpConfirmation) return;
    setPhoneBusy(true);
    setPhoneMsg(null);
    const res = await verifyPhoneOtp(otpConfirmation, otpInput);
    setPhoneBusy(false);
    if (res.errorMessage || !res.user) {
      setPhoneMsg(res.errorMessage || 'Mã OTP chưa đúng.');
      return;
    }
    setOtpConfirmation(null);
    setOtpInput('');
    onPhoneSignInSuccess(formatPhoneLocal(res.user.phoneNumber || phoneInput));
  };

  const openPreviewSheet = () => {
    setPvRole(rolePreview.role);
    setPvScope(rolePreview.scopeType);
    setPvDivs(rolePreview.divisionIds.length > 0 ? rolePreview.divisionIds : ['NGHIA_SI']);
    setPvClasses(
      rolePreview.classIds.length > 0
        ? rolePreview.classIds
        : classes.slice(0, 1).map((c) => c.id),
    );
    setPreviewSheetOpen(true);
  };

  const applyRolePreview = () => {
    const resolvedScope: AccessScopeType = pvRole === 'ADMIN' ? 'ALL' : pvScope;
    onUpdateRolePreview({
      enabled: true,
      role: pvRole,
      scopeType: resolvedScope,
      divisionIds: resolvedScope === 'DIVISIONS' ? pvDivs : [],
      classIds: resolvedScope === 'CLASSES' ? pvClasses : [],
    });
    setPreviewSheetOpen(false);
  };

  const canOpenAccessPage =
    access.isSuperAdmin || access.can('manageMembers') || access.can('managePermissionMatrix');

  return (
    <div className="page-enter flex-1 flex flex-col pb-28">
      <div id="phone-recaptcha-container" />

      <div className="px-4 pt-4 space-y-4">
        {/* Deep-link Invitation Welcome Banner */}
        {!userAccount && incomingInvite && (
          <section
            className="rounded-[22px] p-4 p-shadow space-y-3"
            style={{
              background: 'var(--p-brand-soft)',
              border: '1px solid var(--p-divider)',
            }}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2.5 min-w-0">
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
                  style={{ background: 'var(--p-brand)', color: '#FFFFFF' }}
                >
                  <EnvelopeSimple size={20} weight="bold" />
                </div>
                <div className="min-w-0">
                  <div className="text-[15px] font-bold" style={{ color: 'var(--p-brand-text)' }}>
                    Lời mời tham gia {activeParish.name}
                  </div>
                  <div className="text-xs p-muted mt-0.5 leading-relaxed">
                    {incomingInvite.role
                      ? `Bạn được mời với vai trò ${ROLE_META[incomingInvite.role].label}. `
                      : ''}
                    {incomingInvite.email ? (
                      <>
                        Hãy đăng nhập Google bằng đúng email{' '}
                        <strong className="font-mono">{incomingInvite.email}</strong> để nhận
                        quyền ngay lập tức.
                      </>
                    ) : (
                      'Hãy đăng nhập bằng tài khoản Google hoặc Số điện thoại đã được mời để nhận quyền ngay.'
                    )}
                  </div>
                </div>
              </div>
              {onDismissIncomingInvite && (
                <button
                  type="button"
                  onClick={onDismissIncomingInvite}
                  className="btn-ghost w-8 h-8 flex items-center justify-center shrink-0 cursor-pointer"
                  aria-label="Đóng thông báo lời mời"
                >
                  <X size={16} weight="bold" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={onSignInGoogle}
              disabled={authLoading}
              className="btn-primary w-full py-2.5 px-4 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <GoogleLogo size={17} weight="bold" />
              <span>{authLoading ? 'Đang kết nối...' : 'Đăng nhập Google & Nhận quyền ngay'}</span>
            </button>
          </section>
        )}

        {/* Account & Sign-in Hero Card (Google + Phone OTP) */}
        <section className="p-surface rounded-[22px] p-4 p-shadow space-y-3.5">
          {userAccount ? (
            <>
              <div className="flex items-center gap-3.5">
                {userAccount.photoURL ? (
                  <img
                    src={userAccount.photoURL}
                    alt={userAccount.displayName}
                    className="w-14 h-14 rounded-full object-cover shrink-0 ring-2 ring-black/5"
                  />
                ) : (
                  <div
                    className="w-14 h-14 rounded-full flex items-center justify-center font-bold text-lg shrink-0"
                    style={{ background: 'var(--p-brand-soft)', color: 'var(--p-brand-text)' }}
                  >
                    {(userAccount.displayName || 'U').slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1 space-y-0.5">
                  {userAccount.saintName && (
                    <div className="text-xs p-muted clamp-1">{userAccount.saintName}</div>
                  )}
                  <div className="text-base font-bold clamp-1">{userAccount.displayName}</div>
                  <div className="text-xs p-muted clamp-1">
                    {userAccount.email || formatPhoneLocal(userAccount.phone)}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className={`st-pill ${roleMeta.pillClass}`}>{roleMeta.shortLabel}</span>
                    <span className="st-pill st-success inline-flex items-center gap-1">
                      <CloudCheck size={12} weight="bold" /> {activeParish.name}
                    </span>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div
                  className="w-12 h-12 rounded-full flex items-center justify-center shrink-0"
                  style={{ background: 'var(--p-brand-soft)', color: 'var(--p-brand-text)' }}
                >
                  {authTab === 'google' ? (
                    <GoogleLogo size={24} weight="bold" />
                  ) : (
                    <DeviceMobile size={24} weight="bold" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-base font-bold clamp-1">Đăng nhập {activeParish.name}</div>
                  <div className="text-xs p-muted clamp-2">
                    Hỗ trợ đăng nhập Google hoặc Số điện thoại (OTP) đồng bộ dữ liệu chung theo phân quyền.
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 p-1 rounded-full p-subtle gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('google');
                    setPhoneMsg(null);
                  }}
                  className={`py-2 rounded-full text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                    authTab === 'google' ? 'p-surface p-shadow' : 'p-muted'
                  }`}
                >
                  <GoogleLogo size={14} weight="bold" /> Google
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('phone');
                    setPhoneMsg(null);
                  }}
                  className={`py-2 rounded-full text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                    authTab === 'phone' ? 'p-surface p-shadow' : 'p-muted'
                  }`}
                >
                  <DeviceMobile size={14} weight="bold" /> Số điện thoại
                </button>
              </div>

              {authTab === 'google' ? (
                <>
                  <button
                    type="button"
                    disabled={authLoading}
                    onClick={onSignInGoogle}
                    className="btn-primary w-full py-3 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <GoogleLogo size={18} weight="bold" />
                    <span>{authLoading ? 'Đang kết nối Google...' : 'Đăng nhập bằng Google'}</span>
                  </button>

                  {(embedded || authNotice?.showExternalLink) && (
                    <a
                      href={getStandaloneSignInUrl()}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-secondary w-full py-2.5 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                    >
                      <ArrowSquareOut size={15} />
                      <span>Mở trên trình duyệt để đăng nhập Google</span>
                    </a>
                  )}
                </>
              ) : !otpConfirmation ? (
                <form onSubmit={handleSendOtp} className="space-y-2.5">
                  <input
                    type="tel"
                    required
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    placeholder="Nhập SĐT Việt Nam (VD: 0901234567)"
                    className="p-input font-mono"
                  />
                  <button
                    type="submit"
                    disabled={phoneBusy}
                    className="btn-primary w-full py-3 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <DeviceMobile size={18} weight="bold" />
                    <span>{phoneBusy ? 'Đang gửi mã OTP...' : 'Nhận mã OTP qua SMS'}</span>
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyOtp} className="space-y-2.5">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={otpInput}
                    onChange={(e) => setOtpInput(e.target.value)}
                    placeholder="Nhập 6 chữ số mã OTP"
                    className="p-input font-mono text-center tracking-widest text-base"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setOtpConfirmation(null);
                        setOtpInput('');
                        setPhoneMsg(null);
                      }}
                      className="btn-ghost w-full py-2.5 text-sm font-semibold cursor-pointer"
                    >
                      Đổi SĐT
                    </button>
                    <button
                      type="submit"
                      disabled={phoneBusy}
                      className="btn-primary w-full py-2.5 text-sm font-semibold cursor-pointer"
                    >
                      {phoneBusy ? 'Đang xác thực...' : 'Xác nhận OTP'}
                    </button>
                  </div>
                </form>
              )}

              {phoneMsg && (
                <div
                  className="rounded-2xl p-3 text-xs leading-relaxed"
                  style={{ background: 'var(--p-brand-soft)', color: 'var(--p-brand-text)' }}
                >
                  {phoneMsg}
                </div>
              )}
            </div>
          )}

          {authNotice && (
            <div
              className="rounded-2xl p-3 text-xs leading-relaxed"
              style={{ background: 'var(--p-brand-soft)', color: 'var(--p-brand-text)' }}
            >
              {authNotice.message}
            </div>
          )}
        </section>

        {/* Account Subpages Menu */}
        <section className="p-surface rounded-[22px] p-2 p-shadow p-divider">
          <button
            type="button"
            onClick={onOpenAccountProfile}
            className="list-row w-full px-3 py-3.5 rounded-2xl flex items-center justify-between gap-3 text-left cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <UserCircle size={22} style={{ color: 'var(--p-brand-text)' }} className="shrink-0" />
              <div className="min-w-0">
                <div className="text-[15px] font-semibold clamp-1">Chi tiết thông tin tài khoản</div>
                <div className="text-xs p-muted clamp-1">
                  {userAccount?.roleTitle || 'Tên Thánh, chức vụ, SĐT & liên kết Ban Giáo Lý'}
                </div>
              </div>
            </div>
            <CaretRight size={16} className="p-muted shrink-0" />
          </button>

          <button
            type="button"
            onClick={onOpenAccountClasses}
            className="list-row w-full px-3 py-3.5 rounded-2xl flex items-center justify-between gap-3 text-left cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <Books size={22} style={{ color: 'var(--p-brand-text)' }} className="shrink-0" />
              <div className="min-w-0">
                <div className="text-[15px] font-semibold clamp-1">Lớp đang phụ trách</div>
                <div className="text-xs p-muted clamp-1">
                  {assignedCount > 0 ? `Đang phụ trách ${assignedCount} lớp` : 'Xem các lớp bạn phụ trách'}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {assignedCount > 0 && <span className="st-pill st-info">{assignedCount}</span>}
              <CaretRight size={16} className="p-muted" />
            </div>
          </button>
        </section>

        {/* RBAC & SuperAdmin Hub */}
        {(canOpenAccessPage || access.isSuperAdmin) && (
          <section className="p-surface rounded-[22px] p-2 p-shadow p-divider">
            {canOpenAccessPage && (
              <button
                type="button"
                onClick={onOpenAccessControl}
                className="list-row w-full px-3 py-3.5 rounded-2xl flex items-center justify-between gap-3 text-left cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <ShieldCheck size={22} style={{ color: 'var(--p-brand-text)' }} className="shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[15px] font-semibold clamp-1">
                      Phân quyền, Ma trận &amp; Giáo xứ
                    </div>
                    <div className="text-xs p-muted clamp-1">
                      {access.isSuperAdmin
                        ? 'Permission Matrix, duyệt tài khoản & đa Giáo xứ'
                        : 'Duyệt thành viên, mời Email/SĐT & gán phạm vi lớp'}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {pendingMemberCount > 0 && (
                    <span className="st-pill st-warning">{pendingMemberCount} chờ duyệt</span>
                  )}
                  <CaretRight size={16} className="p-muted" />
                </div>
              </button>
            )}

            {access.isSuperAdmin && (
              <button
                type="button"
                onClick={openPreviewSheet}
                className="list-row w-full px-3 py-3.5 rounded-2xl flex items-center justify-between gap-3 text-left cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Eye size={21} className="p-muted shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[15px] font-semibold clamp-1">Xem thử theo vai trò</div>
                    <div className="text-xs p-muted clamp-1">
                      {access.isPreviewing
                        ? `Đang giả lập: ${ROLE_META[access.role].shortLabel}`
                        : 'Kiểm tra giao diện của Giám sát, Ngành trưởng, GLV'}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {access.isPreviewing && <span className="st-pill st-warning">Đang bật</span>}
                  <CaretRight size={16} className="p-muted" />
                </div>
              </button>
            )}
          </section>
        )}

        {/* Management Shortcuts */}
        <section className="p-surface rounded-[22px] p-2 p-shadow p-divider">
          {access.can('viewStaff') && (
            <button
              type="button"
              onClick={onOpenStaff}
              className="list-row w-full px-3 py-3.5 rounded-2xl flex items-center justify-between gap-3 text-left cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <IdentificationBadge size={21} className="p-muted shrink-0" />
                <div className="min-w-0">
                  <div className="text-[15px] font-semibold clamp-1">Ban Giáo Lý</div>
                  <div className="text-xs p-muted clamp-1">
                    Cha xứ, quý Sơ, Thầy &amp; Huynh Trưởng ({staffCount})
                  </div>
                </div>
              </div>
              <CaretRight size={16} className="p-muted shrink-0" />
            </button>
          )}

          {access.can('manageHolidays') && (
            <button
              type="button"
              onClick={onOpenHolidays}
              className="list-row w-full px-3 py-3.5 rounded-2xl flex items-center justify-between gap-3 text-left cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <CalendarSlash size={21} className="p-muted shrink-0" />
                <div className="min-w-0">
                  <div className="text-[15px] font-semibold clamp-1">Cấu hình ngày nghỉ</div>
                  <div className="text-xs p-muted clamp-1">Loại ngày nghỉ &amp; miễn điểm danh</div>
                </div>
              </div>
              <CaretRight size={16} className="p-muted shrink-0" />
            </button>
          )}

          <button
            type="button"
            onClick={onOpenSettings}
            className="list-row w-full px-3 py-3.5 rounded-2xl flex items-center justify-between gap-3 text-left cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <GearSix size={21} className="p-muted shrink-0" />
              <div className="min-w-0">
                <div className="text-[15px] font-semibold clamp-1">Cài đặt &amp; Giao diện</div>
                <div className="text-xs p-muted clamp-1">Cỡ chữ, chế độ tối, dữ liệu &amp; đồng bộ Cloud</div>
              </div>
            </div>
            <CaretRight size={16} className="p-muted shrink-0" />
          </button>
        </section>

        {userAccount && (
          <div className="flex justify-center pt-1">
            <button
              type="button"
              onClick={onSignOut}
              className="btn-destructive-ghost px-4 py-2 text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <SignOut size={16} /> Đăng xuất tài khoản
            </button>
          </div>
        )}
      </div>

      {/* SuperAdmin Role Preview BottomSheet */}
      <BottomSheet
        open={previewSheetOpen}
        onClose={() => setPreviewSheetOpen(false)}
        title="Xem thử theo vai trò"
        subtitle="Kiểm thử phạm vi hiển thị & nút chức năng ngay trên máy này"
        footer={
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setPreviewSheetOpen(false)}
                className="btn-ghost w-full py-3 text-[15px] font-semibold cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="button"
                onClick={applyRolePreview}
                className="btn-primary w-full py-3 text-[15px] font-semibold cursor-pointer"
              >
                Bật chế độ xem thử
              </button>
            </div>
            {rolePreview.enabled && (
              <button
                type="button"
                onClick={() => {
                  onUpdateRolePreview({ ...rolePreview, enabled: false });
                  setPreviewSheetOpen(false);
                }}
                className="btn-secondary w-full py-2.5 text-sm font-semibold cursor-pointer"
              >
                Quay lại quyền SuperAdmin
              </button>
            )}
          </div>
        }
      >
        <div className="space-y-4 text-sm pb-2">
          <div>
            <label className="block p-muted mb-1.5">Chọn vai trò muốn giả lập</label>
            <select
              value={pvRole}
              onChange={(e) => {
                const next = e.target.value as EditableParishRole;
                setPvRole(next);
                setPvScope(ROLE_META[next].defaultScope);
              }}
              className="p-input"
            >
              {EDITABLE_ROLES.map((r) => (
                <option key={r} value={r}>
                  {ROLE_META[r].label}
                </option>
              ))}
            </select>
            <p className="text-xs p-muted mt-1">{ROLE_META[pvRole].desc}</p>
          </div>

          {pvRole !== 'ADMIN' && (
            <div>
              <label className="block p-muted mb-1.5">Phạm vi giả lập</label>
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-full p-subtle">
                {(
                  [
                    { v: 'ALL', label: 'Toàn đoàn' },
                    { v: 'DIVISIONS', label: 'Theo Ngành' },
                    { v: 'CLASSES', label: 'Theo Lớp' },
                  ] as const
                ).map((sc) => (
                  <button
                    key={sc.v}
                    type="button"
                    onClick={() => setPvScope(sc.v)}
                    className={`py-2 rounded-full text-xs font-semibold cursor-pointer ${
                      pvScope === sc.v ? 'p-surface p-shadow' : 'p-muted'
                    }`}
                  >
                    {sc.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {pvRole !== 'ADMIN' && pvScope === 'DIVISIONS' && (
            <div>
              <label className="block p-muted mb-1.5">Ngành giả lập</label>
              <SearchableSelect
                mode="multi"
                values={pvDivs}
                onChange={(vals) => setPvDivs(vals as StudentDivisionCode[])}
                options={STUDENT_DIV_CODES.map((code) => ({
                  value: code,
                  label: DIVISIONS[code].shortName,
                  avatarText: DIVISIONS[code].abbr,
                  divClass: `div-${code}`,
                }))}
                sheetTitle="Chọn Ngành giả lập"
                placeholder="Chọn 1 hoặc nhiều Ngành..."
              />
            </div>
          )}

          {pvRole !== 'ADMIN' && pvScope === 'CLASSES' && (
            <div>
              <label className="block p-muted mb-1.5">Lớp giả lập (GLV chỉ thấy các lớp này)</label>
              <SearchableSelect
                mode="multi"
                values={pvClasses}
                onChange={setPvClasses}
                options={classes.map((c) => ({
                  value: c.id,
                  label: c.name,
                  subtitle: DIVISIONS[c.division].shortName,
                  avatarText: c.short,
                  divClass: `div-${c.division}`,
                  group: c.division,
                }))}
                groupFilters={[
                  { value: 'ALL', label: 'Tất cả 5 ngành' },
                  ...STUDENT_DIV_CODES.map((code) => ({
                    value: code,
                    label: DIVISIONS[code].shortName,
                  })),
                ]}
                sheetTitle="Chọn Lớp giả lập"
                placeholder="Chọn 1 hoặc nhiều lớp..."
              />
            </div>
          )}
        </div>
      </BottomSheet>
    </div>
  );
};

/* 2. Subpage: Chi tiết thông tin tài khoản */
interface AccountProfileSubpageProps {
  userAccount: UserAccountProfile | null;
  localProfile: Partial<UserAccountProfile>;
  people: Person[];
  onBack: () => void;
  onLongPressBack?: () => void;
  onSignInGoogle: () => void;
  onSaveProfile: (patch: Partial<UserAccountProfile>) => void;
}

export const AccountProfileSubpage: React.FC<AccountProfileSubpageProps> = ({
  userAccount,
  localProfile,
  people,
  onBack,
  onLongPressBack,
  onSignInGoogle,
  onSaveProfile,
}) => {
  const source = userAccount || localProfile;
  const [displayName, setDisplayName] = useState(source.displayName || '');
  const [saintName, setSaintName] = useState(source.saintName || '');
  const [roleTitle, setRoleTitle] = useState(source.roleTitle || '');
  const [phone, setPhone] = useState(source.phone || '');
  const [dob, setDob] = useState(source.dob || '');
  const [address, setAddress] = useState(source.address || '');
  const [activeFrom, setActiveFrom] = useState(source.activeFrom || '');
  const [linkedStaffId, setLinkedStaffId] = useState(source.linkedStaffId || '');
  const [confirmSaveOpen, setConfirmSaveOpen] = useState(false);
  const [confirmExitOpen, setConfirmExitOpen] = useState(false);

  const staffList = useMemo(
    () => people.filter((p) => PERSON_TYPES[p.personType].isStaff),
    [people],
  );
  const staffOptions = useMemo(
    () =>
      staffList.map((st) => ({
        value: st.id,
        label: getDisplayWithSaint(st),
        subtitle: `${PERSON_TYPES[st.personType].label} · ${st.userId}`,
        avatarText: getInitials(st),
        divClass: `div-${st.division}`,
        keywords: `${st.userId} ${st.roleTitle || ''}`,
      })),
    [staffList],
  );

  const initials = (displayName || source.displayName || 'TK').trim().slice(0, 2).toUpperCase();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 56);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setDisplayName(source.displayName || '');
    setSaintName(source.saintName || '');
    setRoleTitle(source.roleTitle || '');
    setPhone(source.phone || '');
    setDob(source.dob || '');
    setAddress(source.address || '');
    setActiveFrom(source.activeFrom || '');
    setLinkedStaffId(source.linkedStaffId || '');
  }, [
    source.displayName,
    source.saintName,
    source.roleTitle,
    source.phone,
    source.dob,
    source.address,
    source.activeFrom,
    source.linkedStaffId,
  ]);

  const isDirty =
    displayName.trim() !== (source.displayName || '').trim() ||
    saintName.trim() !== (source.saintName || '').trim() ||
    roleTitle.trim() !== (source.roleTitle || '').trim() ||
    phone.trim() !== (source.phone || '').trim() ||
    dob.trim() !== (source.dob || '').trim() ||
    address.trim() !== (source.address || '').trim() ||
    activeFrom.trim() !== (source.activeFrom || '').trim() ||
    linkedStaffId !== (source.linkedStaffId || '');

  const commitSave = () => {
    setConfirmSaveOpen(false);
    setConfirmExitOpen(false);
    onSaveProfile({
      displayName: displayName.trim(),
      saintName: saintName.trim(),
      roleTitle: roleTitle.trim(),
      phone: phone.trim(),
      dob: dob.trim(),
      address: address.trim(),
      activeFrom: activeFrom.trim(),
      linkedStaffId,
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isDirty) {
      commitSave();
      return;
    }
    setConfirmSaveOpen(true);
  };

  const handleBackTap = () => {
    if (isDirty) setConfirmExitOpen(true);
    else onBack();
  };

  return (
    <div className="page-enter flex-1 flex flex-col pb-12">
      {/* Scroll-Morphing User Header */}
      <header
        className="sticky top-0 z-20 px-4 py-2.5 flex items-center justify-between gap-2 backdrop-blur-md"
        style={{
          background: 'var(--p-surface)',
          borderBottom: '1px solid var(--p-divider)',
        }}
      >
        <div className="flex items-center gap-1 min-w-0 flex-1">
          <BackButton
            onBack={handleBackTap}
            onLongPress={isDirty ? () => setConfirmExitOpen(true) : onLongPressBack}
          />

          <div className="relative h-9 flex-1 min-w-0 overflow-hidden">
            <div
              className={`absolute inset-0 flex items-center transition-all duration-300 ${
                scrolled ? '-translate-y-2 opacity-0 pointer-events-none' : 'translate-y-0 opacity-100'
              }`}
            >
              <span className="text-lg font-bold tracking-tight clamp-1">Thông tin tài khoản</span>
            </div>

            <div
              className={`absolute inset-0 flex items-center gap-2 transition-all duration-300 ${
                scrolled ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0 pointer-events-none'
              }`}
            >
              {userAccount?.photoURL ? (
                <img
                  src={userAccount.photoURL}
                  alt={displayName || 'Tài khoản'}
                  className="w-8 h-8 rounded-full object-cover shrink-0 ring-1 ring-black/10"
                />
              ) : (
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-[11px] shrink-0"
                  style={{ background: 'var(--p-brand-soft)', color: 'var(--p-brand-text)' }}
                >
                  {initials}
                </div>
              )}
              <div className="min-w-0 flex-1">
                {saintName && <div className="text-[11px] p-muted leading-tight clamp-1">{saintName}</div>}
                <div className="text-[14.5px] font-bold tracking-tight leading-tight clamp-1">
                  {displayName || 'Thông tin tài khoản'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="px-4 pt-4 space-y-4">
        {!userAccount && (
          <section className="p-surface rounded-[20px] p-4 p-shadow flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-sm font-bold clamp-1">Chưa đăng nhập Google</div>
              <div className="text-xs p-muted clamp-1">Đăng nhập để lưu hồ sơ lên Google Cloud</div>
            </div>
            <button
              type="button"
              onClick={onSignInGoogle}
              className="btn-primary px-3.5 py-2 text-xs font-semibold shrink-0 cursor-pointer"
            >
              Đăng nhập
            </button>
          </section>
        )}

        <form onSubmit={handleSubmit} className="p-surface rounded-[22px] p-4 p-shadow space-y-3.5 text-sm">
          {userAccount && (
            <div className="pb-2.5 flex items-center gap-3" style={{ borderBottom: '1px solid var(--p-divider)' }}>
              {userAccount.photoURL ? (
                <img
                  src={userAccount.photoURL}
                  alt={userAccount.displayName}
                  className="w-11 h-11 rounded-full object-cover shrink-0 ring-1 ring-black/10"
                />
              ) : (
                <div
                  className="w-11 h-11 rounded-full flex items-center justify-center font-bold text-sm shrink-0"
                  style={{ background: 'var(--p-brand-soft)', color: 'var(--p-brand-text)' }}
                >
                  {initials}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="text-xs p-muted">Tài khoản Google (đồng bộ tự động)</div>
                <div className="text-[14.5px] font-semibold mt-0.5 clamp-1">{userAccount.email}</div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block p-muted mb-1">Tên Thánh</label>
              <input value={saintName} onChange={(e) => setSaintName(e.target.value)} placeholder="Giuse, Maria..." className="p-input" />
            </div>
            <div>
              <label className="block p-muted mb-1">Ngày sinh</label>
              <input value={dob} onChange={(e) => setDob(e.target.value)} placeholder="DD/MM/YYYY" className="p-input" />
            </div>
          </div>

          <div>
            <label className="block p-muted mb-1">Họ &amp; Tên hiển thị *</label>
            <input required value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="Nguyễn Minh Khang" className="p-input" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block p-muted mb-1">Chức vụ / Vai trò</label>
              <input value={roleTitle} onChange={(e) => setRoleTitle(e.target.value)} placeholder="Huynh Trưởng / GLV" className="p-input" />
            </div>
            <div>
              <label className="block p-muted mb-1">Phục vụ từ</label>
              <input value={activeFrom} onChange={(e) => setActiveFrom(e.target.value)} placeholder="09/2023" className="p-input" />
            </div>
          </div>

          <div>
            <label className="block p-muted mb-1">Số điện thoại</label>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="090xxxxxxx" className="p-input font-mono" />
          </div>

          <div>
            <label className="block p-muted mb-1">Địa chỉ liên hệ</label>
            <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Số nhà, đường, phường..." className="p-input" />
          </div>

          {staffOptions.length > 0 && (
            <div>
              <label className="block p-muted mb-1">Liên kết hồ sơ Ban Giáo Lý (tùy chọn)</label>
              <SearchableSelect
                mode="single"
                value={linkedStaffId}
                onChange={setLinkedStaffId}
                options={staffOptions}
                sheetTitle="Chọn hồ sơ Ban Giáo Lý"
                allowClear
                clearLabel="Tự động đồng bộ từ tài khoản này"
                placeholder="Chọn hồ sơ Ban Giáo Lý để liên kết..."
              />
            </div>
          )}

          <button
            type="submit"
            className={`btn-primary w-full py-3 text-[15px] font-semibold cursor-pointer mt-2 ${
              !isDirty ? 'opacity-80' : ''
            }`}
          >
            {isDirty ? 'Lưu thông tin tài khoản' : 'Đã lưu thông tin'}
          </button>
        </form>
      </div>

      <ConfirmSheet
        open={confirmSaveOpen}
        onClose={() => setConfirmSaveOpen(false)}
        variant="primary"
        title="Xác nhận cập nhật tài khoản?"
        description="Thông tin bổ sung (Tên Thánh, chức vụ, SĐT, địa chỉ...) sẽ được lưu và đồng bộ vào hồ sơ giáo lý viên phụ trách của bạn."
        confirmLabel="Xác nhận lưu"
        onConfirm={commitSave}
      />

      <ConfirmSheet
        open={confirmExitOpen}
        onClose={() => setConfirmExitOpen(false)}
        variant="unsaved"
        title="Bạn có thay đổi chưa lưu"
        description="Thông tin tài khoản bạn vừa chỉnh sửa chưa được lưu lại. Bạn muốn lưu trước khi rời trang?"
        onConfirm={() => {
          commitSave();
          onBack();
        }}
        onDiscard={() => {
          setConfirmExitOpen(false);
          onBack();
        }}
      />
    </div>
  );
};

/* 3. Subpage: Lớp đang phụ trách (Explicit Save + Live Sync to Class Staff Roster!) */
interface AccountClassesSubpageProps {
  assignedClassIds: string[];
  isRosterSynced?: boolean;
  canSelfAssignClasses?: boolean;
  classes: ParishClass[];
  people: Person[];
  onBack: () => void;
  onLongPressBack?: () => void;
  onSaveAssignedClasses: (nextClassIds: string[]) => void;
  onOpenClassDetail: (classId: string) => void;
}

export const AccountClassesSubpage: React.FC<AccountClassesSubpageProps> = ({
  assignedClassIds,
  isRosterSynced = true,
  canSelfAssignClasses = true,
  classes,
  people,
  onBack,
  onLongPressBack,
  onSaveAssignedClasses,
  onOpenClassDetail,
}) => {
  const [draftIds, setDraftIds] = useState<string[]>(assignedClassIds);
  const [confirmSaveOpen, setConfirmSaveOpen] = useState(false);
  const [confirmExitOpen, setConfirmExitOpen] = useState(false);
  const [pendingOpenClassId, setPendingOpenClassId] = useState<string | null>(null);

  useEffect(() => {
    setDraftIds(assignedClassIds);
  }, [assignedClassIds]);

  const students = people.filter((p) => !PERSON_TYPES[p.personType].isStaff);
  const savedSet = useMemo(() => new Set(assignedClassIds), [assignedClassIds]);

  const isDirty = useMemo(() => {
    if (!canSelfAssignClasses) return false;
    if (draftIds.length !== assignedClassIds.length) return true;
    return draftIds.some((id) => !savedSet.has(id));
  }, [canSelfAssignClasses, draftIds, assignedClassIds, savedSet]);

  const needsSave = canSelfAssignClasses && (isDirty || !isRosterSynced);

  const assignedClasses = useMemo(
    () => classes.filter((c) => draftIds.includes(c.id)),
    [classes, draftIds],
  );

  const commitSave = () => {
    setConfirmSaveOpen(false);
    setConfirmExitOpen(false);
    onSaveAssignedClasses(draftIds);
  };

  const handleBackTap = () => {
    if (isDirty) {
      setPendingOpenClassId(null);
      setConfirmExitOpen(true);
    } else {
      onBack();
    }
  };

  const handleOpenClassRow = (classId: string) => {
    if (needsSave) {
      setPendingOpenClassId(classId);
      setConfirmExitOpen(true);
    } else {
      onOpenClassDetail(classId);
    }
  };

  return (
    <div className="page-enter flex-1 flex flex-col pb-24">
      <header
        className="sticky top-0 z-20 px-4 py-3 flex items-center justify-between gap-2 backdrop-blur-md"
        style={{
          background: 'var(--p-surface)',
          borderBottom: '1px solid var(--p-divider)',
        }}
      >
        <div className="flex items-center gap-1 min-w-0">
          <BackButton
            onBack={handleBackTap}
            onLongPress={isDirty ? () => setConfirmExitOpen(true) : onLongPressBack}
          />
          <h1 className="text-lg font-bold tracking-tight clamp-1">Lớp đang phụ trách</h1>
        </div>
        {needsSave && (
          <button
            type="button"
            onClick={() => setConfirmSaveOpen(true)}
            className="btn-primary px-3.5 py-1.5 text-xs font-bold shrink-0 cursor-pointer"
          >
            Lưu ({draftIds.length})
          </button>
        )}
      </header>

      <div className="px-4 pt-4 space-y-4">
        {/* Quick Access to Assigned Classes */}
        <section className="p-surface rounded-[22px] p-4 p-shadow space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold uppercase tracking-wider p-muted">Lớp bạn phụ trách</h2>
            <span className={`st-pill ${needsSave ? 'st-warning' : 'st-info'} shrink-0`}>
              {assignedClasses.length} lớp{needsSave ? ' · Chưa lưu' : ''}
            </span>
          </div>
          {assignedClasses.length === 0 ? (
            <p className="text-sm p-muted">
              {canSelfAssignClasses
                ? 'Chưa chọn lớp nào. Hãy tìm và chọn các lớp bên dưới rồi bấm Lưu phân công lớp để tự động gắn tên bạn vào danh sách GLV phụ trách.'
                : 'Tài khoản của bạn chưa được phân công lớp nào. Vui lòng liên hệ Ban Điều Hành hoặc Ngành trưởng để được gán lớp.'}
            </p>
          ) : (
            <div className="p-divider">
              {assignedClasses.map((cls) => {
                const count = students.filter((s) => s.classId === cls.id).length;
                const isUnsavedRow = canSelfAssignClasses && (!savedSet.has(cls.id) || !isRosterSynced);
                return (
                  <div
                    key={cls.id}
                    onClick={() => handleOpenClassRow(cls.id)}
                    className={`div-${cls.division} list-row py-3 flex items-center justify-between gap-3 cursor-pointer`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-full d-avatar flex items-center justify-center font-bold text-xs shrink-0">
                        {cls.short}
                      </div>
                      <div className="min-w-0">
                        <div className="text-[15px] font-semibold clamp-1">{cls.name}</div>
                        <div className="text-xs p-muted clamp-1">
                          {DIVISIONS[cls.division].shortName}
                          {isUnsavedRow ? ' · Bấm Lưu để đồng bộ' : ''}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {isUnsavedRow && <span className="st-pill st-warning">Chưa lưu</span>}
                      <span className="d-pill px-2.5 py-0.5 rounded-full text-xs font-bold tabular-nums">{count} em</span>
                      <CaretRight size={16} className="p-muted" />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Dropdown Class Picker (Admin / Division Lead only) or Read-only Policy Note */}
        {canSelfAssignClasses ? (
          <section className="p-surface rounded-[22px] p-4 p-shadow space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold uppercase tracking-wider p-muted">Chọn lớp phụ trách</h2>
              <span className="text-xs p-muted tabular-nums">{draftIds.length}/{classes.length} lớp</span>
            </div>

            {classes.length === 0 ? (
              <p className="text-sm p-muted">Chưa có danh sách lớp. Vào Cài đặt để nạp dữ liệu mẫu hoặc nhập lớp mới.</p>
            ) : (
              <SearchableSelect
                mode="multi"
                values={draftIds}
                onChange={setDraftIds}
                placeholder="Chọn các lớp bạn phụ trách..."
                sheetTitle="Chọn lớp phụ trách"
                searchPlaceholder="Tìm nhanh tên lớp hoặc ngành..."
                groupFilters={[
                  { value: 'ALL', label: 'Tất cả 5 ngành' },
                  { value: 'CHIEN_CON', label: DIVISIONS.CHIEN_CON.shortName },
                  { value: 'AU_NHI', label: DIVISIONS.AU_NHI.shortName },
                  { value: 'THIEU_NHI', label: DIVISIONS.THIEU_NHI.shortName },
                  { value: 'NGHIA_SI', label: DIVISIONS.NGHIA_SI.shortName },
                  { value: 'HIEP_SI', label: DIVISIONS.HIEP_SI.shortName },
                ]}
                options={classes.map((cls) => {
                  const cnt = students.filter((s) => s.classId === cls.id).length;
                  return {
                    value: cls.id,
                    label: cls.name,
                    subtitle: DIVISIONS[cls.division].shortName,
                    badgeText: `${cnt} em`,
                    avatarText: cls.short,
                    divClass: `div-${cls.division}`,
                    group: cls.division,
                  };
                })}
              />
            )}

            <div className="pt-2" style={{ borderTop: '1px solid var(--p-divider)' }}>
              <button
                type="button"
                disabled={!needsSave}
                onClick={() => setConfirmSaveOpen(true)}
                className={`btn-primary w-full py-3 text-[15px] font-semibold cursor-pointer ${
                  !needsSave ? 'opacity-45 pointer-events-none' : ''
                }`}
              >
                {isDirty
                  ? `Lưu phân công (${draftIds.length} lớp)`
                  : !isRosterSynced
                    ? `Đồng bộ tên bạn vào ${draftIds.length} lớp`
                    : 'Đã đồng bộ phân công lớp'}
              </button>
            </div>
          </section>
        ) : (
          <section className="p-surface rounded-[22px] p-4 p-shadow text-xs p-muted leading-relaxed">
            Phạm vi lớp phụ trách được kiểm soát bởi Ban Điều Hành / Ngành trưởng để đảm bảo mỗi Huynh Trưởng chỉ truy cập đúng lớp mình dạy.
          </section>
        )}
      </div>

      <ConfirmSheet
        open={confirmSaveOpen}
        onClose={() => setConfirmSaveOpen(false)}
        variant="primary"
        title="Xác nhận lưu phân công lớp?"
        description={`Tên của bạn sẽ được gắn trực tiếp vào mục Giáo lý viên phụ trách của ${draftIds.length} lớp đã chọn.`}
        confirmLabel="Xác nhận lưu"
        onConfirm={commitSave}
      />

      <ConfirmSheet
        open={confirmExitOpen}
        onClose={() => {
          setConfirmExitOpen(false);
          setPendingOpenClassId(null);
        }}
        variant="unsaved"
        title={pendingOpenClassId ? 'Lưu phân công trước khi mở lớp?' : 'Bạn có thay đổi phân công chưa lưu'}
        description={
          pendingOpenClassId
            ? 'Phân công lớp chưa được lưu vào danh sách Giáo lý viên phụ trách. Lưu ngay để tên bạn xuất hiện trong lớp này?'
            : 'Danh sách lớp phụ trách vừa thay đổi chưa được lưu lại. Bạn có muốn lưu và đồng bộ vào các lớp ngay bây giờ?'
        }
        confirmLabel={pendingOpenClassId ? 'Lưu & mở lớp' : 'Lưu & thoát'}
        discardLabel={pendingOpenClassId ? 'Mở lớp không lưu' : 'Bỏ thay đổi'}
        onConfirm={() => {
          const targetId = pendingOpenClassId;
          setPendingOpenClassId(null);
          commitSave();
          if (targetId) onOpenClassDetail(targetId);
          else onBack();
        }}
        onDiscard={() => {
          const targetId = pendingOpenClassId;
          setConfirmExitOpen(false);
          setPendingOpenClassId(null);
          if (targetId) onOpenClassDetail(targetId);
          else onBack();
        }}
      />
    </div>
  );
};
