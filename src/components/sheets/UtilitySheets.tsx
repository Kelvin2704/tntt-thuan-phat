import React, { useEffect, useState } from 'react';
import {
  Copy,
  DownloadSimple,
  FileCsv,
  Printer,
  QrCode,
  ShareNetwork,
} from '@phosphor-icons/react';
import { BottomSheet } from '../BottomSheet';
import { BrandLogo } from '../BrandLogo';
import { SearchableSelect } from '../SearchableSelect';
import { DIVISIONS, GRADES, INFO_CONTENT, PERSON_TYPES } from '../../data/constants';
import type { DivisionCode, InfoKey, ParishClass, Person, StudentSort } from '../../types/parish';
import { downloadClassCsv, getDisplayWithSaint, getFullName } from '../../utils/formatters';
import {
  canShareQrImages,
  downloadSingleQrCardPng,
  generateSingleQrCardImage,
  renderEmployeeQrCardDataUrl,
  shareQrImages,
  triggerBlobDownload,
} from '../../utils/qrCardExporter';

/* 1. Dropdown-First Filter Sheet (Grades & Classes open dedicated Searchable Bottom Sheets) */
interface FilterSheetProps {
  open: boolean;
  onClose: () => void;
  selectedDiv: DivisionCode;
  selectedGrade: string;
  selectedClass: string;
  sort: StudentSort;
  classes: ParishClass[];
  people: Person[];
  onChangeSort: (s: StudentSort) => void;
  onChangeGrade: (g: string) => void;
  onChangeClass: (c: string) => void;
  onReset: () => void;
}

export const FilterSheet: React.FC<FilterSheetProps> = ({
  open,
  onClose,
  selectedDiv,
  selectedGrade,
  selectedClass,
  sort,
  classes,
  people,
  onChangeSort,
  onChangeGrade,
  onChangeClass,
  onReset,
}) => {
  const allStudents = people.filter((p) => !PERSON_TYPES[p.personType].isStaff);
  const divGrades = selectedDiv === 'ALL' ? GRADES : GRADES.filter((g) => g.division === selectedDiv);
  const availClasses =
    selectedGrade !== 'ALL'
      ? classes.filter((c) => c.gradeId === selectedGrade)
      : selectedDiv === 'ALL'
        ? classes
        : classes.filter((c) => c.division === selectedDiv);

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Lọc & Sắp xếp"
      footer={
        <div className="grid grid-cols-2 gap-2.5">
          <button type="button" onClick={onReset} className="btn-ghost w-full py-3 text-sm font-semibold cursor-pointer">
            Đặt lại
          </button>
          <button type="button" onClick={onClose} className="btn-primary w-full py-3 text-sm font-semibold cursor-pointer">
            Áp dụng
          </button>
        </div>
      }
    >
      <div className={`div-${selectedDiv} space-y-4 text-sm pb-2`}>
        {/* Sort */}
        <div className="space-y-2">
          <div className="text-xs font-bold uppercase tracking-wider p-muted">Sắp xếp theo</div>
          <div className="grid grid-cols-2 p-1 rounded-full p-subtle">
            <button
              type="button"
              onClick={() => onChangeSort('NAME_ASC')}
              className={`py-2 rounded-full text-sm font-semibold transition cursor-pointer ${
                sort === 'NAME_ASC' ? 'p-surface p-shadow' : 'p-muted'
              }`}
            >
              Tên A → Z
            </button>
            <button
              type="button"
              onClick={() => onChangeSort('COMPLETENESS_ASC')}
              className={`py-2 rounded-full text-sm font-semibold transition cursor-pointer ${
                sort === 'COMPLETENESS_ASC' ? 'p-surface p-shadow' : 'p-muted'
              }`}
            >
              Thiếu tin trước
            </button>
          </div>
        </div>

        {/* Grades Dropdown → Dedicated Picker BottomSheet */}
        <div className="space-y-1.5">
          <label className="block text-xs font-bold uppercase tracking-wider p-muted">Khối</label>
          <SearchableSelect
            mode="single"
            value={selectedGrade}
            onChange={onChangeGrade}
            sheetTitle="Chọn khối lọc"
            searchPlaceholder="Tìm nhanh tên khối..."
            options={[
              { value: 'ALL', label: 'Tất cả khối', subtitle: 'Hiển thị toàn bộ khối trong ngành' },
              ...divGrades.map((g) => {
                const gClsIds = classes.filter((c) => c.gradeId === g.id).map((c) => c.id);
                const cnt = allStudents.filter((p) => p.classId && gClsIds.includes(p.classId)).length;
                return {
                  value: g.id,
                  label: g.name,
                  subtitle: DIVISIONS[g.division].shortName,
                  badgeText: `${cnt} em`,
                  avatarText: DIVISIONS[g.division].abbr,
                  divClass: `div-${g.division}`,
                };
              }),
            ]}
          />
        </div>

        {/* Classes Dropdown → Dedicated Picker BottomSheet */}
        <div className="space-y-1.5">
          <label className="block text-xs font-bold uppercase tracking-wider p-muted">Lớp học</label>
          <SearchableSelect
            mode="single"
            value={selectedClass}
            onChange={onChangeClass}
            sheetTitle="Chọn lớp học"
            searchPlaceholder="Tìm nhanh tên lớp..."
            options={[
              { value: 'ALL', label: `Mọi lớp (${availClasses.length} lớp)`, subtitle: 'Hiển thị tất cả các lớp phù hợp' },
              ...availClasses.map((c) => {
                const cnt = allStudents.filter((p) => p.classId === c.id).length;
                return {
                  value: c.id,
                  label: c.name,
                  subtitle: DIVISIONS[c.division].shortName,
                  badgeText: `${cnt} em`,
                  avatarText: c.short,
                  divClass: `div-${c.division}`,
                };
              }),
            ]}
          />
        </div>
      </div>
    </BottomSheet>
  );
};

/* 2. Employee-Card Style QR Sheet (Preview + Reliable PNG Download + iOS Share/Save) */
interface QrSheetProps {
  person: Person | null;
  cls?: ParishClass;
  onClose: () => void;
  onCopy: (text: string, msg: string) => void;
  onToast: (msg: string) => void;
}

export const QrSheet: React.FC<QrSheetProps> = ({ person, cls, onClose, onCopy, onToast }) => {
  const [cardUrl, setCardUrl] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!person) {
      setCardUrl('');
      return;
    }
    let alive = true;
    renderEmployeeQrCardDataUrl(person, cls).then((url) => {
      if (alive) setCardUrl(url);
    });
    return () => {
      alive = false;
    };
  }, [person, cls]);

  const handleDownload = async () => {
    if (!person || busy) return;
    setBusy(true);
    try {
      const ok = await downloadSingleQrCardPng(person, cls);
      onToast(
        ok
          ? `Đã tải thẻ QR của ${getFullName(person)}!`
          : 'Không tải được ảnh. Bạn hãy nhấn giữ trực tiếp lên ảnh thẻ để lưu.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleShare = async () => {
    if (!person || busy) return;
    setBusy(true);
    try {
      const img = await generateSingleQrCardImage(person, cls);
      if (!img) return;
      const shared = await shareQrImages([img], `Thẻ QR · ${getFullName(person)}`);
      if (!shared) {
        triggerBlobDownload(img.blob, img.filename);
        onToast(`Đã tải thẻ QR của ${getFullName(person)}!`);
      }
      window.setTimeout(() => URL.revokeObjectURL(img.objectUrl), 15000);
    } finally {
      setBusy(false);
    }
  };

  return (
    <BottomSheet
      open={Boolean(person)}
      onClose={onClose}
      title="Thẻ QR Định danh"
      footer={
        person && (
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onCopy(person.userId, `Đã sao chép ${person.userId}`)}
                className="btn-ghost w-full py-3 text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Copy size={16} /> Sao chép ID
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleDownload}
                className="btn-primary w-full py-3 text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <DownloadSimple size={16} weight="bold" /> {busy ? 'Đang tạo...' : 'Tải thẻ (.png)'}
              </button>
            </div>
            {canShareQrImages() && (
              <button
                type="button"
                disabled={busy}
                onClick={handleShare}
                className="btn-secondary w-full py-2.5 text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <ShareNetwork size={16} /> Lưu vào Ảnh / Chia sẻ
              </button>
            )}
          </div>
        )
      }
    >
      {person && (
        <div className="flex flex-col items-center py-1 space-y-2">
          {cardUrl ? (
            <>
              <img
                src={cardUrl}
                alt={`Thẻ QR ${getFullName(person)}`}
                className="w-64 max-w-full rounded-[22px] p-shadow"
              />
              <div className="text-xs p-muted text-center">
                Mẹo trên điện thoại: có thể nhấn giữ ảnh để lưu trực tiếp vào Thư viện.
              </div>
            </>
          ) : (
            <div className="w-64 h-80 rounded-[22px] p-subtle flex items-center justify-center text-sm p-muted">
              Đang tạo thẻ định danh...
            </div>
          )}
        </div>
      )}
    </BottomSheet>
  );
};

/* 3. Export Class Sheet (CSV + Print PDF + Employee QR Cards for 1 or many students!) */
interface ExportClassSheetProps {
  cls: ParishClass | null;
  students: Person[];
  onClose: () => void;
  onOpenBatchQr: () => void;
  onToast: (msg: string) => void;
}

export const ExportClassSheet: React.FC<ExportClassSheetProps> = ({
  cls,
  students,
  onClose,
  onOpenBatchQr,
  onToast,
}) => {
  return (
    <BottomSheet
      open={Boolean(cls)}
      onClose={onClose}
      title={cls ? `Tải xuống · ${cls.name}` : 'Tải xuống'}
      footer={
        cls && (
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenBatchQr();
              }}
              className="btn-primary w-full py-3 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <QrCode size={18} weight="bold" /> Tải thẻ QR định danh (1 hoặc nhiều em)
            </button>
            <button
              type="button"
              onClick={() => {
                downloadClassCsv(cls, students);
                onClose();
                onToast(`Đã tải danh sách lớp ${cls.name} (.csv)!`);
              }}
              className="btn-secondary w-full py-3 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <FileCsv size={18} /> Tải danh sách Excel / CSV
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                window.print();
              }}
              className="btn-ghost w-full py-2.5 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Printer size={18} /> In / Lưu PDF danh sách
            </button>
          </div>
        )
      }
    >
      {cls && (
        <p className="text-sm p-muted leading-relaxed clamp-2">
          Xuất thẻ QR điểm danh kiểu Employee Card hoặc danh sách <strong>{students.length} thiếu nhi</strong> lớp <strong>{cls.name}</strong>.
        </p>
      )}
    </BottomSheet>
  );
};

/* 4. Share Class Sheet */
interface ShareClassSheetProps {
  cls: ParishClass | null;
  students: Person[];
  staff: Person[];
  onClose: () => void;
  onCopy: (text: string, msg: string) => void;
}

export const ShareClassSheet: React.FC<ShareClassSheetProps> = ({ cls, students, staff, onClose, onCopy }) => {
  const boys = students.filter((s) => s.gender === 'Nam').length;
  const girls = students.length - boys;
  const summaryText = cls
    ? [
        `ĐOÀN TNTT THUẬN PHÁT · LỚP ${cls.name.toUpperCase()} (2026–2027)`,
        `Phòng: ${cls.room || '—'} · Sĩ số: ${students.length} em (${boys} Nam, ${girls} Nữ)`,
        staff.length ? `GLV phụ trách: ${staff.map(getDisplayWithSaint).join(', ')}` : '',
        '',
        ...students
          .slice()
          .sort((a, b) => a.firstName.localeCompare(b.firstName, 'vi'))
          .map((s, i) => `${i + 1}. ${getDisplayWithSaint(s)}`),
      ]
        .filter((line, idx) => line !== '' || idx === 3)
        .join('\n')
    : '';

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: `Lớp ${cls?.name}`, text: summaryText });
        onClose();
        return;
      } catch {
        // fallback to copy
      }
    }
    onCopy(summaryText, 'Đã sao chép danh sách lớp để gửi Zalo!');
    onClose();
  };

  return (
    <BottomSheet
      open={Boolean(cls)}
      onClose={onClose}
      title={cls ? `Chia sẻ ${cls.name}` : 'Chia sẻ'}
      footer={
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => {
              onCopy(summaryText, 'Đã sao chép danh sách lớp!');
              onClose();
            }}
            className="btn-ghost w-full py-3 text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Copy size={16} /> Sao chép
          </button>
          <button
            type="button"
            onClick={handleNativeShare}
            className="btn-primary w-full py-3 text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <ShareNetwork size={16} /> Chia sẻ
          </button>
        </div>
      }
    >
      <pre
        className="text-xs p-3.5 rounded-2xl whitespace-pre-wrap font-sans leading-relaxed max-h-60 overflow-y-auto"
        style={{ background: 'var(--p-subtle)' }}
      >
        {summaryText}
      </pre>
    </BottomSheet>
  );
};

/* 5. Reusable Overflow "More" Action Menu Sheet */
export interface MoreActionItem {
  label: string;
  desc?: string;
  icon: React.ReactNode;
  destructive?: boolean;
  onClick: () => void;
}

interface ActionMenuSheetProps {
  open: boolean;
  title: string;
  items: MoreActionItem[];
  onClose: () => void;
}

export const ActionMenuSheet: React.FC<ActionMenuSheetProps> = ({ open, title, items, onClose }) => {
  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <button type="button" onClick={onClose} className="btn-ghost w-full py-2.5 text-sm font-semibold cursor-pointer">
          Đóng
        </button>
      }
    >
      <div className="p-divider">
        {items.map((item, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => {
              onClose();
              item.onClick();
            }}
            className="list-row w-full py-3 px-2 flex items-center gap-3 text-left cursor-pointer"
            style={item.destructive ? { color: 'var(--p-error)' } : undefined}
          >
            <span className="shrink-0">{item.icon}</span>
            <div className="min-w-0 flex-1">
              <div className="text-[15px] font-semibold clamp-1">{item.label}</div>
              {item.desc && <div className="text-xs p-muted clamp-1">{item.desc}</div>}
            </div>
          </button>
        ))}
      </div>
    </BottomSheet>
  );
};

/* 6. Info / About Sheet */
interface InfoSheetProps {
  infoKey: InfoKey | null;
  onClose: () => void;
}

export const InfoSheet: React.FC<InfoSheetProps> = ({ infoKey, onClose }) => {
  const item = infoKey ? INFO_CONTENT[infoKey] : null;
  return (
    <BottomSheet
      open={Boolean(item)}
      onClose={onClose}
      title={item?.title || 'Thông tin'}
      footer={
        <button
          type="button"
          onClick={onClose}
          className="btn-primary w-full py-3 text-sm font-semibold cursor-pointer"
        >
          Đã hiểu
        </button>
      }
    >
      <div className="space-y-3">
        {infoKey === 'about' && (
          <div className="flex items-center gap-3 pb-1">
            <BrandLogo size={50} />
            <div className="min-w-0">
              <div className="text-base font-bold clamp-1">Đoàn Thiếu Nhi Thánh Thể Thuận Phát</div>
              <div className="text-xs p-muted clamp-1">Liên Đoàn Anrê Phú Yên · TGP Sài Gòn</div>
            </div>
          </div>
        )}
        <p className="text-sm p-muted leading-relaxed">{item?.body}</p>
      </div>
    </BottomSheet>
  );
};
