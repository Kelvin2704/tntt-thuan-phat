import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarCheck,
  CalendarSlash,
  CaretLeft,
  CaretRight,
  Clock,
  DotsThree,
  DownloadSimple,
  MagnifyingGlass,
  Plus,
  QrCode,
} from '@phosphor-icons/react';
import { AssignedStaffSection } from '../components/AssignedStaffSection';
import { DIVISIONS, GRADES, PERSON_TYPES } from '../data/constants';
import {
  HOLIDAY_COLOR_META,
  SESSION_TYPE_META,
  findMatchingHolidayForSession,
  formatViDate,
} from '../data/scheduleDefaults';
import type {
  AttendanceRecord,
  ClassDetailTabKey,
  ClassScheduleSession,
  HolidayEvent,
  HolidayType,
  ParishClass,
  Person,
  ProfileTabKey,
  SessionType,
} from '../types/parish';
import { doesSessionApplyToClass } from '../utils/attendanceUtils';
import {
  analyzeProfile,
  getFullName,
  getInitials,
  normalizeVi,
} from '../utils/formatters';

interface ClassDetailPageProps {
  cls: ParishClass;
  initialTab?: ClassDetailTabKey;
  people: Person[];
  schedules: ClassScheduleSession[];
  holidays: HolidayEvent[];
  holidayTypes: HolidayType[];
  attendance: AttendanceRecord[];
  search: string;
  onSearchChange: (val: string) => void;
  onBack: () => void;
  onAddStudent: () => void;
  onAddSession: () => void;
  onExportClass: () => void;
  onOpenAttendanceSession: (sessionId: string, classId: string) => void;
  onOpenScannerForSession: (sessionId: string, classId: string) => void;
  onOpenMoreMenu: () => void;
  onOpenProfile: (personId: string, initialTab?: ProfileTabKey) => void;
}

const SESSION_FILTERS: Array<{ id: 'ALL' | SessionType; label: string }> = [
  { id: 'ALL', label: 'Tất cả' },
  { id: 'CATECHISM', label: 'Giáo lý' },
  { id: 'SUNDAY_MASS', label: 'Lễ CN' },
  { id: 'WEEKDAY_MASS', label: 'Lễ tuần' },
  { id: 'EVENT', label: 'Sinh hoạt' },
];

export const ClassDetailPage: React.FC<ClassDetailPageProps> = ({
  cls,
  initialTab = 'students',
  people,
  schedules,
  holidays,
  holidayTypes,
  attendance,
  search,
  onSearchChange,
  onBack,
  onAddStudent,
  onAddSession,
  onExportClass,
  onOpenAttendanceSession,
  onOpenScannerForSession,
  onOpenMoreMenu,
  onOpenProfile,
}) => {
  const [activeTab, setActiveTab] = useState<ClassDetailTabKey>(initialTab);
  const [sessionFilter, setSessionFilter] = useState<'ALL' | SessionType>('ALL');
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [cls.id, initialTab]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 72);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const div = DIVISIONS[cls.division];
  const grade = GRADES.find((g) => g.id === cls.gradeId);
  const allClassStudents = useMemo(
    () =>
      people
        .filter((p) => !PERSON_TYPES[p.personType].isStaff && p.classId === cls.id)
        .sort(
          (a, b) =>
            a.firstName.localeCompare(b.firstName, 'vi') ||
            a.lastMiddleName.localeCompare(b.lastMiddleName, 'vi'),
        ),
    [people, cls.id],
  );

  const studentIdSet = useMemo(
    () => new Set(allClassStudents.map((s) => s.id)),
    [allClassStudents],
  );

  const q = normalizeVi(search);
  const filtered = allClassStudents.filter((p) => {
    if (!q) return true;
    const hay = normalizeVi([p.saintName, p.lastMiddleName, p.firstName, p.userId].filter(Boolean).join(' '));
    return hay.includes(q);
  });

  const staff = people.filter(
    (p) => PERSON_TYPES[p.personType].isStaff && (p.assignedClasses || []).includes(cls.id),
  );
  const boys = allClassStudents.filter((s) => s.gender === 'Nam').length;
  const girls = allClassStudents.length - boys;
  const complete = allClassStudents.filter((s) => analyzeProfile(s).pct === 100).length;

  // Sessions applicable to this class
  const classSessions = useMemo(() => {
    return schedules
      .filter((s) => doesSessionApplyToClass(s, cls.id))
      .filter((s) => sessionFilter === 'ALL' || s.sessionType === sessionFilter)
      .sort((a, b) => b.date.localeCompare(a.date) || b.startTime.localeCompare(a.startTime));
  }, [schedules, cls.id, sessionFilter]);

  const totalClassSessions = useMemo(
    () => schedules.filter((s) => doesSessionApplyToClass(s, cls.id)).length,
    [schedules, cls.id],
  );

  return (
    <div className={`div-${cls.division} page-enter flex-1 flex flex-col`}>
      {/* Scroll-Morphing Subpage Header */}
      <header
        className="sticky top-0 z-20 px-4 py-2.5 flex items-center justify-between gap-2 backdrop-blur-md"
        style={{
          background: 'color-mix(in srgb, var(--p-canvas) 90%, transparent)',
          borderBottom: '1px solid var(--p-divider)',
        }}
      >
        <div className="flex items-center gap-1.5 min-w-0 flex-1">
          <button
            type="button"
            onClick={onBack}
            className="btn-ghost w-9 h-9 -ml-1.5 flex items-center justify-center cursor-pointer shrink-0"
            title="Quay lại"
            aria-label="Quay lại"
          >
            <CaretLeft size={21} weight="bold" />
          </button>

          <div className="relative h-9 flex-1 min-w-0 overflow-hidden">
            <div
              className={`absolute inset-0 flex items-center transition-all duration-300 ${
                scrolled ? '-translate-y-2 opacity-0 pointer-events-none' : 'translate-y-0 opacity-100'
              }`}
            >
              <span className="text-lg font-bold tracking-tight clamp-1">Chi tiết lớp học</span>
            </div>

            <div
              className={`absolute inset-0 flex items-center gap-2 transition-all duration-300 ${
                scrolled ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0 pointer-events-none'
              }`}
            >
              <div className="w-8 h-8 rounded-full d-avatar flex items-center justify-center font-bold text-[11px] shrink-0">
                {cls.short}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[15px] font-bold leading-tight clamp-1">{cls.name}</div>
                <div className="text-[11px] p-muted leading-tight clamp-1">
                  {div.shortName} · {allClassStudents.length} em
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Highlighted Primary (+ Plus only!) · Secondary (Download) · More */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={activeTab === 'attendance' ? onAddSession : onAddStudent}
            className="header-btn-primary w-9 h-9 flex items-center justify-center cursor-pointer"
            title={activeTab === 'attendance' ? 'Thêm buổi học / điểm danh' : 'Thêm thiếu nhi vào lớp'}
            aria-label={activeTab === 'attendance' ? 'Thêm buổi học' : 'Thêm thiếu nhi'}
          >
            <Plus size={20} weight="bold" />
          </button>
          <button
            type="button"
            onClick={onExportClass}
            className="btn-ghost w-9 h-9 flex items-center justify-center cursor-pointer"
            title="Tải thẻ QR / Danh sách lớp"
            aria-label="Tải xuống"
          >
            <DownloadSimple size={20} />
          </button>
          <button
            type="button"
            onClick={onOpenMoreMenu}
            className="btn-ghost w-9 h-9 flex items-center justify-center cursor-pointer"
            title="Tùy chọn lớp học"
            aria-label="Tùy chọn lớp học"
          >
            <DotsThree size={22} weight="bold" />
          </button>
        </div>
      </header>

      {/* Compact Class Hero Card + 3 Segmented Tabs */}
      <div className="px-4 pt-4 pb-3 space-y-3">
        <section className="p-surface rounded-[22px] p-4 p-shadow space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full d-avatar flex items-center justify-center font-bold text-sm shrink-0">
              {cls.short}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs p-muted clamp-1">
                {div.shortName} {grade ? `· Khối ${grade.name}` : ''}
              </div>
              <h1 className="text-lg font-bold leading-snug clamp-1">{cls.name}</h1>
              <div className="text-xs p-muted mt-0.5 clamp-1">
                Phòng: <span className="font-medium" style={{ color: 'var(--p-fg)' }}>{cls.room || 'Chưa cập nhật'}</span>
              </div>
            </div>
          </div>

          <div
            className="grid grid-cols-3 text-center pt-2.5 text-xs"
            style={{ borderTop: '1px solid var(--p-divider)' }}
          >
            <div>
              <div className="text-base font-bold tabular-nums">{allClassStudents.length}</div>
              <div className="p-muted clamp-1">Tổng sĩ số</div>
            </div>
            <div style={{ borderLeft: '1px solid var(--p-divider)', borderRight: '1px solid var(--p-divider)' }}>
              <div className="text-base font-bold tabular-nums">
                {boys} / {girls}
              </div>
              <div className="p-muted clamp-1">Nam / Nữ</div>
            </div>
            <div>
              <div className="text-base font-bold tabular-nums" style={{ color: 'var(--p-success)' }}>
                {complete}/{allClassStudents.length}
              </div>
              <div className="p-muted clamp-1">Đủ hồ sơ</div>
            </div>
          </div>
        </section>

        {/* 3 Clean Content Tabs: Thiếu nhi · Điểm danh · Thông tin */}
        <div className="grid grid-cols-3 p-1 rounded-full p-subtle">
          {(
            [
              { id: 'students', label: `Thiếu nhi (${allClassStudents.length})` },
              { id: 'attendance', label: `Điểm danh (${totalClassSessions})` },
              { id: 'info', label: 'Thông tin' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`py-2 px-2 rounded-full text-xs font-semibold transition cursor-pointer clamp-1 ${
                activeTab === t.id ? 'p-surface p-shadow' : 'p-muted'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: STUDENTS ROSTER */}
      {activeTab === 'students' && (
        <>
          <div className="px-4 pb-3">
            <div className="relative">
              <MagnifyingGlass
                size={17}
                className="p-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={`Tìm trong ${allClassStudents.length} em...`}
                className="w-full pl-10 pr-4 py-2.5 rounded-full p-surface p-shadow text-base outline-none"
                style={{ color: 'var(--p-fg)' }}
              />
            </div>
          </div>

          <div className="flex-1 p-surface pb-12" style={{ borderTop: '1px solid var(--p-divider)' }}>
            <div className="class-hdr px-4 py-2 flex items-center justify-between text-xs font-bold">
              <span>Danh sách thiếu nhi</span>
              <span className="tabular-nums">{filtered.length} em</span>
            </div>

            <div className="p-divider">
              {filtered.length === 0 ? (
                <div className="py-12 px-4 text-center text-sm p-muted">
                  Chưa có thiếu nhi nào trong lớp này. Bấm nút <strong>+</strong> trên đầu trang để thêm.
                </div>
              ) : (
                filtered.map((p, idx) => {
                  const analysis = analyzeProfile(p);
                  const isComplete = analysis.pct === 100;
                  const dec = p.yearEndDecision;
                  return (
                    <div
                      key={p.id}
                      onClick={() => onOpenProfile(p.id)}
                      className="list-row px-4 py-3 flex items-center justify-between gap-2.5 cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <span className="w-5 text-right font-mono text-xs p-muted tabular-nums shrink-0">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <div className="w-9 h-9 rounded-full d-avatar flex items-center justify-center font-bold text-xs shrink-0">
                          {getInitials(p)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs p-muted leading-tight clamp-1">{p.saintName || '—'}</div>
                          <div className="text-[15px] font-semibold leading-snug mt-0.5 clamp-2">
                            {getFullName(p)}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {dec && (
                          <span className={`st-pill ${dec.outcome === 'PROMOTED' ? 'st-info' : 'st-warning'}`}>
                            {dec.outcome === 'PROMOTED' ? 'Lên lớp' : 'Ở lại'}
                          </span>
                        )}
                        <span className={`st-pill ${isComplete ? 'st-success' : 'st-warning'}`}>
                          {isComplete ? 'Đủ' : 'Thiếu'}
                        </span>
                        <CaretRight size={16} className="p-muted" />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </>
      )}

      {/* TAB 2: ATTENDANCE HISTORY & QR CHECK-IN BY SESSION */}
      {activeTab === 'attendance' && (
        <>
          <div className="px-4 pb-3 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {SESSION_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setSessionFilter(f.id)}
                className={`drill-chip shrink-0 ${sessionFilter === f.id ? 'is-active' : ''}`}
              >
                <span>{f.label}</span>
              </button>
            ))}
          </div>

          <div className="flex-1 p-surface pb-12" style={{ borderTop: '1px solid var(--p-divider)' }}>
            <div className="class-hdr px-4 py-2 flex items-center justify-between text-xs font-bold">
              <span>Các ngày điểm danh</span>
              <span className="tabular-nums">{classSessions.length} buổi</span>
            </div>

            {classSessions.length === 0 ? (
              <div className="py-12 px-4 text-center space-y-3">
                <div className="text-base font-semibold">Chưa có buổi học / điểm danh nào</div>
                <p className="text-sm p-muted clamp-2 max-w-xs mx-auto">
                  Tạo buổi học Giáo lý, Thánh lễ CN, lễ Thứ Năm hoặc sinh hoạt để bắt đầu quét QR điểm danh.
                </p>
                <button
                  type="button"
                  onClick={onAddSession}
                  className="btn-primary px-5 py-2.5 text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus size={16} weight="bold" /> Tạo buổi điểm danh
                </button>
              </div>
            ) : (
              <div className="p-divider">
                {classSessions.map((s) => {
                  const typeMeta = SESSION_TYPE_META[s.sessionType];
                  const match = findMatchingHolidayForSession(s, holidays, holidayTypes);
                  const isWaived = Boolean(match?.skipsAttendance);
                  const holColor = match?.holidayType
                    ? HOLIDAY_COLOR_META[match.holidayType.color]
                    : HOLIDAY_COLOR_META.amber;

                  const sessionRecs = attendance.filter(
                    (r) => r.sessionId === s.id && studentIdSet.has(r.personId),
                  );
                  const present = sessionRecs.filter((r) => r.status === 'PRESENT').length;
                  const excused = sessionRecs.filter((r) => r.status === 'EXCUSED').length;
                  const absent = sessionRecs.filter((r) => r.status === 'ABSENT').length;

                  return (
                    <div
                      key={s.id}
                      onClick={() => onOpenAttendanceSession(s.id, cls.id)}
                      className="list-row px-4 py-3.5 flex items-center justify-between gap-3 cursor-pointer"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className={`st-pill ${typeMeta.badgeClass}`}>{typeMeta.shortLabel}</span>
                          {isWaived ? (
                            <span
                              className="st-pill inline-flex items-center gap-1"
                              style={{ backgroundColor: holColor.bg, color: holColor.fg }}
                            >
                              <CalendarSlash size={12} /> Ngày nghỉ · Miễn ĐD
                            </span>
                          ) : sessionRecs.length > 0 ? (
                            <span className="st-pill st-success inline-flex items-center gap-1 tabular-nums">
                              <CalendarCheck size={12} weight="bold" /> {present}/{allClassStudents.length} có mặt
                            </span>
                          ) : (
                            <span className="st-pill p-subtle p-muted">Chưa điểm danh</span>
                          )}
                        </div>

                        <div className="text-[15px] font-semibold leading-snug clamp-1">{s.title}</div>

                        <div className="flex items-center gap-2 text-xs p-muted">
                          <span className="font-semibold" style={{ color: 'var(--p-fg)' }}>
                            {formatViDate(s.date)}
                          </span>
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <Clock size={12} /> {s.startTime}–{s.endTime}
                          </span>
                        </div>

                        {!isWaived && (excused > 0 || absent > 0) && (
                          <div className="text-xs p-muted tabular-nums">
                            {excused > 0 ? `Có phép: ${excused}` : ''}
                            {excused > 0 && absent > 0 ? ' · ' : ''}
                            {absent > 0 ? `Vắng: ${absent}` : ''}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        {!isWaived && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onOpenScannerForSession(s.id, cls.id);
                            }}
                            className="header-btn-primary w-9 h-9 flex items-center justify-center cursor-pointer"
                            title="Quét QR điểm danh buổi này"
                            aria-label="Quét QR điểm danh"
                          >
                            <QrCode size={18} weight="bold" />
                          </button>
                        )}
                        <CaretRight size={16} className="p-muted" />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}

      {/* TAB 3: CLASS INFO & ASSIGNED CATECHISTS */}
      {activeTab === 'info' && (
        <div className="px-4 pb-12 space-y-4">
          <section className="p-surface rounded-[22px] p-4 p-shadow space-y-2 text-sm">
            <h2 className="text-[15px] font-bold">Thông tin lớp học</h2>
            <div className="p-divider">
              <div className="py-2.5 flex items-center justify-between gap-3">
                <span className="text-xs p-muted shrink-0">Tên lớp</span>
                <span className="font-semibold text-right clamp-1">{cls.name}</span>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-3">
                <span className="text-xs p-muted shrink-0">Ngành</span>
                <span className="font-semibold text-right clamp-1">{div.shortName}</span>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-3">
                <span className="text-xs p-muted shrink-0">Khối</span>
                <span className="font-semibold text-right clamp-1">{grade ? grade.name : '—'}</span>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-3">
                <span className="text-xs p-muted shrink-0">Phòng học</span>
                <span className="font-semibold text-right clamp-1">{cls.room || 'Chưa cập nhật'}</span>
              </div>
            </div>
          </section>

          <AssignedStaffSection
            staff={staff}
            onOpenProfile={(pid) => onOpenProfile(pid)}
            variant="card"
            emptyText="Chưa phân công Giáo lý viên — chọn nút ••• để sửa lớp."
          />
        </div>
      )}
    </div>
  );
};
