import React from 'react';
import {
  BookOpenText,
  BookmarkSimple,
  CalendarSlash,
  CaretRight,
  GraduationCap,
  IdentificationBadge,
  QrCode,
  Sparkle,
  UploadSimple,
  UsersThree,
} from '@phosphor-icons/react';
import { BrandLogo } from '../components/BrandLogo';
import { DIVISIONS, PERSON_TYPES, STUDENT_DIV_CODES } from '../data/constants';
import type { DivisionCode, ParishClass, Person } from '../types/parish';
import { analyzeProfile } from '../utils/formatters';

interface HomePageProps {
  classes: ParishClass[];
  people: Person[];
  assignedClassCount: number;
  onLoadDemo: () => void;
  onOpenImport: () => void;
  onOpenCreateClass: () => void;
  onOpenCreatePerson: () => void;
  onGoClasses: (div: DivisionCode) => void;
  onGoStudents: () => void;
  onGoStaff: () => void;
  onOpenHolidays: () => void;
  onOpenQrBatch: () => void;
  onOpenMyClasses: () => void;
  onOpenYearEnd: () => void;
  onOpenGuide: () => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  classes,
  people,
  assignedClassCount,
  onLoadDemo,
  onOpenImport,
  onOpenCreateClass,
  onOpenCreatePerson,
  onGoClasses,
  onGoStudents,
  onGoStaff,
  onOpenHolidays,
  onOpenQrBatch,
  onOpenMyClasses,
  onOpenYearEnd,
  onOpenGuide,
}) => {
  const isEmpty = classes.length === 0 && people.length === 0;
  const students = people.filter((p) => !PERSON_TYPES[p.personType].isStaff);
  const staff = people.filter((p) => PERSON_TYPES[p.personType].isStaff);
  const completeStudents = students.filter((p) => analyzeProfile(p).pct === 100).length;

  const quickItems = [
    {
      id: 'students',
      label: 'Thiếu nhi',
      icon: UsersThree,
      bg: 'rgba(37, 99, 235, 0.12)',
      fg: '#2563EB',
      onClick: onGoStudents,
    },
    {
      id: 'staff',
      label: 'Ban Giáo Lý',
      icon: IdentificationBadge,
      bg: 'rgba(220, 38, 38, 0.12)',
      fg: '#DC2626',
      onClick: onGoStaff,
    },
    {
      id: 'holidays',
      label: 'Ngày nghỉ',
      icon: CalendarSlash,
      bg: 'rgba(147, 51, 234, 0.12)',
      fg: '#9333EA',
      onClick: onOpenHolidays,
    },
    {
      id: 'import',
      label: 'Nhập lớp',
      icon: UploadSimple,
      bg: 'rgba(22, 163, 74, 0.12)',
      fg: '#16A34A',
      onClick: onOpenImport,
    },
    {
      id: 'qr-batch',
      label: 'Tải thẻ QR',
      icon: QrCode,
      bg: 'var(--p-brand-soft)',
      fg: 'var(--p-brand-text)',
      onClick: onOpenQrBatch,
    },
    {
      id: 'my-classes',
      label: assignedClassCount > 0 ? `Lớp (${assignedClassCount})` : 'Lớp của tôi',
      icon: BookmarkSimple,
      bg: 'rgba(217, 119, 6, 0.14)',
      fg: '#D97706',
      onClick: onOpenMyClasses,
    },
    {
      id: 'year-end',
      label: 'Xét cuối năm',
      icon: GraduationCap,
      bg: 'rgba(13, 148, 136, 0.13)',
      fg: '#0D9488',
      onClick: onOpenYearEnd,
    },
    {
      id: 'guide',
      label: 'Hướng dẫn',
      icon: BookOpenText,
      bg: 'rgba(79, 70, 229, 0.12)',
      fg: '#4F46E5',
      onClick: onOpenGuide,
    },
  ];

  const renderQuickAccessSection = () => (
    <section className="p-surface rounded-[22px] p-4 p-shadow space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold clamp-1">Truy cập nhanh</h2>
        {students.length > 0 && (
          <span className="st-pill st-success shrink-0">
            {completeStudents}/{students.length} hồ sơ đủ
          </span>
        )}
      </div>

      {/* 2 rows × 4 columns borderless icon-on-top grid */}
      <div className="grid grid-cols-4 gap-x-2 gap-y-3.5 pt-0.5">
        {quickItems.map(({ id, label, icon: Icon, bg, fg, onClick }) => (
          <button
            key={id}
            type="button"
            onClick={onClick}
            className="flex flex-col items-center justify-start gap-1.5 py-1 rounded-2xl cursor-pointer active:scale-95 transition-transform"
          >
            <span
              className="w-11 h-11 rounded-[16px] flex items-center justify-center shrink-0"
              style={{ background: bg, color: fg }}
            >
              <Icon size={22} weight="fill" />
            </span>
            <span className="text-[12px] font-semibold leading-tight text-center clamp-2 px-0.5">
              {label}
            </span>
          </button>
        ))}
      </div>
    </section>
  );

  if (isEmpty) {
    return (
      <div className="page-enter px-4 pt-4 pb-28 space-y-4">
        <section className="p-surface rounded-[24px] p-5 p-shadow text-center space-y-4">
          <div className="flex justify-center">
            <BrandLogo size={76} className="shadow-md ring-2 ring-black/5 dark:ring-white/10" />
          </div>
          <div className="space-y-1.5">
            <div className="text-xs font-bold uppercase tracking-wider p-muted clamp-1">
              Liên Đoàn Anrê Phú Yên · TGP Sài Gòn
            </div>
            <h1 className="text-xl font-bold tracking-tight clamp-1">Đoàn TNTT Thuận Phát</h1>
            <p className="text-sm p-muted leading-relaxed max-w-md mx-auto clamp-2">
              Chưa có dữ liệu. Nhập danh sách từ file/đường dẫn hoặc nạp nhanh bộ dữ liệu mẫu để trải nghiệm ngay.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-1 max-w-md mx-auto">
            <button
              type="button"
              onClick={onLoadDemo}
              className="btn-primary w-full sm:flex-1 py-2.5 px-4 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Sparkle size={17} weight="bold" />
              <span className="clamp-1">Nạp dữ liệu mẫu</span>
            </button>
            <button
              type="button"
              onClick={onOpenImport}
              className="btn-secondary w-full sm:flex-1 py-2.5 px-4 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <UploadSimple size={17} />
              <span className="clamp-1">Nhập file / Link</span>
            </button>
          </div>

          <div className="flex items-center justify-center gap-4 pt-1 text-sm">
            <button
              type="button"
              onClick={onOpenCreateClass}
              className="btn-ghost px-3 py-1.5 font-semibold cursor-pointer"
              style={{ color: 'var(--p-brand-text)' }}
            >
              + Tạo lớp
            </button>
            <button
              type="button"
              onClick={onOpenCreatePerson}
              className="btn-ghost px-3 py-1.5 font-semibold p-muted cursor-pointer"
            >
              + Thêm hồ sơ
            </button>
          </div>
        </section>

        {renderQuickAccessSection()}

        <section className="p-surface rounded-[22px] p-4 p-shadow space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold">5 Ngành TNTT</h2>
            <span className="text-xs p-muted">0 lớp</span>
          </div>
          <div className="p-divider">
            {STUDENT_DIV_CODES.map((code) => {
              const d = DIVISIONS[code];
              return (
                <div
                  key={code}
                  onClick={() => onGoClasses(code)}
                  className={`div-${code} list-row py-2.5 flex items-center justify-between gap-3 cursor-pointer`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-full d-avatar flex items-center justify-center font-bold text-xs shrink-0">
                      {d.abbr}
                    </div>
                    <div className="min-w-0">
                      <div className="text-[15px] font-semibold clamp-1">{d.shortName}</div>
                      <div className="text-xs p-muted clamp-1">0 lớp · Màu {d.colorLabel}</div>
                    </div>
                  </div>
                  <CaretRight size={16} className="p-muted shrink-0" />
                </div>
              );
            })}
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="page-enter px-4 pt-4 pb-28 space-y-4">
      {/* KPI Summary Card */}
      <section className="p-surface rounded-[22px] p-4 p-shadow grid grid-cols-3 text-center">
        <button type="button" onClick={() => onGoClasses('ALL')} className="cursor-pointer py-1">
          <div className="text-xl font-bold tabular-nums" style={{ color: 'var(--p-brand-text)' }}>
            {classes.length}
          </div>
          <div className="text-xs p-muted mt-0.5 clamp-1">Lớp học</div>
        </button>
        <button
          type="button"
          onClick={onGoStudents}
          className="cursor-pointer py-1"
          style={{ borderLeft: '1px solid var(--p-divider)', borderRight: '1px solid var(--p-divider)' }}
        >
          <div className="text-xl font-bold tabular-nums">{students.length}</div>
          <div className="text-xs p-muted mt-0.5 clamp-1">Thiếu nhi</div>
        </button>
        <button type="button" onClick={onGoStaff} className="cursor-pointer py-1">
          <div className="text-xl font-bold tabular-nums">{staff.length}</div>
          <div className="text-xs p-muted mt-0.5 clamp-1">Cha · Sơ · GLV</div>
        </button>
      </section>

      {/* Borderless 4x2 Quick Access Icon Grid */}
      {renderQuickAccessSection()}

      {/* 5 TNTT Divisions with 2-letter Abbr & Class Count Only */}
      <section className="p-surface rounded-[22px] p-4 p-shadow space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold clamp-1">Các khối ngành TNTT</h2>
          <button
            type="button"
            onClick={() => onGoClasses('ALL')}
            className="btn-ghost px-2.5 py-1 text-xs font-semibold cursor-pointer shrink-0"
            style={{ color: 'var(--p-brand-text)' }}
          >
            Xem tất cả
          </button>
        </div>
        <div className="p-divider">
          {STUDENT_DIV_CODES.map((code) => {
            const d = DIVISIONS[code];
            const divClasses = classes.filter((c) => c.division === code);
            const divStudents = students.filter((s) => s.division === code);
            return (
              <div
                key={code}
                onClick={() => onGoClasses(code)}
                className={`div-${code} list-row py-3 flex items-center justify-between gap-3 cursor-pointer`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-full d-avatar flex items-center justify-center font-bold text-xs shrink-0">
                    {d.abbr}
                  </div>
                  <div className="min-w-0">
                    <div className="text-[15px] font-semibold clamp-1">{d.shortName}</div>
                    <div className="text-xs p-muted clamp-1">{divClasses.length} lớp</div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="d-pill px-2.5 py-0.5 rounded-full text-xs font-bold tabular-nums">
                    {divStudents.length} em
                  </span>
                  <CaretRight size={16} className="p-muted" />
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
