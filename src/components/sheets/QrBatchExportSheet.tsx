import React, { useEffect, useState } from 'react';
import { Check, DownloadSimple } from '@phosphor-icons/react';
import { BottomSheet } from '../BottomSheet';
import type { ParishClass, Person } from '../../types/parish';
import { getFullName, getInitials } from '../../utils/formatters';
import { downloadBatchQrCardsPng, renderEmployeeQrCardDataUrl } from '../../utils/qrCardExporter';

interface QrBatchExportSheetProps {
  open: boolean;
  onClose: () => void;
  cls: ParishClass | null;
  students: Person[];
  classes: ParishClass[];
  onToast: (msg: string) => void;
}

export const QrBatchExportSheet: React.FC<QrBatchExportSheetProps> = ({
  open,
  onClose,
  cls,
  students,
  classes,
  onToast,
}) => {
  const sorted = [...students].sort((a, b) => a.firstName.localeCompare(b.firstName, 'vi'));
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setSelectedIds(sorted.map((s) => s.id));
    if (sorted[0]) {
      renderEmployeeQrCardDataUrl(sorted[0], cls || undefined).then(setPreviewUrl);
    } else {
      setPreviewUrl('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, cls?.id]);

  const toggle = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleDownload = async () => {
    if (!selectedIds.length || exporting) return;
    setExporting(true);
    try {
      const picked = sorted.filter((s) => selectedIds.includes(s.id));
      const count = await downloadBatchQrCardsPng(picked, classes, cls?.name || 'Thieu_Nhi');
      onClose();
      onToast(
        count === 1
          ? `Đã tải thẻ QR định danh của ${getFullName(picked[0])}!`
          : `Đã tải bộ thẻ QR định danh (${count} em · dạng thẻ in)!`,
      );
    } finally {
      setExporting(false);
    }
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={cls ? `Tải thẻ QR · ${cls.name}` : 'Tải thẻ QR định danh'}
      subtitle="Mẫu thẻ định danh theo màu ngành · chọn 1 hoặc nhiều em"
      footer={
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="btn-ghost w-full py-3 text-sm font-semibold cursor-pointer"
          >
            Hủy
          </button>
          <button
            type="button"
            disabled={selectedIds.length === 0 || exporting}
            onClick={handleDownload}
            className={`btn-primary w-full py-3 text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
              selectedIds.length === 0 || exporting ? 'opacity-45' : ''
            }`}
          >
            <DownloadSimple size={17} weight="bold" />
            <span>{exporting ? 'Đang tạo ảnh...' : `Tải (${selectedIds.length} thẻ)`}</span>
          </button>
        </div>
      }
    >
      <div className="space-y-3.5 text-sm pb-2">
        {/* Live Employee Card Miniature Preview */}
        {previewUrl && (
          <div className="flex items-center gap-3.5 p-3 rounded-2xl p-subtle">
            <img
              src={previewUrl}
              alt="Xem trước thẻ QR định danh"
              className="w-20 rounded-xl shadow-md shrink-0"
            />
            <div className="min-w-0 space-y-1">
              <div className="font-bold text-sm clamp-1">Mẫu thẻ QR định danh</div>
              <p className="text-xs p-muted leading-relaxed clamp-2">
                Phân biệt nhẹ theo màu ngành TNTT, đầy đủ tên thánh, lớp, mã QR &amp; User ID. Chọn 1 em tải ảnh lẻ, chọn nhiều em ghép gọn dạng thẻ in.
              </p>
            </div>
          </div>
        )}

        {/* Select All / Clear */}
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider p-muted">
            Chọn thiếu nhi ({selectedIds.length}/{sorted.length})
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setSelectedIds(sorted.map((s) => s.id))}
              className="btn-ghost px-2.5 py-1 text-xs font-semibold cursor-pointer"
            >
              Chọn hết
            </button>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="btn-ghost px-2.5 py-1 text-xs font-semibold p-muted cursor-pointer"
            >
              Bỏ chọn
            </button>
          </div>
        </div>

        {/* Multi-select List with Avatars */}
        <div className="p-divider max-h-60 overflow-y-auto rounded-2xl" style={{ border: '1px solid var(--p-border)' }}>
          {sorted.map((p) => {
            const checked = selectedIds.includes(p.id);
            return (
              <div
                key={p.id}
                onClick={() => toggle(p.id)}
                className={`div-${p.division} list-row px-3 py-2.5 flex items-center gap-2.5 cursor-pointer select-none`}
              >
                <span
                  className="w-5 h-5 rounded-md flex items-center justify-center shrink-0 transition"
                  style={{
                    background: checked ? 'var(--p-brand)' : 'var(--p-subtle)',
                    color: checked ? 'var(--p-on-brand)' : 'transparent',
                  }}
                >
                  <Check size={13} weight="bold" />
                </span>
                <div className="w-8 h-8 rounded-full d-avatar flex items-center justify-center font-bold text-xs shrink-0">
                  {getInitials(p)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs p-muted clamp-1">{p.saintName || '—'}</div>
                  <div className="text-sm font-semibold clamp-1">{getFullName(p)}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </BottomSheet>
  );
};
