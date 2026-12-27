import React from 'react';
import { CheckCircle, FloppyDisk, Warning } from '@phosphor-icons/react';
import { BottomSheet } from './BottomSheet';

export interface ConfirmSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description: string;
  variant?: 'danger' | 'primary' | 'unsaved';
  confirmLabel?: string;
  cancelLabel?: string;
  /** Optional third destructive action (used for 'unsaved' mode: Discard & Exit) */
  discardLabel?: string;
  onConfirm: () => void;
  onDiscard?: () => void;
}

/**
 * Mobile-first confirmation BottomSheet stacked cleanly above any open form (zIndex=65).
 * Supports:
 * - 'danger': irreversible actions (Delete, Clear All, Reset Attendance)
 * - 'primary': confirming important/data-heavy updates
 * - 'unsaved': asking to Save, Discard & Exit, or Keep Editing when leaving a dirty form
 */
export const ConfirmSheet: React.FC<ConfirmSheetProps> = ({
  open,
  onClose,
  title,
  description,
  variant = 'danger',
  confirmLabel,
  cancelLabel = 'Hủy',
  discardLabel = 'Bỏ thay đổi & thoát',
  onConfirm,
  onDiscard,
}) => {
  const isDanger = variant === 'danger';
  const isUnsaved = variant === 'unsaved';

  const resolvedConfirmLabel =
    confirmLabel || (isDanger ? 'Xác nhận xóa' : isUnsaved ? 'Lưu thay đổi' : 'Xác nhận lưu');

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={title}
      zIndex={65}
      footer={
        isUnsaved ? (
          <div className="space-y-2">
            <button
              type="button"
              onClick={onConfirm}
              className="btn-primary w-full py-3 text-[15px] font-semibold cursor-pointer"
            >
              {resolvedConfirmLabel}
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onClose}
                className="btn-ghost w-full py-2.5 text-sm font-semibold cursor-pointer"
              >
                Tiếp tục sửa
              </button>
              <button
                type="button"
                onClick={onDiscard || onClose}
                className="btn-destructive-ghost w-full py-2.5 text-sm font-semibold cursor-pointer"
                style={{ background: 'rgba(220, 38, 38, 0.10)', color: '#DC2626' }}
              >
                {discardLabel}
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="btn-ghost w-full py-3 text-[15px] font-semibold cursor-pointer"
            >
              {cancelLabel}
            </button>
            <button
              type="button"
              onClick={onConfirm}
              className={
                isDanger
                  ? 'w-full py-3 rounded-full text-[15px] font-semibold cursor-pointer transition active:scale-[0.98]'
                  : 'btn-primary w-full py-3 text-[15px] font-semibold cursor-pointer'
              }
              style={isDanger ? { background: '#DC2626', color: '#FFFFFF' } : undefined}
            >
              {resolvedConfirmLabel}
            </button>
          </div>
        )
      }
    >
      <div className="flex items-start gap-3 py-1">
        <span
          className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 mt-0.5"
          style={
            isDanger
              ? { background: 'rgba(220, 38, 38, 0.12)', color: '#DC2626' }
              : isUnsaved
                ? { background: 'rgba(217, 119, 6, 0.14)', color: '#B45309' }
                : { background: 'var(--p-brand-soft)', color: 'var(--p-brand-text)' }
          }
        >
          {isDanger ? (
            <Warning size={22} weight="bold" />
          ) : isUnsaved ? (
            <FloppyDisk size={22} weight="bold" />
          ) : (
            <CheckCircle size={22} weight="bold" />
          )}
        </span>
        <p className="text-[15px] p-muted leading-relaxed flex-1">{description}</p>
      </div>
    </BottomSheet>
  );
};
