import React, { useEffect, useState } from 'react';
import {
  DownloadSimple,
  FilePdf,
  LinkSimple,
  Sparkle,
  UploadSimple,
} from '@phosphor-icons/react';
import { BottomSheet } from '../BottomSheet';
import { SearchableSelect } from '../SearchableSelect';
import { DIVISIONS, GRADES, STUDENT_DIV_CODES } from '../../data/constants';
import type { EnrichedImportData, ParishClass, Person, StudentDivisionCode } from '../../types/parish';
import {
  downloadStandardTemplateCsv,
  enrichImportWithUserIds,
  fetchAndParseRosterUrlSheets,
  getSampleImportRaw,
  parseParishCsv,
  parseParishExcelSheets,
  parseParishPdf,
} from '../../utils/importers';
import type { ParsedImportRaw } from '../../types/parish';

export interface ImportBatchConfig {
  targetClassId: string;
  className: string;
  division: StudentDivisionCode;
  gradeId: string;
  short: string;
  room: string;
  academicYear: string;
}

interface ImportSheetProps {
  open: boolean;
  onClose: () => void;
  classes: ParishClass[];
  people: Person[];
  onConfirmImport: (data: EnrichedImportData, config: ImportBatchConfig) => void;
  onConfirmBatchImport?: (items: Array<{ data: EnrichedImportData; config: ImportBatchConfig }>) => void;
  onToast: (msg: string) => void;
}

export const ImportSheet: React.FC<ImportSheetProps> = ({
  open,
  onClose,
  classes,
  people,
  onConfirmImport,
  onConfirmBatchImport,
  onToast,
}) => {
  const [sourceMode, setSourceMode] = useState<'file' | 'url'>('file');
  const [urlInput, setUrlInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [multiSheets, setMultiSheets] = useState<Array<{
    sheetName: string;
    data: ParsedImportRaw;
    selected: boolean;
  }> | null>(null);
  const [preview, setPreview] = useState<EnrichedImportData | null>(null);
  const [targetClassId, setTargetClassId] = useState('NEW');
  const [className, setClassName] = useState('');
  const [division, setDivision] = useState<StudentDivisionCode>('THIEU_NHI');
  const [gradeId, setGradeId] = useState('g-ts1');
  const [short, setShort] = useState('');
  const [room, setRoom] = useState('Nhà Mục Vụ');
  const [academicYear, setAcademicYear] = useState('2025-2026');

  useEffect(() => {
    if (!open) {
      setPreview(null);
      setMultiSheets(null);
      setStatus(null);
      setLoading(false);
      setUrlInput('');
      setAcademicYear('2025-2026');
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
    setLoading(false);
  };

  const applyParsedSheets = (sheets: Array<{ sheetName: string; data: ParsedImportRaw }>) => {
    if (sheets.length === 0) {
      setLoading(false);
      setStatus(
        'Không tìm thấy dòng danh sách thiếu nhi hợp lệ trong file này. Hãy kiểm tra lại bảng dữ liệu hoặc tải Template Mẫu chuẩn (.csv).',
      );
      return;
    }
    if (sheets.length === 1) {
      applyPreview(enrichImportWithUserIds(sheets[0].data, classes, people));
      return;
    }
    setMultiSheets(sheets.map((s) => ({ ...s, selected: true })));
    setStatus(null);
    setLoading(false);
  };

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setLoading(true);
    setStatus(`Đang phân tích file "${file.name}"...`);
    try {
      const lower = file.name.toLowerCase();
      if (lower.endsWith('.csv')) {
        const parsed = parseParishCsv(await file.text(), file.name);
        applyParsedSheets(parsed.students.length ? [{ sheetName: '', data: parsed }] : []);
      } else if (lower.endsWith('.xlsx') || lower.endsWith('.xls')) {
        const sheets = await parseParishExcelSheets(await file.arrayBuffer(), file.name);
        applyParsedSheets(sheets);
      } else {
        const parsed = await parseParishPdf(await file.arrayBuffer(), file.name);
        applyParsedSheets(parsed.students.length ? [{ sheetName: '', data: parsed }] : []);
      }
    } catch (err) {
      setLoading(false);
      const msg = err instanceof Error ? err.message : 'định dạng chưa hỗ trợ';
      setStatus(`Không thể đọc file (${msg}). Hãy thử lưu lại dạng .xlsx/.csv hoặc dùng Template chuẩn.`);
    }
  };

  const handleUrlSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = urlInput.trim();
    if (!cleaned || loading) return;
    setLoading(true);
    setStatus('Đang tải và phân tích danh sách từ đường dẫn...');
    try {
      const sheets = await fetchAndParseRosterUrlSheets(cleaned);
      applyParsedSheets(sheets);
    } catch (err) {
      setLoading(false);
      const msg = err instanceof Error ? err.message : 'Không thể tải dữ liệu từ đường dẫn.';
      setStatus(msg);
    }
  };

  const handleLoadSample = () => {
    applyPreview(enrichImportWithUserIds(getSampleImportRaw(), classes, people));
  };

  const handleDownloadTemplate = () => {
    downloadStandardTemplateCsv();
    onToast('Đã tải Template Mẫu chuẩn (.csv / Excel)!');
  };

  // Multi-Sheet Selection Screen (Batch all classes OR pick 1 class)
  if (multiSheets && !preview) {
    const selectedItems = multiSheets.filter((s) => s.selected);
    const totalStudents = selectedItems.reduce((sum, s) => sum + s.data.students.length, 0);
    const allSelected = selectedItems.length === multiSheets.length;

    const handleConfirmBatch = () => {
      if (selectedItems.length === 0) return;
      const payload = selectedItems.map((s) => {
        const enriched = enrichImportWithUserIds(s.data, classes, people);
        return {
          data: enriched,
          config: {
            targetClassId: enriched.targetClassId,
            className: enriched.className,
            division: enriched.division,
            gradeId: enriched.gradeId,
            short: enriched.short,
            room: enriched.room,
            academicYear: academicYear.trim() || '2025-2026',
          },
        };
      });
      if (onConfirmBatchImport) {
        onConfirmBatchImport(payload);
      } else if (payload[0]) {
        onConfirmImport(payload[0].data, payload[0].config);
      }
    };

    return (
      <BottomSheet
        open={open}
        onClose={onClose}
        title={`Tìm thấy ${multiSheets.length} lớp học`}
        subtitle="Chọn nhập toàn bộ hoặc bấm vào 1 lớp để nhập riêng"
        footer={
          <div className="space-y-2">
            <button
              type="button"
              disabled={selectedItems.length === 0}
              onClick={handleConfirmBatch}
              className={`btn-primary w-full py-3 text-[15px] font-semibold cursor-pointer ${
                selectedItems.length === 0 ? 'opacity-50' : ''
              }`}
            >
              Nhập toàn bộ {selectedItems.length} lớp ({totalStudents} thiếu nhi)
            </button>
            <button
              type="button"
              onClick={() => setMultiSheets(null)}
              className="btn-ghost w-full py-2.5 text-[15px] font-semibold cursor-pointer"
            >
              ← Chọn file / đường dẫn khác
            </button>
          </div>
        }
      >
        <div className="space-y-3 text-sm pb-2">
          <div className="rounded-[18px] p-3.5 space-y-2" style={{ border: '1px solid var(--p-border)' }}>
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-bold uppercase tracking-wider p-muted">Năm học ghi nhận</label>
              <div className="flex items-center gap-1">
                {['2024-2025', '2025-2026', '2026-2027'].map((yr) => (
                  <button
                    key={yr}
                    type="button"
                    onClick={() => setAcademicYear(yr)}
                    className={`drill-chip text-xs py-1 px-2.5 cursor-pointer ${academicYear === yr ? 'is-active' : ''}`}
                  >
                    {yr}
                  </button>
                ))}
              </div>
            </div>
            <input
              type="text"
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
              placeholder="VD: 2025-2026"
              className="p-input"
            />
          </div>

          <div className="flex items-center justify-between px-1">
            <span className="text-xs p-muted font-medium">
              Đã chọn {selectedItems.length}/{multiSheets.length} sheet lớp
            </span>
            <button
              type="button"
              onClick={() =>
                setMultiSheets((prev) =>
                  prev ? prev.map((x) => ({ ...x, selected: !allSelected })) : prev,
                )
              }
              className="btn-ghost px-2.5 py-1 text-xs font-semibold cursor-pointer"
              style={{ color: 'var(--p-brand-text)' }}
            >
              {allSelected ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}
            </button>
          </div>

          <div className="p-divider rounded-[18px] overflow-hidden" style={{ border: '1px solid var(--p-border)' }}>
            {multiSheets.map((item, idx) => {
              const div = DIVISIONS[item.data.division];
              return (
                <div
                  key={`${item.sheetName}-${idx}`}
                  className="px-3.5 py-2.5 flex items-center justify-between gap-2.5"
                >
                  <label className="flex items-center gap-2.5 min-w-0 flex-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={item.selected}
                      onChange={() =>
                        setMultiSheets((prev) =>
                          prev
                            ? prev.map((x, i) => (i === idx ? { ...x, selected: !x.selected } : x))
                            : prev,
                        )
                      }
                      className="w-4 h-4 accent-[#B91C1C] shrink-0"
                    />
                    <span
                      className={`div-${item.data.division} d-avatar w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0`}
                    >
                      {item.data.short}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-[14px] font-semibold clamp-1">{item.data.className}</div>
                      <div className="text-xs p-muted clamp-1">
                        {div.shortName} · {item.data.students.length} em
                        {item.data.staffRaw.length > 0 ? ` · ${item.data.staffRaw.length} GLV` : ''}
                      </div>
                    </div>
                  </label>
                  <button
                    type="button"
                    onClick={() => applyPreview(enrichImportWithUserIds(item.data, classes, people))}
                    className="btn-ghost px-2.5 py-1 text-xs font-semibold shrink-0 cursor-pointer"
                    style={{ color: 'var(--p-brand-text)' }}
                  >
                    Nhập riêng
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </BottomSheet>
    );
  }

  if (!preview) {
    return (
      <BottomSheet
        open={open}
        onClose={onClose}
        title="Nhập danh sách lớp học"
        subtitle="Từ file Excel (.xlsx), CSV, PDF hoặc Google Drive / Sheets"
        footer={
          <div className="space-y-2">
            {sourceMode === 'url' ? (
              <button
                type="submit"
                form="import-url-form"
                disabled={loading || !urlInput.trim()}
                className={`btn-primary w-full py-3 text-[15px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer ${
                  loading || !urlInput.trim() ? 'opacity-50' : ''
                }`}
              >
                <LinkSimple size={18} weight="bold" />
                <span>{loading ? 'Đang tải danh sách...' : 'Tải danh sách từ đường dẫn'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleLoadSample}
                className="btn-primary w-full py-3 text-[15px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Sparkle size={18} weight="bold" /> Thử nhập mẫu (Thêm Sức 1C · 12 em)
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="btn-ghost w-full py-2.5 text-[15px] font-semibold cursor-pointer"
            >
              Đóng
            </button>
          </div>
        }
      >
        <div className="space-y-4 text-sm pb-2">
          {/* Segmented Control: File Upload vs URL Link */}
          <div className="grid grid-cols-2 p-1 rounded-full p-subtle">
            <button
              type="button"
              onClick={() => {
                setSourceMode('file');
                setStatus(null);
              }}
              className={`py-2.5 rounded-full text-[15px] font-semibold inline-flex items-center justify-center gap-1.5 transition cursor-pointer ${
                sourceMode === 'file' ? 'p-surface p-shadow' : 'p-muted'
              }`}
            >
              <UploadSimple size={16} />
              <span>Tải file lên</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSourceMode('url');
                setStatus(null);
              }}
              className={`py-2.5 rounded-full text-[15px] font-semibold inline-flex items-center justify-center gap-1.5 transition cursor-pointer ${
                sourceMode === 'url' ? 'p-surface p-shadow' : 'p-muted'
              }`}
            >
              <LinkSimple size={16} />
              <span>Bằng đường dẫn</span>
            </button>
          </div>

          {sourceMode === 'file' ? (
            <label
              className="block rounded-[20px] p-5 text-center space-y-2.5 cursor-pointer transition hover:opacity-90"
              style={{ border: '1.5px dashed var(--p-border)', background: 'var(--p-subtle)' }}
            >
              <input
                type="file"
                accept=".xlsx,.xls,.csv,.pdf,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,application/pdf,text/csv"
                className="hidden"
                onChange={(e) => handleFile(e.target.files?.[0])}
              />
              <div className="flex justify-center" style={{ color: 'var(--p-brand-text)' }}>
                <UploadSimple size={30} />
              </div>
              <div className="text-base font-bold">Chọn file Excel, CSV hoặc PDF</div>
              <div className="p-muted leading-relaxed">
                Tự động nhận diện cột từ file Excel (.xlsx/.xls), CSV, Google Sheets hoặc PDF — kể cả khi chưa đúng thứ tự Template chuẩn.
              </div>
            </label>
          ) : (
            <form id="import-url-form" onSubmit={handleUrlSubmit} className="space-y-3">
              <div className="rounded-[20px] p-4 space-y-3" style={{ border: '1px solid var(--p-border)' }}>
                <label className="block font-semibold text-[15px]">Dán đường dẫn danh sách lớp</label>
                <input
                  type="url"
                  required
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="https://docs.google.com/spreadsheets/d/..."
                  className="p-input"
                />
                <ul className="space-y-1 text-[13.5px] p-muted leading-relaxed list-disc pl-4">
                  <li>
                    <strong>Google Sheets:</strong> Tự động chuyển sang xuất CSV theo đúng sheet đang chọn.
                  </li>
                  <li>
                    <strong>Google Drive (PDF/CSV):</strong> Bật chia sẻ <em>“Bất kỳ ai có đường liên kết đều xem được”</em>.
                  </li>
                  <li>
                    <strong>Link trực tiếp:</strong> Hỗ trợ mọi đường dẫn <code>.pdf</code> hoặc <code>.csv</code> công khai.
                  </li>
                </ul>
              </div>
            </form>
          )}

          {status && (
            <div
              className="rounded-2xl p-3.5 text-sm leading-relaxed"
              style={{ background: 'var(--p-brand-soft)', color: 'var(--p-brand-text)' }}
            >
              {status}
            </div>
          )}

          {/* Standard 19-Column Template Download */}
          <div className="rounded-[18px] p-4 space-y-2.5" style={{ border: '1px solid var(--p-border)' }}>
            <div className="flex items-start gap-2.5">
              <FilePdf size={20} className="shrink-0 mt-0.5" style={{ color: 'var(--p-brand-text)' }} />
              <div className="space-y-1">
                <div className="font-bold text-[15px]">Template chuẩn 19 cột (Khuyên dùng)</div>
                <p className="p-muted leading-relaxed">
                  Tách riêng từng cột <em>Cha, Mẹ, SĐT, Địa chỉ, Bí tích</em> để các anh chị GLV nhập liệu đồng bộ trên Excel hoặc Google Sheets.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="btn-secondary w-full py-2.5 text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <DownloadSimple size={16} /> Tải Template Mẫu (.csv / Excel)
            </button>
          </div>
        </div>
      </BottomSheet>
    );
  }

  const newCount = preview.studentPreview.filter((s) => s.isNew).length;
  const updateCount = preview.studentPreview.length - newCount;
  const divGrades = GRADES.filter((g) => g.division === division);

  const targetClassOptions = [
    {
      value: 'NEW',
      label: `+ Tạo lớp mới: ${className || 'Lớp mới'}`,
      subtitle: 'Tự động tạo lớp mới theo thông tin nhận diện',
    },
    ...classes.map((c) => ({
      value: c.id,
      label: c.name,
      subtitle: DIVISIONS[c.division].shortName,
      avatarText: c.short,
      divClass: `div-${c.division}`,
    })),
  ];

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      onBack={() => setPreview(null)}
      title="Xem trước dữ liệu nhập"
      subtitle={`Bước 2/2 · ${preview.sourceFile}`}
      footer={
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => setPreview(null)}
            className="btn-ghost w-full py-3 text-[15px] font-semibold cursor-pointer"
          >
            Quay lại
          </button>
          <button
            type="button"
            onClick={() =>
              onConfirmImport(preview, {
                targetClassId,
                className,
                division,
                gradeId,
                short,
                room,
                academicYear: academicYear.trim() || '2025-2026',
              })
            }
            className="btn-primary w-full py-3 text-[15px] font-semibold cursor-pointer"
          >
            Nhập lớp ({preview.studentPreview.length} em)
          </button>
        </div>
      }
    >
      <div className="space-y-4 text-sm pb-3">
        <div className="flex flex-wrap gap-1.5">
          <span className="st-pill st-info">{preview.studentPreview.length} thiếu nhi</span>
          {newCount > 0 && <span className="st-pill st-success">+{newCount} tạo mới &amp; cấp User ID</span>}
          {updateCount > 0 && <span className="st-pill st-warning">{updateCount} cập nhật theo User ID</span>}
        </div>

        {/* Target Class */}
        <div className="rounded-[18px] p-4 space-y-3" style={{ border: '1px solid var(--p-border)' }}>
          <div className="font-bold uppercase tracking-wider p-muted text-[13px]">1. Thông tin lớp nhận diện</div>
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label className="p-muted">Năm học</label>
              <div className="flex items-center gap-1">
                {['2024-2025', '2025-2026', '2026-2027'].map((yr) => (
                  <button
                    key={yr}
                    type="button"
                    onClick={() => setAcademicYear(yr)}
                    className={`drill-chip text-xs py-0.5 px-2 cursor-pointer ${academicYear === yr ? 'is-active' : ''}`}
                  >
                    {yr}
                  </button>
                ))}
              </div>
            </div>
            <input
              type="text"
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
              placeholder="VD: 2025-2026"
              className="p-input"
            />
          </div>
          <div>
            <label className="block p-muted mb-1.5">Đưa vào lớp</label>
            <SearchableSelect
              mode="single"
              value={targetClassId}
              onChange={setTargetClassId}
              options={targetClassOptions}
              placeholder="Gõ tìm lớp hoặc tạo mới..."
            />
          </div>

          {targetClassId === 'NEW' && (
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="block p-muted mb-1.5">Tên lớp *</label>
                <input value={className} onChange={(e) => setClassName(e.target.value)} className="p-input" />
              </div>
              <div>
                <label className="block p-muted mb-1.5">Ngành</label>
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
                <label className="block p-muted mb-1.5">Khối</label>
                <select value={gradeId} onChange={(e) => setGradeId(e.target.value)} className="p-input">
                  {divGrades.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block p-muted mb-1.5">Ký hiệu</label>
                <input value={short} maxLength={4} onChange={(e) => setShort(e.target.value)} className="p-input" />
              </div>
              <div>
                <label className="block p-muted mb-1.5">Phòng học</label>
                <input value={room} onChange={(e) => setRoom(e.target.value)} className="p-input" />
              </div>
            </div>
          )}
        </div>

        {/* Detected Staff */}
        {preview.staffPreview.length > 0 && (
          <div className="rounded-[18px] p-4 space-y-2" style={{ border: '1px solid var(--p-border)' }}>
            <div className="font-bold uppercase tracking-wider p-muted text-[13px]">
              2. Phụ trách / GLV nhận diện ({preview.staffPreview.length})
            </div>
            <div className="p-divider">
              {preview.staffPreview.map((st, idx) => (
                <div key={idx} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold text-[15px]">
                      {[st.saintName, st.lastMiddleName, st.firstName].filter(Boolean).join(' ')}
                    </div>
                    <div className="font-mono text-xs p-muted">{st.assignedUserId}</div>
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
        <div className="rounded-[18px] p-4 space-y-2" style={{ border: '1px solid var(--p-border)' }}>
          <div className="font-bold uppercase tracking-wider p-muted text-[13px]">
            3. Thiếu nhi trích xuất ({preview.studentPreview.length} em)
          </div>
          <div className="p-divider">
            {preview.studentPreview.map((s, idx) => (
              <div key={idx} className="py-2.5 flex items-center justify-between gap-2">
                <div className="flex items-start gap-2.5 min-w-0 flex-1">
                  <span className="font-mono text-xs p-muted w-6 text-right shrink-0 pt-0.5">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs p-muted">
                      {s.saintName || '—'} · <span className="font-mono">{s.assignedUserId}</span>
                    </div>
                    <div className="font-semibold text-[15px] break-words">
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
