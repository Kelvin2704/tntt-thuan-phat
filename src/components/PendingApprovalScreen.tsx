import React, { useState } from 'react';
import {
  CheckCircle,
  ClockCountdown,
  Prohibit,
  ShieldCheck,
  SignOut,
} from '@phosphor-icons/react';
import type { ParishMember, ParishTenant } from '../types/parish';

interface PendingApprovalScreenProps {
  member: ParishMember | null;
  parish: ParishTenant;
  isSuspended: boolean;
  email: string;
  phone: string;
  onSubmitRequest: (patch: {
    displayName: string;
    saintName: string;
    phone: string;
    requestNote: string;
  }) => Promise<void>;
  onSignOut: () => void;
}

export const PendingApprovalScreen: React.FC<PendingApprovalScreenProps> = ({
  member,
  parish,
  isSuspended,
  email,
  phone,
  onSubmitRequest,
  onSignOut,
}) => {
  const [saintName, setSaintName] = useState(member?.saintName || '');
  const [displayName, setDisplayName] = useState(member?.displayName || '');
  const [contactPhone, setContactPhone] = useState(member?.phone || phone || '');
  const [requestNote, setRequestNote] = useState(member?.requestNote || '');
  const [saving, setSaving] = useState(false);
  const [savedOnce, setSavedOnce] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) return;
    setSaving(true);
    try {
      await onSubmitRequest({
        displayName: displayName.trim(),
        saintName: saintName.trim(),
        phone: contactPhone.trim(),
        requestNote: requestNote.trim(),
      });
      setSavedOnce(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-[100dvh] flex flex-col justify-center px-4 py-8 max-w-md mx-auto">
      <div className="p-surface rounded-[24px] p-5 p-shadow space-y-5">
        <div className="flex flex-col items-center text-center space-y-2.5">
          <div
            className="w-14 h-14 rounded-full flex items-center justify-center"
            style={
              isSuspended
                ? { background: 'rgba(220, 38, 38, 0.12)', color: '#DC2626' }
                : { background: 'var(--p-brand-soft)', color: 'var(--p-brand-text)' }
            }
          >
            {isSuspended ? (
              <Prohibit size={28} weight="bold" />
            ) : (
              <ClockCountdown size={28} weight="bold" />
            )}
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider p-muted">
              {parish.name}
            </div>
            <h1 className="text-xl font-bold mt-0.5">
              {isSuspended ? 'Tài khoản đang tạm khóa' : 'Đang chờ phê duyệt quyền'}
            </h1>
          </div>
          <p className="text-sm p-muted leading-relaxed">
            {isSuspended
              ? 'Tài khoản của bạn hiện đang tạm ngưng quyền truy cập dữ liệu Giáo xứ. Vui lòng liên hệ Ban Điều Hành hoặc SuperAdmin để mở lại.'
              : 'Để bảo mật thông tin thiếu nhi và số điện thoại phụ huynh, tài khoản mới cần được Ban Điều Hành phê duyệt và phân công đúng lớp/ngành trước khi sử dụng.'}
          </p>
        </div>

        <div
          className="rounded-2xl p-3 text-xs space-y-1"
          style={{ background: 'var(--p-subtle)' }}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="p-muted">Tài khoản đăng nhập</span>
            <span className="font-semibold clamp-1">{email || phone || 'Đã xác thực'}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="p-muted">Trạng thái</span>
            <span className={`st-pill ${isSuspended ? 'st-error' : 'st-warning'}`}>
              {isSuspended ? 'Tạm khóa' : 'Chờ duyệt'}
            </span>
          </div>
        </div>

        {!isSuspended && (
          <form onSubmit={handleSubmit} className="space-y-3 text-sm">
            <div className="text-xs font-bold uppercase tracking-wider p-muted flex items-center gap-1.5">
              <ShieldCheck size={15} weight="bold" /> Thông tin gửi Ban Điều Hành duyệt
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs p-muted mb-1">Tên Thánh</label>
                <input
                  value={saintName}
                  onChange={(e) => setSaintName(e.target.value)}
                  placeholder="Giuse, Maria..."
                  className="p-input"
                />
              </div>
              <div>
                <label className="block text-xs p-muted mb-1">Số điện thoại</label>
                <input
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="090xxxxxxx"
                  className="p-input font-mono"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs p-muted mb-1">Họ &amp; Tên *</label>
              <input
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Nguyễn Minh Khang"
                className="p-input"
              />
            </div>
            <div>
              <label className="block text-xs p-muted mb-1">Vai trò / Lớp đang phụ trách</label>
              <input
                value={requestNote}
                onChange={(e) => setRequestNote(e.target.value)}
                placeholder="VD: GLV lớp Thêm Sức 1A, hoặc Quý Sơ phụ trách ngành Ấu..."
                className="p-input"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="btn-primary w-full py-3 text-[15px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {savedOnce && <CheckCircle size={17} weight="bold" />}
              <span>
                {saving
                  ? 'Đang gửi yêu cầu...'
                  : savedOnce
                    ? 'Đã gửi · Cập nhật lại thông tin'
                    : 'Gửi yêu cầu phê duyệt'}
              </span>
            </button>
          </form>
        )}

        <div className="pt-2 flex justify-center" style={{ borderTop: '1px solid var(--p-divider)' }}>
          <button
            type="button"
            onClick={onSignOut}
            className="btn-destructive-ghost px-4 py-2 text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <SignOut size={16} /> Đăng xuất / Đổi tài khoản
          </button>
        </div>
      </div>
    </div>
  );
};
