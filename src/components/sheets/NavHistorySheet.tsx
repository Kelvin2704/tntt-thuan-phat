import React from 'react';
import { ArrowUUpLeft, CaretRight, House } from '@phosphor-icons/react';
import { BottomSheet } from '../BottomSheet';

export interface NavHistoryEntry {
  key: string;
  label: string;
  subtitle?: string;
  depth: number; // 0 = root tab, 1..n = stack slice length
}

interface NavHistorySheetProps {
  open: boolean;
  onClose: () => void;
  entries: NavHistoryEntry[];
  onJumpHome: () => void;
  onJumpToDepth: (depth: number) => void;
}

export const NavHistorySheet: React.FC<NavHistorySheetProps> = ({
  open,
  onClose,
  entries,
  onJumpHome,
  onJumpToDepth,
}) => {
  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Lộ trình quay lại"
      subtitle="Chạm vào trang bất kỳ để quay về ngay"
      footer={
        <button
          type="button"
          onClick={onClose}
          className="btn-ghost w-full py-2.5 text-sm font-semibold cursor-pointer"
        >
          Đóng
        </button>
      }
    >
      <div className="p-divider">
        <button
          type="button"
          onClick={() => {
            onClose();
            onJumpHome();
          }}
          className="list-row w-full py-3 flex items-center justify-between gap-3 text-left cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <span
              className="w-9 h-9 rounded-full flex items-center justify-center shrink-0"
              style={{ background: 'var(--p-brand-soft)', color: 'var(--p-brand-text)' }}
            >
              <House size={18} weight="bold" />
            </span>
            <div className="min-w-0">
              <div className="text-[15px] font-bold clamp-1" style={{ color: 'var(--p-brand-text)' }}>
                Về Trang chủ
              </div>
              <div className="text-xs p-muted clamp-1">Đoàn TNTT Thuận Phát · Tổng quan</div>
            </div>
          </div>
          <CaretRight size={15} className="p-muted shrink-0" />
        </button>

        {entries.map((entry) => (
          <button
            key={entry.key}
            type="button"
            onClick={() => {
              onClose();
              onJumpToDepth(entry.depth);
            }}
            className="list-row w-full py-3 flex items-center justify-between gap-3 text-left cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <span
                className="w-9 h-9 rounded-full p-subtle flex items-center justify-center shrink-0"
              >
                <ArrowUUpLeft size={16} weight="bold" />
              </span>
              <div className="min-w-0">
                <div className="text-sm font-semibold clamp-1">{entry.label}</div>
                {entry.subtitle && (
                  <div className="text-xs p-muted clamp-1">{entry.subtitle}</div>
                )}
              </div>
            </div>
            <CaretRight size={15} className="p-muted shrink-0" />
          </button>
        ))}
      </div>
    </BottomSheet>
  );
};
