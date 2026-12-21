import React from 'react';
import {
  Copy,
  FileCsv,
  Printer,
  ShareNetwork,
  Sparkle,
  Trash,
} from '@phosphor-icons/react';
import { BottomSheet } from '../BottomSheet';
import { BrandLogo } from '../BrandLogo';
import { QrCodeSvg } from '../QrCodeSvg';
import { GRADES, INFO_CONTENT, PERSON_TYPES } from '../../data/constants';
import type { DivisionCode, InfoKey, ParishClass, Person, StudentSort } from '../../types/parish';
import { downloadClassCsv, getDisplayWithSaint, getFullName } from '../../utils/formatters';

/* 1. Filter Sheet */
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
          <button type="button" onClick={onReset} className="btn-ghost w-full py-3 text-[15px] font-semibold cursor-pointer">
            Đặt lại
          </button>
          <button type="button" onClick={onClose} className="btn-primary w-full py-3 text-[15px] font-semibold cursor-pointer">
            Áp dụng
          </button>
        </div>
      }
    >
      <div className={`div-${selectedDiv} space-y-4 text-sm pb-2`}>
        <div className="space-y-2">
          <div className="font-semibold p-muted">Sắp xếp theo</div>
          <div className="grid grid-cols-2 p-1 rounded-full p-subtle">
            <button
              type="button"
              onClick={() => onChangeSort('NAME_ASC')}
              className={`py-2.5 rounded-full text-[15px] font-semibold cursor-pointer ${
                sort === 'NAME_ASC' ? 'p-surface p-shadow' : 'p-muted'
              }`}
            >
              Tên A → Z
            </button>
            <button
              type="button"
              onClick={() => onChangeSort('COMPLETENESS_ASC')}
              className={`py-2.5 rounded-full text-[15px] font-semibold cursor-pointer ${
                sort === 'COMPLETENESS_ASC' ? 'p-surface p-shadow' : 'p-muted'
              }`}
            >
              Thiếu tin trước
            </button>
          </div>
        </div>

        <div className="space-y-2">
          <div className="font-semibold p-muted">Khối</div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => onChangeGrade('ALL')}
              className={`drill-chip ${selectedGrade === 'ALL' ? 'is-active' : ''}`}
            >
              Tất cả khối
            </button>
            {divGrades.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => onChangeGrade(g.id)}
                className={`drill-chip ${selectedGrade === g.id ? 'is-active' : ''}`}
              >
                {g.name}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <div className="font-semibold p-muted">Lớp cụ thể</div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => onChangeClass('ALL')}
              className={`drill-chip ${selectedClass === 'ALL' ? 'is-active' : ''}`}
            >
              Mọi lớp
            </button>
            {availClasses.map((c) => {
              const cnt = allStudents.filter((p) => p.classId === c.id).length;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onChangeClass(c.id)}
                  className={`drill-chip ${selectedClass === c.id ? 'is-active' : ''}`}
                >
                  <span>{c.name}</span>
                  <span className="drill-badge">{cnt}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </BottomSheet>
  );
};

/* 2. QR Card Sheet */
interface QrSheetProps {
  person: Person | null;
  onClose: () => void;
  onCopy: (text: string, msg: string) => void;
}

export const QrSheet: React.FC<QrSheetProps> = ({ person, onClose, onCopy }) => {
  return (
    <BottomSheet
      open={Boolean(person)}
      onClose={onClose}
      title="Thẻ QR Định danh"
      footer={
        person && (
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => onCopy(person.userId, `Đã sao chép ${person.userId}`)}
              className="btn-ghost w-full py-3 text-[15px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Copy size={17} /> Sao chép mã
            </button>
            <button
              type="button"
              onClick={onClose}
              className="btn-primary w-full py-3 text-[15px] font-semibold cursor-pointer"
            >
              Xong
            </button>
          </div>
        )
      }
    >
      {person && (
        <div className="flex flex-col items-center text-center space-y-3 py-2">
          <div>
            <div className="text-sm p-muted">{person.saintName || ''}</div>
            <div className="text-lg font-bold">{getFullName(person)}</div>
          </div>
          <div
            className="w-48 h-48 p-2.5 rounded-[20px] bg-white p-shadow"
            style={{ border: '1px solid var(--p-border)' }}
          >
            <QrCodeSvg value={person.userId} />
          </div>
          <div className="font-mono text-sm font-bold tracking-wider">{person.userId}</div>
        </div>
      )}
    </BottomSheet>
  );
};

/* 3. Export Class Sheet */
interface ExportClassSheetProps {
  cls: ParishClass | null;
  students: Person[];
  onClose: () => void;
  onToast: (msg: string) => void;
}

export const ExportClassSheet: React.FC<ExportClassSheetProps> = ({ cls, students, onClose, onToast }) => {
  return (
    <BottomSheet
      open={Boolean(cls)}
      onClose={onClose}
      title={cls ? `Tải danh sách ${cls.name}` : 'Tải danh sách'}
      footer={
        cls && (
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => {
                downloadClassCsv(cls, students);
                onClose();
                onToast(`Đã tải danh sách lớp ${cls.name} (.csv)!`);
              }}
              className="btn-primary w-full py-3 text-[15px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <FileCsv size={18} /> Tải file Excel / CSV
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                window.print();
              }}
              className="btn-secondary w-full py-3 text-[15px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Printer size={18} /> In / Lưu PDF
            </button>
          </div>
        )
      }
    >
      {cls && (
        <p className="text-[15px] p-muted leading-relaxed">
          Xuất danh sách <strong>{students.length} thiếu nhi</strong> lớp <strong>{cls.name}</strong> (năm học 2026–2027) để lưu trữ hoặc in ấn.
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
            className="btn-ghost w-full py-3 text-[15px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Copy size={17} /> Sao chép
          </button>
          <button
            type="button"
            onClick={handleNativeShare}
            className="btn-primary w-full py-3 text-[15px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <ShareNetwork size={17} /> Chia sẻ
          </button>
        </div>
      }
    >
      <pre
        className="text-sm p-3.5 rounded-2xl whitespace-pre-wrap font-sans leading-relaxed max-h-60 overflow-y-auto"
        style={{ background: 'var(--p-subtle)' }}
      >
        {summaryText}
      </pre>
    </BottomSheet>
  );
};

/* 5. Data Control Sheet (Demo Seed / Clear All) */
interface DataControlSheetProps {
  open: boolean;
  onClose: () => void;
  classCount: number;
  studentCount: number;
  staffCount: number;
  onLoadDemo: () => void;
  onClearAll: () => void;
}

export const DataControlSheet: React.FC<DataControlSheetProps> = ({
  open,
  onClose,
  classCount,
  studentCount,
  staffCount,
  onLoadDemo,
  onClearAll,
}) => {
  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Quản lý dữ liệu Demo"
      footer={
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => {
              onClose();
              onLoadDemo();
            }}
            className="btn-primary w-full py-3 text-[15px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Sparkle size={17} weight="bold" /> Nạp lại dữ liệu mẫu (23 lớp)
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onClearAll();
            }}
            className="btn-destructive-ghost w-full py-3 text-[15px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            style={{ background: 'rgba(220,38,38,0.08)', color: '#DC2626' }}
          >
            <Trash size={17} /> Xóa sạch dữ liệu (về trống)
          </button>
        </div>
      }
    >
      <p className="text-[15px] p-muted leading-relaxed">
        Hiện đang lưu cục bộ trên trình duyệt: <strong>{classCount} lớp</strong> ·{' '}
        <strong>{studentCount} thiếu nhi</strong> · <strong>{staffCount} Cha/Sơ/Thầy/GLV</strong>.
      </p>
    </BottomSheet>
  );
};

/* 6. Info / About Sheet */
interface InfoSheetProps {
  infoKey: InfoKey | null;
  onClose: () => void;
  isEmpty: boolean;
  onLoadDemo: () => void;
  onClearAll: () => void;
}

export const InfoSheet: React.FC<InfoSheetProps> = ({
  infoKey,
  onClose,
  isEmpty,
  onLoadDemo,
  onClearAll,
}) => {
  const item = infoKey ? INFO_CONTENT[infoKey] : null;
  return (
    <BottomSheet
      open={Boolean(item)}
      onClose={onClose}
      title={item?.title || 'Thông tin'}
      footer={
        infoKey === 'about' ? (
          <div className="space-y-2">
            {isEmpty ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onLoadDemo();
                }}
                className="btn-primary w-full py-3 text-[15px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Sparkle size={17} weight="bold" /> Nạp dữ liệu mẫu (Demo)
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onClearAll();
                }}
                className="btn-destructive-ghost w-full py-3 text-[15px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                style={{ background: 'rgba(220,38,38,0.08)', color: '#DC2626' }}
              >
                <Trash size={17} /> Xóa sạch dữ liệu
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
        ) : (
          <button
            type="button"
            onClick={onClose}
            className="btn-primary w-full py-3 text-[15px] font-semibold cursor-pointer"
          >
            Đã hiểu
          </button>
        )
      }
    >
      <div className="space-y-3">
        {infoKey === 'about' && (
          <div className="flex items-center gap-3 pb-1">
            <BrandLogo size={54} />
            <div>
              <div className="text-base font-bold">Đoàn Thiếu Nhi Thánh Thể Thuận Phát</div>
              <div className="text-sm p-muted">Liên Đoàn Anrê Phú Yên · TGP Sài Gòn</div>
            </div>
          </div>
        )}
        <p className="text-[15px] p-muted leading-relaxed">{item?.body}</p>
      </div>
    </BottomSheet>
  );
};
