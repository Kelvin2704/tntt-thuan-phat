import React, { useEffect, useState } from 'react';
import { DownloadSimple, FilePdf, Sparkle, UploadSimple } from '@phosphor-icons/react';
import { BottomSheet } from '../BottomSheet';
import { DIVISIONS, GRADES, STUDENT_DIV_CODES } from '../../data/constants';
import type { EnrichedImportData, ParishClass, Person, StudentDivisionCode } from '../../types/parish';
import {
  downloadStandardTemplateCsv,
  enrichImportWithUserIds,
  getSampleImportRaw,
  parseParishCsv,
  parseParishPdf,
} from '../../utils/importers';

interface ImportSheetProps {
  open: boolean;
  onClose: () => void;
  classes: ParishClass[];
  people: Person[];
  onConfirmImport: (
    data: EnrichedImportData,
    config: {
      targetClassId: string;
      className: string;
      division: StudentDivisionCode;
      gradeId: string;
      short: string;
      room: string;
    },
  ) => void;
  onToast: (msg: string) => void;
}

export const ImportSheet: React.FC<ImportSheetProps> = ({
  open,
  onClose,
  classes,
  people,
  onConfirmImport,
  onToast,
}) => {
  const [status, setStatus] = useState<string | null>(null);
  const [preview, setPreview] = useState<EnrichedImportData | null>(null);
  const [targetClassId, setTargetClassId] = useState('NEW');
  const [className, setClassName] = useState('');
  const [division, setDivision] = useState<StudentDivisionCode>('THIEU_NHI');
  const [gradeId, setGradeId] = useState('g-ts1');
  const [short, setShort] = useState('');
  const [room, setRoom] = useState('Nhà Mục Vụ');

  useEffect(() => {
    if (!open) {
      setPreview(null);
      setStatus(null);
    }
  }, [open]);

  const applyPreview = (enriched: EnrichedImportData) => {
    setPreview(enriched);
    setTargetClassId(enriched.targetClassId);
    setClassName(enriched.className);
    setDivision(enriched.division);
    setGradeId(enriched.gradeId);
    setShort(enriched.short);
    setRoom(enriched.room);
    setStatus(null);
  };

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setStatus(`Đang phân tích file "${file.name}"...`);
    try {
      const parsed = file.name.toLowerCase().endsWith('.csv')
        ? parseParishCsv(await file.text(), file.name)
        : await parseParishPdf(await file.arrayBuffer(), file.name);
      if (!parsed.students.length) {
        setStatus(
          'Không tìm thấy dòng danh sách thiếu nhi hợp lệ trong file này. Hãy tải Template Mẫu chuẩn (.csv) hoặc dùng file PDF bảng chữ nhé.',
        );
        return;
      }
      applyPreview(enrichImportWithUserIds(parsed, classes, people));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'định dạng chưa hỗ trợ';
      setStatus(`Không thể đọc file (${msg}). Hãy tải Template Mẫu chuẩn (.csv) để nhập chính xác 100%.`);
    }
  };

  const handleLoadSample = () => {
    applyPreview(enrichImportWithUserIds(getSampleImportRaw(), classes, people));
  };

  const handleDownloadTemplate = () => {
    downloadStandardTemplateCsv();
    onToast('Đã tải Template Mẫu chuẩn (.csv / Excel)!');
  };

  if (!preview) {
    return (
      <BottomSheet
        open={open}
        onClose={onClose}
        title="Nhập danh sách từ PDF / Template"
        subtitle="Tự trích xuất thông tin & gán User ID bất biến"
        footer={
          <div className="space-y-2">
            <button
              type="button"
              onClick={handleLoadSample}
              className="btn-primary w-full py-3 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Sparkle size={16} weight="bold" /> Thử nhập mẫu (Thêm Sức 1C · 12 em)
            </button>
            <button
              type="button"
              onClick={onClose}
              className="btn-ghost w-full py-2.5 text-sm font-semibold cursor-pointer"
            >
              Đóng
            </button>
          </div>
        }
      >
        <div className="space-y-4 text-xs pb-1">
          {/* Upload Dropzone */}
          <label
            className="block rounded-[20px] p-5 text-center space-y-2.5 cursor-pointer transition hover:opacity-90"
            style={{ border: '1.5px dashed var(--p-border)', background: 'var(--p-subtle)' }}
          >
            <input
              type="file"
              accept=".pdf,.csv,application/pdf,text/csv"
              className="hidden"
              onChange={(e) => handleFile(e.target.files?.[0])}
            />
            <div className="flex justify-center" style={{ color: 'var(--p-brand-text)' }}>
              <UploadSimple size={28} />
            </div>
            <div className="text-sm font-bold">Chọn file PDF hoặc CSV từ máy</div>
            <div className="p-muted leading-relaxed">
              Hỗ trợ đọc trực tiếp danh sách PDF bảng chữ của Giáo xứ hoặc file Template CSV chuẩn 19 cột (xử lý 100% trên trình duyệt).
            </div>
          </label>

          {status && (
            <div className="rounded-2xl p-3 text-xs leading-relaxed" style={{ background: 'var(--p-brand-soft)', color: 'var(--p-brand-text)' }}>
              {status}
            </div>
          )}

          {/* Standard 19-Column Template Download */}
          <div className="rounded-[18px] p-3.5 space-y-2.5" style={{ border: '1px solid var(--p-border)' }}>
            <div className="flex items-start gap-2.5">
              <FilePdf size={18} className="shrink-0 mt-0.5" style={{ color: 'var(--p-brand-text)' }} />
              <div className="space-y-1">
                <div className="font-bold text-sm">Template chuẩn 19 cột (Khuyên dùng)</div>
                <p className="p-muted leading-relaxed">
                  Tách riêng từng cột <em>Cha, Mẹ, SĐT, Địa chỉ, Bí tích</em> để các anh chị GLV nhập liệu đồng bộ, tránh lỗi lệch cột như file PDF cũ.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="btn-secondary w-full py-2.5 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <DownloadSimple size={15} /> Tải Template Mẫu (.csv / Excel)
            </button>
          </div>
        </div>
      </BottomSheet>
    );
  }

  const newCount = preview.studentPreview.filter((s) => s.isNew).length;
  const updateCount = preview.studentPreview.length - newCount;
  const divGrades = GRADES.filter((g) => g.division === division);

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Xem trước dữ liệu nhập"
      subtitle={preview.sourceFile}
      footer={
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => setPreview(null)}
            className="btn-ghost w-full py-3 text-sm font-semibold cursor-pointer"
          >
            Chọn lại
          </button>
          <button
            type="button"
            onClick={() =>
              onConfirmImport(preview, { targetClassId, className, division, gradeId, short, room })
            }
            className="btn-primary w-full py-3 text-sm font-semibold cursor-pointer"
          >
            Nhập lớp ({preview.studentPreview.length} em)
          </button>
        </div>
      }
    >
      <div className="space-y-3.5 text-xs pb-1">
        <div className="flex flex-wrap gap-1.5">
          <span className="st-pill st-info">{preview.studentPreview.length} thiếu nhi</span>
          {newCount > 0 && <span className="st-pill st-success">+{newCount} tạo mới &amp; cấp User ID</span>}
          {updateCount > 0 && <span className="st-pill st-warning">{updateCount} cập nhật theo User ID</span>}
        </div>

        {/* Target Class */}
        <div className="rounded-[18px] p-3.5 space-y-2.5" style={{ border: '1px solid var(--p-border)' }}>
          <div className="font-bold uppercase tracking-wider p-muted text-[11px]">1. Thông tin lớp nhận diện</div>
          <div>
            <label className="block p-muted mb-1">Đưa vào lớp</label>
            <select value={targetClassId} onChange={(e) => setTargetClassId(e.target.value)} className="p-input">
              <option value="NEW">+ Tạo lớp mới: {className}</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  Cập nhật lớp sẵn có: {c.name}
                </option>
              ))}
            </select>
          </div>

          {targetClassId === 'NEW' && (
            <div className="grid grid-cols-2 gap-2.5">
              <div className="col-span-2">
                <label className="block p-muted mb-1">Tên lớp *</label>
                <input value={className} onChange={(e) => setClassName(e.target.value)} className="p-input" />
              </div>
              <div>
                <label className="block p-muted mb-1">Ngành</label>
                <select
                  value={division}
                  onChange={(e) => {
                    const nd = e.target.value as StudentDivisionCode;
                    setDivision(nd);
                    const fg = GRADES.find((g) => g.division === nd);
                    if (fg) setGradeId(fg.id);
                  }}
                  className="p-input"
                >
                  {STUDENT_DIV_CODES.map((code) => (
                    <option key={code} value={code}>
                      {DIVISIONS[code].shortName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block p-muted mb-1">Khối</label>
                <select value={gradeId} onChange={(e) => setGradeId(e.target.value)} className="p-input">
                  {divGrades.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block p-muted mb-1">Ký hiệu</label>
                <input value={short} maxLength={4} onChange={(e) => setShort(e.target.value)} className="p-input" />
              </div>
              <div>
                <label className="block p-muted mb-1">Phòng học</label>
                <input value={room} onChange={(e) => setRoom(e.target.value)} className="p-input" />
              </div>
            </div>
          )}
        </div>

        {/* Detected Staff */}
        {preview.staffPreview.length > 0 && (
          <div className="rounded-[18px] p-3.5 space-y-2" style={{ border: '1px solid var(--p-border)' }}>
            <div className="font-bold uppercase tracking-wider p-muted text-[11px]">
              2. Phụ trách / GLV nhận diện ({preview.staffPreview.length})
            </div>
            <div className="p-divider">
              {preview.staffPreview.map((st, idx) => (
                <div key={idx} className="py-2 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold">
                      {[st.saintName, st.lastMiddleName, st.firstName].filter(Boolean).join(' ')}
                    </div>
                    <div className="font-mono text-[11px] p-muted">{st.assignedUserId}</div>
                  </div>
                  <span className={`st-pill ${st.isNew ? 'st-success' : 'st-info'} shrink-0`}>
                    {st.isNew ? 'Cấp ID mới' : 'Khớp sẵn có'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Extracted Students */}
        <div className="rounded-[18px] p-3.5 space-y-2" style={{ border: '1px solid var(--p-border)' }}>
          <div className="font-bold uppercase tracking-wider p-muted text-[11px]">
            3. Thiếu nhi trích xuất ({preview.studentPreview.length} em)
          </div>
          <div className="p-divider">
            {preview.studentPreview.map((s, idx) => (
              <div key={idx} className="py-2 flex items-center justify-between gap-2">
                <div className="flex items-start gap-2 min-w-0 flex-1">
                  <span className="font-mono text-[11px] p-muted w-5 text-right shrink-0">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] p-muted">
                      {s.saintName || '—'} · <span className="font-mono">{s.assignedUserId}</span>
                    </div>
                    <div className="font-semibold break-words">
                      {[s.lastMiddleName, s.firstName].filter(Boolean).join(' ')}
                    </div>
                  </div>
                </div>
                <span className={`st-pill ${s.isNew ? 'st-success' : 'st-warning'} shrink-0`}>
                  {s.isNew ? 'Mới' : 'Cập nhật'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </BottomSheet>
  );
};
