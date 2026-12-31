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
import type { EffectiveAccess } from '../utils/permissions';

interface HomePageProps {
  classes: ParishClass[];
  people: Person[];
  assignedClasses?: ParishClass[];
  assignedClassCount: number;
  parishName?: string;
  parishDiocese?: string;
  parishLogoUrl?: string;
  academicYear?: string;
  access?: EffectiveAccess;
  onLoadDemo: () => void;
  onOpenImport: () => void;
  onOpenCreateClass: () => void;
  onOpenCreatePerson: () => void;
  onGoClasses: (div: DivisionCode) => void;
  onOpenClassDetail: (classId: string) => void;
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
  assignedClasses = [],
  assignedClassCount,
  parishName = 'Đoàn TNTT Thuận Phát',
  parishDiocese = 'Liên Đoàn Anrê Phú Yên · TGP Sài Gòn',
  parishLogoUrl,
  academicYear = '2025-2026',
  access,
  onLoadDemo,
  onOpenImport,
  onOpenCreateClass,
  onOpenCreatePerson,
  onGoClasses,
  onOpenClassDetail,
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

  const can = (k: Parameters<EffectiveAccess['can']>[0]) => (access ? access.can(k) : true);
  const visibleDivCodes = access ? access.getVisibleDivisions(classes) : STUDENT_DIV_CODES;
  const myCount = assignedClasses.length || assignedClassCount;

  const quickItems = [
    {
      id: 'students',
      label: 'Thiếu nhi',
      icon: UsersThree,
      gradient: 'linear-gradient(135deg, #60A5FA 0%, #3B82F6 50%, #1D4ED8 100%)',
      glow: 'rgba(37, 99, 235, 0.38)',
      show: can('viewStudents'),
      onClick: onGoStudents,
    },
    {
      id: 'staff',
      label: 'Ban Giáo Lý',
      icon: IdentificationBadge,
      gradient: 'linear-gradient(135deg, #F87171 0%, #EF4444 50%, #B91C1C 100%)',
      glow: 'rgba(220, 38, 38, 0.36)',
      show: can('viewStaff'),
      onClick: onGoStaff,
    },
    {
      id: 'holidays',
      label: 'Ngày nghỉ',
      icon: CalendarSlash,
      gradient: 'linear-gradient(135deg, #C084FC 0%, #9333EA 55%, #7E22CE 100%)',
      glow: 'rgba(147, 51, 234, 0.36)',
      show: can('manageHolidays'),
      onClick: onOpenHolidays,
    },
    {
      id: 'import',
      label: 'Nhập lớp',
      icon: UploadSimple,
      gradient: 'linear-gradient(135deg, #4ADE80 0%, #16A34A 55%, #15803D 100%)',
      glow: 'rgba(22, 163, 74, 0.36)',
      show: can('bulkImport'),
      onClick: onOpenImport,
    },
    {
      id: 'qr-batch',
      label: 'Tải thẻ QR',
      icon: QrCode,
      gradient: 'linear-gradient(135deg, #475569 0%, #334155 55%, #1E293B 100%)',
      glow: 'rgba(30, 41, 59, 0.36)',
      show: can('exportDataAndQr'),
      onClick: onOpenQrBatch,
    },
    {
      id: 'my-classes',
      label: myCount > 0 ? `Lớp (${myCount})` : 'Lớp của tôi',
      icon: BookmarkSimple,
      gradient: 'linear-gradient(135deg, #FB923C 0%, #F97316 55%, #EA580C 100%)',
      glow: 'rgba(234, 88, 12, 0.38)',
      show: true,
      onClick: () => {
        if (assignedClasses.length === 1) {
          onOpenClassDetail(assignedClasses[0].id);
        } else {
          onOpenMyClasses();
        }
      },
    },
    {
      id: 'year-end',
      label: 'Xét cuối năm',
      icon: GraduationCap,
      gradient: 'linear-gradient(135deg, #34D399 0%, #14B8A6 52%, #0F766E 100%)',
      glow: 'rgba(13, 148, 136, 0.36)',
      show: can('yearEndPromotion'),
      onClick: onOpenYearEnd,
    },
    {
      id: 'guide',
      label: 'Hướng dẫn',
      icon: BookOpenText,
      gradient: 'linear-gradient(135deg, #FBBF24 0%, #F59E0B 52%, #D97706 100%)',
      glow: 'rgba(217, 119, 6, 0.36)',
      show: true,
      onClick: onOpenGuide,
    },
  ].filter((item) => item.show);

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

      {/* Borderless icon-on-top 4-column grid with vibrant gradient squircles */}
      <div className="grid grid-cols-4 gap-x-2 gap-y-3.5 pt-0.5">
        {quickItems.map(({ id, label, icon: Icon, gradient, glow, onClick }) => (
          <button
            key={id}
            type="button"
            onClick={onClick}
            className="flex flex-col items-center justify-start gap-2 py-1 rounded-2xl cursor-pointer active:scale-95 transition-transform"
          >
            <span
              className="w-12 h-12 rounded-[16px] flex items-center justify-center shrink-0 text-white"
              style={{
                background: gradient,
                boxShadow: `0 8px 16px -5px ${glow}, inset 0 1px 0 rgba(255, 255, 255, 0.32)`,
              }}
            >
              <Icon size={23} weight="fill" />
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
      <div className="page-enter px-4 pt-4 pb-6 space-y-4">
        <section className="p-surface rounded-[24px] p-5 p-shadow text-center space-y-4">
          <div className="flex justify-center">
            <BrandLogo
              size={76}
              src={parishLogoUrl}
              alt={`Logo ${parishName}`}
              className="shadow-md ring-2 ring-black/5 dark:ring-white/10"
            />
          </div>
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold tabular-nums" style={{ background: 'var(--p-brand-soft)', color: 'var(--p-brand-text)' }}>
              <GraduationCap size={14} weight="bold" />
              <span>Niên khóa {academicYear.replace('-', '–')}</span>
            </div>
            <div className="text-xs font-bold uppercase tracking-wider p-muted clamp-1">
              {parishDiocese}
            </div>
            <h1 className="text-xl font-bold tracking-tight clamp-1">{parishName}</h1>
            <p className="text-sm p-muted leading-relaxed max-w-md mx-auto clamp-2">
              {access && access.scopeType !== 'ALL'
                ? 'Chưa có lớp nào trong phạm vi phân công của bạn. Vui lòng liên hệ Ban Điều Hành hoặc Ngành trưởng.'
                : 'Chưa có dữ liệu. Nhập danh sách từ file/đường dẫn hoặc nạp nhanh bộ dữ liệu mẫu để trải nghiệm ngay.'}
            </p>
          </div>

          {(can('manageSystemData') || can('bulkImport')) && (
            <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-1 max-w-md mx-auto">
              {can('manageSystemData') && (
                <button
                  type="button"
                  onClick={onLoadDemo}
                  className="btn-primary w-full sm:flex-1 py-2.5 px-4 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Sparkle size={17} weight="bold" />
                  <span className="clamp-1">Nạp dữ liệu mẫu</span>
                </button>
              )}
              {can('bulkImport') && (
                <button
                  type="button"
                  onClick={onOpenImport}
                  className="btn-secondary w-full sm:flex-1 py-2.5 px-4 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <UploadSimple size={17} />
                  <span className="clamp-1">Nhập file / Link</span>
                </button>
              )}
            </div>
          )}

          {(can('createEditClass') || can('createEditStudent')) && (
            <div className="flex items-center justify-center gap-4 pt-1 text-sm">
              {can('createEditClass') && (
                <button
                  type="button"
                  onClick={onOpenCreateClass}
                  className="btn-ghost px-3 py-1.5 font-semibold cursor-pointer"
                  style={{ color: 'var(--p-brand-text)' }}
                >
                  + Tạo lớp
                </button>
              )}
              {can('createEditStudent') && (
                <button
                  type="button"
                  onClick={onOpenCreatePerson}
                  className="btn-ghost px-3 py-1.5 font-semibold p-muted cursor-pointer"
                >
                  + Thêm hồ sơ
                </button>
              )}
            </div>
          )}
        </section>

        {renderQuickAccessSection()}

        {visibleDivCodes.length > 0 && (
          <section className="p-surface rounded-[22px] p-4 p-shadow space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold">
                {visibleDivCodes.length === 5 ? '5 Ngành TNTT' : 'Ngành trong phạm vi'}
              </h2>
              <span className="text-xs p-muted">0 lớp</span>
            </div>
            <div className="p-divider">
              {visibleDivCodes.map((code) => {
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
        )}
      </div>
    );
  }

  return (
    <div className="page-enter px-4 pt-4 pb-6 space-y-4">
      {/* KPI Summary Card with Academic Year (Niên khóa) Header */}
      <section className="p-surface rounded-[22px] p-4 p-shadow space-y-3">
        <div
          className="flex items-center justify-between gap-2 pb-2.5"
          style={{ borderBottom: '1px solid var(--p-divider)' }}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
              style={{ background: 'var(--p-brand-soft)', color: 'var(--p-brand-text)' }}
            >
              <GraduationCap size={15} weight="bold" />
            </span>
            <div className="min-w-0">
              <div className="text-xs font-bold leading-tight clamp-1">
                Niên khóa {academicYear.replace('-', '–')}
              </div>
              <div className="text-[11px] p-muted leading-tight clamp-1">{parishName}</div>
            </div>
          </div>
          <span
            className="px-2.5 py-1 rounded-full text-[11px] font-bold tabular-nums shrink-0"
            style={{ background: 'var(--p-brand-soft)', color: 'var(--p-brand-text)' }}
          >
            Năm học hiện tại
          </span>
        </div>

        <div className="grid grid-cols-3 text-center">
          <button type="button" onClick={() => onGoClasses('ALL')} className="cursor-pointer py-1">
            <div className="text-xl font-bold tabular-nums" style={{ color: 'var(--p-brand-text)' }}>
              {classes.length}
            </div>
            <div className="text-xs p-muted mt-0.5 clamp-1">
              {access && access.scopeType === 'CLASSES' ? 'Lớp của bạn' : 'Lớp học'}
            </div>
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
          <button
            type="button"
            onClick={can('viewStaff') ? onGoStaff : undefined}
            className={can('viewStaff') ? 'cursor-pointer py-1' : 'py-1'}
          >
            <div className="text-xl font-bold tabular-nums">{staff.length}</div>
            <div className="text-xs p-muted mt-0.5 clamp-1">Ban Giáo Lý</div>
          </button>
        </div>
      </section>

      {/* Borderless Quick Access Icon Grid */}
      {renderQuickAccessSection()}

      {/* Direct Assigned Classes — 1-tap straight into ClassDetailPage */}
      {assignedClasses.length > 0 && (
        <section className="p-surface rounded-[22px] p-4 p-shadow space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold clamp-1">Lớp tôi phụ trách</h2>
            <button
              type="button"
              onClick={onOpenMyClasses}
              className="btn-ghost px-2.5 py-1 text-xs font-semibold cursor-pointer shrink-0"
              style={{ color: 'var(--p-brand-text)' }}
            >
              {can('createEditClass') ? 'Quản lý' : 'Xem tất cả'}
            </button>
          </div>
          <div className="p-divider">
            {assignedClasses.map((cls) => {
              const d = DIVISIONS[cls.division];
              const clsStudents = students.filter((s) => s.classId === cls.id).length;
              return (
                <button
                  key={cls.id}
                  type="button"
                  onClick={() => onOpenClassDetail(cls.id)}
                  className={`div-${cls.division} list-row w-full py-3 flex items-center justify-between gap-3 text-left cursor-pointer`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-full d-avatar flex items-center justify-center font-bold text-xs shrink-0">
                      {cls.short}
                    </div>
                    <div className="min-w-0">
                      <div className="text-[15px] font-semibold clamp-1">{cls.name}</div>
                      <div className="text-xs p-muted clamp-1">{d.shortName}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="d-pill px-2.5 py-0.5 rounded-full text-xs font-bold tabular-nums">
                      {clsStudents} em
                    </span>
                    <CaretRight size={16} className="p-muted" />
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Scoped TNTT Divisions */}
      {visibleDivCodes.length > 0 && (
        <section className="p-surface rounded-[22px] p-4 p-shadow space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold clamp-1">
              {access && access.scopeType !== 'ALL' ? 'Khối ngành trong phạm vi' : 'Các khối ngành TNTT'}
            </h2>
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
            {visibleDivCodes.map((code) => {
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
      )}
    </div>
  );
};
