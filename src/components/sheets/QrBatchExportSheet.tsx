import React, { useEffect, useMemo, useState } from 'react';
import { Check, DownloadSimple, MagnifyingGlass, ShareNetwork } from '@phosphor-icons/react';
import { BottomSheet } from '../BottomSheet';
import { DIVISIONS, STUDENT_DIV_TABS } from '../../data/constants';
import type { DivisionCode, ParishClass, Person } from '../../types/parish';
import { getFullName, getInitials, normalizeVi } from '../../utils/formatters';
import {
  canShareQrImages,
  downloadBatchQrCardsPng,
  renderEmployeeQrCardDataUrl,
  shareQrImages,
  triggerBlobDownload,
  type GeneratedQrImage,
} from '../../utils/qrCardExporter';

interface QrBatchExportSheetProps {
  open: boolean;
  onClose: () => void;
  /** When non-null (inside ClassDetailPage), locks to that single class. When null (outside), lets user filter & pick classes! */
  cls: ParishClass | null;
  allStudents: Person[];
  classes: ParishClass[];
  initialDivision?: DivisionCode;
  onToast: (msg: string) => void;
}

export const QrBatchExportSheet: React.FC<QrBatchExportSheetProps> = ({
  open,
  onClose,
  cls,
  allStudents,
  classes,
  initialDivision = 'ALL',
  onToast,
}) => {
  const [filterDiv, setFilterDiv] = useState<DivisionCode>(initialDivision);
  const [selectedClassIds, setSelectedClassIds] = useState<string[]>([]);
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [studentSearch, setStudentSearch] = useState('');
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [exporting, setExporting] = useState(false);
  const [generatedSheets, setGeneratedSheets] = useState<GeneratedQrImage[]>([]);
  const supportsShare = useMemo(() => canShareQrImages(), []);

  // Classes visible in the class-picker grid (only used when cls === null)
  const visibleClasses = useMemo(
    () => (filterDiv === 'ALL' ? classes : classes.filter((c) => c.division === filterDiv)),
    [classes, filterDiv],
  );

  // Students belonging to locked class OR selected classes
  const scopedStudents = useMemo(() => {
    const classSet = new Set(cls ? [cls.id] : selectedClassIds);
    return allStudents
      .filter((s) => s.classId && classSet.has(s.classId))
      .sort(
        (a, b) =>
          (a.classId || '').localeCompare(b.classId || '') ||
          a.firstName.localeCompare(b.firstName, 'vi'),
      );
  }, [allStudents, cls, selectedClassIds]);

  const visibleScopedStudents = useMemo(() => {
    const q = normalizeVi(studentSearch);
    if (!q) return scopedStudents;
    return scopedStudents.filter((s) =>
      normalizeVi(`${s.saintName} ${s.lastMiddleName} ${s.firstName} ${s.userId}`).includes(q),
    );
  }, [scopedStudents, studentSearch]);

  // Revoke generated preview URLs on close/unmount
  useEffect(() => {
    return () => {
      generatedSheets.forEach((g) => URL.revokeObjectURL(g.objectUrl));
    };
  }, [generatedSheets]);

  // Initialize state whenever sheet opens
  useEffect(() => {
    if (!open) return;
    setGeneratedSheets([]);
    setStudentSearch('');
    if (cls) {
      setFilterDiv(cls.division);
      setSelectedClassIds([cls.id]);
      const clsStudents = allStudents.filter((s) => s.classId === cls.id);
      setSelectedStudentIds(clsStudents.map((s) => s.id));
    } else {
      const startDiv = initialDivision;
      setFilterDiv(startDiv);
      const avail = startDiv === 'ALL' ? classes : classes.filter((c) => c.division === startDiv);
      // Pre-select first non-empty class so user starts scoped rather than dumping all 600+ students
      const firstNonEmpty =
        avail.find((c) => allStudents.some((s) => s.classId === c.id)) || avail[0];
      const initClsIds = firstNonEmpty ? [firstNonEmpty.id] : [];
      setSelectedClassIds(initClsIds);
      setSelectedStudentIds(
        allStudents.filter((s) => s.classId && initClsIds.includes(s.classId)).map((s) => s.id),
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, cls?.id, initialDivision]);

  // Keep live miniature card preview updated to first selected student
  useEffect(() => {
    if (!open) return;
    const sample =
      scopedStudents.find((s) => selectedStudentIds.includes(s.id)) || scopedStudents[0];
    if (!sample) {
      setPreviewUrl('');
      return;
    }
    let alive = true;
    const sampleCls = classes.find((c) => c.id === sample.classId);
    renderEmployeeQrCardDataUrl(sample, sampleCls).then((url) => {
      if (alive) setPreviewUrl(url);
    });
    return () => {
      alive = false;
    };
  }, [open, scopedStudents, selectedStudentIds, classes]);

  const toggleClass = (cid: string) => {
    setGeneratedSheets([]);
    const exists = selectedClassIds.includes(cid);
    const nextClsIds = exists
      ? selectedClassIds.filter((id) => id !== cid)
      : [...selectedClassIds, cid];
    setSelectedClassIds(nextClsIds);
    // Automatically add/remove students of the toggled class
    const classStudentIds = allStudents.filter((s) => s.classId === cid).map((s) => s.id);
    if (exists) {
      const removeSet = new Set(classStudentIds);
      setSelectedStudentIds((prev) => prev.filter((id) => !removeSet.has(id)));
    } else {
      setSelectedStudentIds((prev) => Array.from(new Set([...prev, ...classStudentIds])));
    }
  };

  const selectAllVisibleClasses = () => {
    setGeneratedSheets([]);
    const ids = visibleClasses.map((c) => c.id);
    const nextClsIds = Array.from(new Set([...selectedClassIds, ...ids]));
    setSelectedClassIds(nextClsIds);
    const stuIds = allStudents
      .filter((s) => s.classId && nextClsIds.includes(s.classId))
      .map((s) => s.id);
    setSelectedStudentIds(stuIds);
  };

  const clearClasses = () => {
    setGeneratedSheets([]);
    setSelectedClassIds([]);
    setSelectedStudentIds([]);
  };

  const toggleStudent = (id: string) => {
    setGeneratedSheets([]);
    setSelectedStudentIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const pickedStudents = scopedStudents.filter((s) => selectedStudentIds.includes(s.id));

  const resolvedLabel = () => {
    if (cls) return cls.name;
    if (selectedClassIds.length === 1) {
      return classes.find((c) => c.id === selectedClassIds[0])?.name || 'Lop_Hoc';
    }
    return `${selectedClassIds.length}_Lop`;
  };

  const handleDownload = async () => {
    if (!pickedStudents.length || exporting) return;
    setExporting(true);
    try {
      const images = await downloadBatchQrCardsPng(pickedStudents, classes, resolvedLabel());
      setGeneratedSheets(images);
      if (images.length === 0) {
        onToast('Không tạo được ảnh thẻ QR. Vui lòng thử lại.');
      } else {
        onToast(
          pickedStudents.length === 1
            ? `Đã tải thẻ QR của ${getFullName(pickedStudents[0])}!`
            : `Đã tạo & tải ${images.length} trang thẻ QR (${pickedStudents.length} em)!`,
        );
      }
    } finally {
      setExporting(false);
    }
  };

  const handleShareGenerated = async () => {
    if (!generatedSheets.length) return;
    const ok = await shareQrImages(generatedSheets, `Thẻ QR · ${resolvedLabel()}`);
    if (!ok) {
      generatedSheets.forEach((img) => triggerBlobDownload(img.blob, img.filename));
      onToast('Đã kích hoạt tải ảnh thẻ QR.');
    }
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={cls ? `Tải thẻ QR · ${cls.name}` : 'Tải thẻ QR theo lớp'}
      footer={
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="btn-ghost w-full py-3 text-sm font-semibold cursor-pointer"
            >
              Đóng
            </button>
            <button
              type="button"
              disabled={pickedStudents.length === 0 || exporting}
              onClick={handleDownload}
              className={`btn-primary w-full py-3 text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                pickedStudents.length === 0 || exporting ? 'opacity-45' : ''
              }`}
            >
              <DownloadSimple size={17} weight="bold" />
              <span>
                {exporting ? 'Đang xuất ảnh...' : `Tải (${pickedStudents.length} thẻ)`}
              </span>
            </button>
          </div>
          {generatedSheets.length > 0 && supportsShare && (
            <button
              type="button"
              onClick={handleShareGenerated}
              className="btn-secondary w-full py-2.5 text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ShareNetwork size={16} weight="bold" />
              <span>Lưu vào Ảnh / Chia sẻ ({generatedSheets.length} ảnh)</span>
            </button>
          )}
        </div>
      }
    >
      <div className="space-y-4 text-sm pb-2">
        {/* Step 1 (Outside ClassDetail): Filter by Division & Pick Classes */}
        {!cls && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider p-muted">
                1. Chọn lớp cần tải ({selectedClassIds.length} lớp)
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={selectAllVisibleClasses}
                  className="btn-ghost px-2 py-1 text-xs font-semibold cursor-pointer"
                >
                  Chọn hết
                </button>
                <button
                  type="button"
                  onClick={clearClasses}
                  className="btn-ghost px-2 py-1 text-xs font-semibold p-muted cursor-pointer"
                >
                  Bỏ chọn
                </button>
              </div>
            </div>

            {/* Division filter grid */}
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
              {STUDENT_DIV_TABS.map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setFilterDiv(code)}
                  className={`div-${code} filter-grid-chip ${filterDiv === code ? 'is-active' : ''}`}
                  style={{ minHeight: 34, padding: '6px 6px', fontSize: 12 }}
                >
                  <span className="clamp-1">{DIVISIONS[code].shortName}</span>
                </button>
              ))}
            </div>

            {/* Uniform 3-4 column Class Grid */}
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5 max-h-40 overflow-y-auto pr-0.5">
              {visibleClasses.map((c) => {
                const active = selectedClassIds.includes(c.id);
                const cnt = allStudents.filter((s) => s.classId === c.id).length;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => toggleClass(c.id)}
                    className={`div-${c.division} filter-grid-chip ${active ? 'is-active' : ''}`}
                  >
                    <span className="clamp-1">{c.name}</span>
                    <span className="chip-count">{cnt}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Live Employee Card Miniature Preview */}
        {previewUrl && (
          <div className="flex items-center gap-3.5 p-3 rounded-2xl p-subtle">
            <img
              src={previewUrl}
              alt="Xem trước thẻ QR định danh"
              className="w-16 rounded-xl shadow-md shrink-0"
            />
            <div className="min-w-0 space-y-0.5">
              <div className="font-bold text-sm clamp-1">Thẻ QR định danh (Employee Card)</div>
              <p className="text-xs p-muted leading-relaxed clamp-2">
                Phân màu nhẹ theo ngành, mỗi trang tối đa 9 thẻ sắc nét sẵn sàng in.
              </p>
            </div>
          </div>
        )}

        {/* Generated PNGs ready for direct tap/long-press save (mobile fallback!) */}
        {generatedSheets.length > 0 && (
          <div className="rounded-2xl p-3 space-y-2" style={{ background: 'var(--p-brand-soft)' }}>
            <div className="text-xs font-bold" style={{ color: 'var(--p-brand-text)' }}>
              Ảnh thẻ đã sẵn sàng ({generatedSheets.length} file · chạm để tải lại hoặc nhấn giữ ảnh để lưu)
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {generatedSheets.map((img, i) => (
                <button
                  key={img.filename}
                  type="button"
                  onClick={() => triggerBlobDownload(img.blob, img.filename)}
                  className="shrink-0 w-24 p-1.5 rounded-xl p-surface text-center space-y-1 cursor-pointer"
                >
                  <img
                    src={img.objectUrl}
                    alt={img.filename}
                    className="w-full h-24 object-contain rounded-lg bg-white"
                  />
                  <div className="text-[11px] font-semibold clamp-1">
                    Trang {i + 1} ({img.cardCount} thẻ)
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Step 2: Select / Unselect individual students in chosen class(es) */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider p-muted">
              {cls ? 'Chọn thiếu nhi' : '2. Thiếu nhi trong lớp đã chọn'} ({pickedStudents.length}/{scopedStudents.length})
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setSelectedStudentIds(scopedStudents.map((s) => s.id))}
                className="btn-ghost px-2 py-1 text-xs font-semibold cursor-pointer"
              >
                Chọn hết
              </button>
              <button
                type="button"
                onClick={() => setSelectedStudentIds([])}
                className="btn-ghost px-2 py-1 text-xs font-semibold p-muted cursor-pointer"
              >
                Bỏ chọn
              </button>
            </div>
          </div>

          {scopedStudents.length > 0 && (
            <div className="relative">
              <MagnifyingGlass
                size={15}
                className="p-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <input
                type="text"
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                placeholder="Tìm tên thánh, họ tên hoặc mã em..."
                className="p-input w-full rounded-full pl-9 pr-3 py-2 text-xs"
              />
            </div>
          )}

          <div
            className="p-divider max-h-52 overflow-y-auto rounded-2xl"
            style={{ border: '1px solid var(--p-border)' }}
          >
            {scopedStudents.length === 0 ? (
              <div className="py-6 px-3 text-center text-xs p-muted">
                Hãy chọn ít nhất 1 lớp có thiếu nhi để xuất thẻ QR.
              </div>
            ) : visibleScopedStudents.length === 0 ? (
              <div className="py-6 px-3 text-center text-xs p-muted">
                Không tìm thấy thiếu nhi phù hợp với &ldquo;{studentSearch}&rdquo;.
              </div>
            ) : (
              visibleScopedStudents.map((p) => {
                const checked = selectedStudentIds.includes(p.id);
                const pCls = classes.find((c) => c.id === p.classId);
                return (
                  <div
                    key={p.id}
                    onClick={() => toggleStudent(p.id)}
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
                      <div className="text-xs p-muted clamp-1">
                        {p.saintName || '—'}
                        {!cls && pCls ? ` · ${pCls.name}` : ''}
                      </div>
                      <div className="text-sm font-semibold clamp-1">{getFullName(p)}</div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </BottomSheet>
  );
};
