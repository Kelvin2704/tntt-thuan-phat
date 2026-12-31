import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CalendarCheck,
  CalendarSlash,
  CaretRight,
  Clock,
  Copy,
  DotsThree,
  DownloadSimple,
  MagnifyingGlass,
  Plus,
  QrCode,
  WarningCircle,
  X,
} from '@phosphor-icons/react';
import { AssignedStaffSection } from '../components/AssignedStaffSection';
import { BackButton } from '../components/BackButton';
import { BottomSheet } from '../components/BottomSheet';
import { InlineQrSvg } from '../components/InlineQrSvg';
import { WeeklyCalendarStrip } from '../components/WeeklyCalendarStrip';
import { DIVISIONS, GRADES, PERSON_TYPES } from '../data/constants';
import {
  HOLIDAY_COLOR_META,
  SESSION_TYPE_META,
  findHolidaysForDate,
  findMatchingHolidayForSession,
  formatViDate,
  toIsoDate,
} from '../data/scheduleDefaults';
import { ClassScoresTab } from '../components/ClassScoresTab';
import type {
  AttendanceRecord,
  ClassDetailTabKey,
  ClassScheduleSession,
  ClassScoreSheet,
  HolidayEvent,
  HolidayType,
  ParishClass,
  Person,
  ProfileTabKey,
} from '../types/parish';
import {
  computeClassAttendanceSummary,
  doesSessionApplyToClass,
  downloadClassAttendanceSummaryCsv,
} from '../utils/attendanceUtils';
import {
  analyzeProfile,
  getDisplayWithSaint,
  getFullName,
  getInitials,
  normalizeVi,
} from '../utils/formatters';
import { downloadClassQrCardPng } from '../utils/qrCardExporter';

interface ClassDetailPageProps {
  cls: ParishClass;
  activeTab: ClassDetailTabKey;
  selectedDate: string | null;
  onTabChange: (tab: ClassDetailTabKey) => void;
  onSelectedDateChange: (isoDate: string | null) => void;
  people: Person[];
  currentUserStaffId?: string;
  schedules: ClassScheduleSession[];
  holidays: HolidayEvent[];
  holidayTypes: HolidayType[];
  attendance: AttendanceRecord[];
  scoreSheet: ClassScoreSheet;
  search: string;
  canAddStudent?: boolean;
  canManageSchedules?: boolean;
  canTakeAttendance?: boolean;
  canViewScores?: boolean;
  canManageScores?: boolean;
  canExport?: boolean;
  onSearchChange: (val: string) => void;
  onBack: () => void;
  onLongPressBack?: () => void;
  onAddStudent: () => void;
  onAddSession: () => void;
  onExportClass: () => void;
  onOpenAttendanceSession: (sessionId: string, classId: string) => void;
  onOpenScannerForSession: (sessionId: string, classId: string) => void;
  onSaveScoreSheet: (updated: ClassScoreSheet) => void;
  onOpenMoreMenu: () => void;
  onOpenProfile: (personId: string, initialTab?: ProfileTabKey) => void;
  onCopy: (text: string, msg: string) => void;
  onToast: (msg: string) => void;
}

export const ClassDetailPage: React.FC<ClassDetailPageProps> = ({
  cls,
  activeTab,
  selectedDate,
  onTabChange,
  onSelectedDateChange,
  people,
  currentUserStaffId,
  schedules,
  holidays,
  holidayTypes,
  attendance,
  scoreSheet,
  search,
  canAddStudent = true,
  canManageSchedules = true,
  canTakeAttendance = true,
  canViewScores = true,
  canManageScores = true,
  canExport = true,
  onSearchChange,
  onBack,
  onLongPressBack,
  onAddStudent,
  onAddSession,
  onExportClass,
  onOpenAttendanceSession,
  onOpenScannerForSession,
  onSaveScoreSheet,
  onOpenMoreMenu,
  onOpenProfile,
  onCopy,
  onToast,
}) => {
  const todayIso = toIsoDate(new Date());
  const [weekAnchor, setWeekAnchor] = useState<string>(selectedDate || todayIso);
  const [scrolled, setScrolled] = useState(false);
  const [alertsSheetOpen, setAlertsSheetOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (activeTab !== 'students' && activeTab !== 'scores') {
      setSearchOpen(false);
    }
  }, [activeTab]);

  useEffect(() => {
    if (selectedDate) setWeekAnchor(selectedDate);
  }, [selectedDate]);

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

  const staff = useMemo(() => {
    const list = people.filter(
      (p) => PERSON_TYPES[p.personType].isStaff && (p.assignedClasses || []).includes(cls.id),
    );
    if (!currentUserStaffId) return list;
    return [...list].sort((a, b) =>
      a.id === currentUserStaffId ? -1 : b.id === currentUserStaffId ? 1 : 0,
    );
  }, [people, cls.id, currentUserStaffId]);
  const boys = allClassStudents.filter((s) => s.gender === 'Nam').length;
  const girls = allClassStudents.length - boys;
  const complete = allClassStudents.filter((s) => analyzeProfile(s).pct === 100).length;

  // All sessions applicable to this class
  const allClassSessions = useMemo(
    () =>
      schedules
        .filter((s) => doesSessionApplyToClass(s, cls.id))
        .sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime)),
    [schedules, cls.id],
  );

  const sessionDateSet = useMemo(() => new Set(allClassSessions.map((s) => s.date)), [allClassSessions]);

  const holidayDateSet = useMemo(() => {
    const set = new Set<string>();
    holidays.forEach((h) => {
      if (h.scope === 'CLASSES' && h.classIds.length > 0 && !h.classIds.includes(cls.id)) return;
      const start = new Date(`${h.startDate}T00:00:00`);
      const end = new Date(`${h.endDate}T00:00:00`);
      for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        set.add(toIsoDate(d));
      }
    });
    return set;
  }, [holidays, cls.id]);

  const selectedDayHolidays = useMemo(
    () => (selectedDate ? findHolidaysForDate(selectedDate, holidays, holidayTypes, cls.id) : []),
    [selectedDate, holidays, holidayTypes, cls.id],
  );

  // Sessions shown for the chosen calendar day (or all if selectedDate === null)
  const visibleSessions = useMemo(() => {
    if (!selectedDate) {
      return [...allClassSessions].sort((a, b) => b.date.localeCompare(a.date) || b.startTime.localeCompare(a.startTime));
    }
    return allClassSessions.filter((s) => s.date === selectedDate);
  }, [allClassSessions, selectedDate]);

  const attendanceOverview = useMemo(
    () =>
      computeClassAttendanceSummary(
        cls.id,
        allClassStudents,
        schedules,
        attendance,
        holidays,
        holidayTypes,
      ),
    [cls.id, allClassStudents, schedules, attendance, holidays, holidayTypes],
  );

  const classQrCode = `CLS:${cls.id}`;

  const showHeaderClassInfo = scrolled || activeTab !== 'students';
  const canSearchTab = activeTab === 'students' || activeTab === 'scores';

  return (
    <div className={`div-${cls.division} page-enter flex-1 flex flex-col`}>
      {/* Scroll-Morphing Subpage Header with Inline Search */}
      <header
        className="sticky top-0 z-20 px-4 py-2.5 flex items-center justify-between gap-2 backdrop-blur-md"
        style={{
          background: 'var(--p-surface)',
          borderBottom: '1px solid var(--p-divider)',
        }}
      >
        {searchOpen && canSearchTab ? (
          <div className="flex items-center gap-2 w-full h-9">
            <button
              type="button"
              onClick={() => {
                setSearchOpen(false);
                onSearchChange('');
              }}
              className="btn-ghost w-9 h-9 flex items-center justify-center shrink-0 cursor-pointer"
              title="Đóng tìm kiếm"
              aria-label="Đóng tìm kiếm"
            >
              <ArrowLeft size={20} weight="bold" />
            </button>
            <div className="relative flex-1 min-w-0">
              <MagnifyingGlass
                size={16}
                className="p-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <input
                ref={searchInputRef}
                type="text"
                value={search}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={`Tìm trong ${allClassStudents.length} em...`}
                className="w-full h-9 pl-9 pr-8 rounded-full p-subtle text-sm outline-none"
                style={{ color: 'var(--p-fg)' }}
              />
              {search && (
                <button
                  type="button"
                  onClick={() => {
                    onSearchChange('');
                    searchInputRef.current?.focus();
                  }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full flex items-center justify-center p-muted cursor-pointer"
                  aria-label="Xóa từ khóa"
                >
                  <X size={14} weight="bold" />
                </button>
              )}
            </div>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-1 min-w-0 flex-1">
              <BackButton onBack={onBack} onLongPress={onLongPressBack} />

              <div className="relative h-9 flex-1 min-w-0 overflow-hidden">
                <div
                  className={`absolute inset-0 flex items-center transition-all duration-300 ${
                    showHeaderClassInfo ? '-translate-y-2 opacity-0 pointer-events-none' : 'translate-y-0 opacity-100'
                  }`}
                >
                  <span className="text-lg font-bold tracking-tight clamp-1">Chi tiết lớp học</span>
                </div>

                <div
                  className={`absolute inset-0 flex items-center gap-2 transition-all duration-300 ${
                    showHeaderClassInfo ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0 pointer-events-none'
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

            {/* Right: Search (on list tabs) · More · Primary Action */}
            <div className="flex items-center gap-1 shrink-0">
              {canSearchTab && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchOpen(true);
                    window.setTimeout(() => searchInputRef.current?.focus(), 40);
                  }}
                  className="btn-ghost w-9 h-9 relative flex items-center justify-center cursor-pointer"
                  title="Tìm thiếu nhi trong lớp"
                  aria-label="Tìm thiếu nhi"
                >
                  <MagnifyingGlass size={20} weight={search ? 'bold' : 'regular'} />
                  {search.trim() && (
                    <span
                      className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full"
                      style={{ background: 'var(--p-brand)' }}
                    />
                  )}
                </button>
              )}
              {activeTab === 'attendance' && canExport && (
                <button
                  type="button"
                  onClick={onExportClass}
                  className={`${!canManageSchedules ? 'header-btn-primary' : 'btn-ghost'} w-9 h-9 flex items-center justify-center cursor-pointer`}
                  title="Tải thẻ QR / Danh sách lớp"
                  aria-label="Tải xuống"
                >
                  <DownloadSimple size={20} />
                </button>
              )}
              <button
                type="button"
                onClick={onOpenMoreMenu}
                className="btn-ghost w-9 h-9 flex items-center justify-center cursor-pointer"
                title="Tùy chọn lớp học"
                aria-label="Tùy chọn lớp học"
              >
                <DotsThree size={22} weight="bold" />
              </button>
              {activeTab === 'info' && canExport && (
                <button
                  type="button"
                  onClick={onExportClass}
                  className="header-btn-primary w-9 h-9 flex items-center justify-center cursor-pointer"
                  title="Tải thẻ QR / Danh sách lớp"
                  aria-label="Tải xuống"
                >
                  <DownloadSimple size={20} weight="bold" />
                </button>
              )}
              {((activeTab === 'students' && canAddStudent) || (activeTab === 'attendance' && canManageSchedules)) && (
                <button
                  type="button"
                  onClick={activeTab === 'attendance' ? onAddSession : onAddStudent}
                  className="header-btn-primary w-9 h-9 flex items-center justify-center cursor-pointer"
                  title={activeTab === 'attendance' ? 'Thêm buổi học / điểm danh' : 'Thêm thiếu nhi vào lớp'}
                  aria-label={activeTab === 'attendance' ? 'Thêm buổi học' : 'Thêm thiếu nhi'}
                >
                  <Plus size={20} weight="bold" />
                </button>
              )}
            </div>
          </>
        )}
      </header>

      {/* Sticky Content Tabs directly below Header */}
      <div
        className="sticky top-[57px] z-10 px-4 py-2 transition-shadow duration-200"
        style={{
          background: 'var(--p-surface)',
          borderBottom: '1px solid var(--p-divider)',
          boxShadow: scrolled ? '0 4px 14px -6px rgba(0, 0, 0, 0.08)' : 'none',
        }}
      >
        <div
          className={`grid p-1 rounded-full p-subtle ${
            canViewScores ? 'grid-cols-4' : 'grid-cols-3'
          }`}
        >
          {(
            [
              { id: 'students', label: `Thiếu nhi (${allClassStudents.length})` },
              { id: 'attendance', label: `Điểm danh (${allClassSessions.length})` },
              ...(canViewScores ? [{ id: 'scores' as const, label: 'Điểm số' }] : []),
              { id: 'info', label: 'Thông tin' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onTabChange(t.id)}
              className={`py-1.5 px-1.5 rounded-full text-xs font-semibold transition cursor-pointer clamp-1 ${
                activeTab === t.id ? 'p-surface p-shadow' : 'p-muted'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: OVERVIEW CARD + STUDENTS ROSTER */}
      {activeTab === 'students' && (
        <>
          <div className="px-4 pt-3.5 pb-3">
            <section className="p-surface rounded-[22px] p-4 p-shadow space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full d-avatar flex items-center justify-center font-bold text-sm shrink-0">
                  {cls.short}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-xs p-muted clamp-1">
                      {div.shortName} {grade ? `· Khối ${grade.name}` : ''}
                    </span>
                    <span className="d-pill px-2 py-0.5 rounded-full text-[11px] font-bold tabular-nums shrink-0">
                      Niên khóa {(cls.academicYear || '2025-2026').replace('-', '–')}
                    </span>
                  </div>
                  <h1 className="text-lg font-bold leading-snug clamp-1 mt-0.5">{cls.name}</h1>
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

              {/* Compact Attendance Summary Strip inside Overview Card */}
              <div
                className="pt-2.5 flex items-center justify-between gap-2"
                style={{ borderTop: '1px solid var(--p-divider)' }}
              >
                <button
                  type="button"
                  onClick={() => setAlertsSheetOpen(true)}
                  className="min-w-0 flex-1 flex items-center gap-2 text-left cursor-pointer"
                >
                  <span className="text-xs p-muted shrink-0">Chuyên cần:</span>
                  <span
                    className="text-xs font-bold tabular-nums shrink-0"
                    style={{
                      color:
                        attendanceOverview.alertStudents.length > 0
                          ? 'var(--p-warning)'
                          : attendanceOverview.averageRate !== null
                            ? 'var(--p-success)'
                            : 'var(--p-fg)',
                    }}
                  >
                    {attendanceOverview.averageRate !== null
                      ? `${attendanceOverview.averageRate}%`
                      : '—'}
                  </span>
                  <span className="text-xs p-muted tabular-nums clamp-1">
                    · {attendanceOverview.completedSessions.length} buổi
                  </span>
                  {attendanceOverview.alertStudents.length > 0 && (
                    <span className="st-pill st-warning shrink-0 inline-flex items-center gap-1">
                      <WarningCircle size={12} weight="bold" />
                      {attendanceOverview.alertStudents.length} vắng nhiều
                    </span>
                  )}
                </button>

                {canExport && (
                  <button
                    type="button"
                    onClick={() => {
                      const count = downloadClassAttendanceSummaryCsv(
                        cls,
                        allClassStudents,
                        schedules,
                        attendance,
                        holidays,
                        holidayTypes,
                        'ALL',
                      );
                      onToast(
                        count > 0
                          ? `Đã xuất báo cáo chuyên cần ${count} buổi (.csv)!`
                          : 'Đã xuất file mẫu chuyên cần (.csv).',
                      );
                    }}
                    className="btn-ghost px-2.5 py-1 text-xs font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                    style={{ color: 'var(--p-brand-text)' }}
                  >
                    <DownloadSimple size={14} weight="bold" />
                    <span>Xuất .csv</span>
                  </button>
                )}
              </div>

              {/* Assigned Catechists Quick Strip */}
              <button
                type="button"
                onClick={() => onTabChange('info')}
                className="w-full pt-2.5 flex items-center justify-between gap-2.5 text-left cursor-pointer"
                style={{ borderTop: '1px solid var(--p-divider)' }}
              >
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  {staff.length > 0 ? (
                    <>
                      <div className="flex -space-x-1.5 shrink-0">
                        {staff.slice(0, 3).map((st) => (
                          <span
                            key={st.id}
                            className={`div-${st.division} w-6 h-6 rounded-full d-avatar flex items-center justify-center text-[9.5px] font-bold ring-1 ring-white dark:ring-black`}
                          >
                            {getInitials(st)}
                          </span>
                        ))}
                      </div>
                      <div className="min-w-0 flex-1 clamp-1 text-xs">
                        <span className="p-muted">Phụ trách: </span>
                        <span className="font-semibold">
                          {staff
                            .map((st) =>
                              currentUserStaffId && st.id === currentUserStaffId
                                ? `${getDisplayWithSaint(st)} (Bạn)`
                                : getDisplayWithSaint(st),
                            )
                            .join(', ')}
                        </span>
                      </div>
                    </>
                  ) : (
                    <span className="text-xs p-muted">Chưa phân công Giáo lý viên phụ trách</span>
                  )}
                </div>
                <CaretRight size={14} className="p-muted shrink-0" />
              </button>
            </section>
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

      {/* TAB 2: WEEKLY 7-DAY CALENDAR + ATTENDANCE CATEGORIES */}
      {activeTab === 'attendance' && (
        <>
          <div className="px-4 pb-3 space-y-2.5">
            <WeeklyCalendarStrip
              selectedDate={selectedDate}
              weekAnchor={weekAnchor}
              sessionDates={sessionDateSet}
              holidayDates={holidayDateSet}
              sessions={allClassSessions}
              holidays={holidays}
              holidayTypes={holidayTypes}
              classId={cls.id}
              onSelectDate={onSelectedDateChange}
              onChangeWeek={setWeekAnchor}
            />

            {selectedDayHolidays.map(({ holiday, holidayType, skipsAttendance }) => {
              const col = holidayType
                ? HOLIDAY_COLOR_META[holidayType.color]
                : HOLIDAY_COLOR_META.purple;
              return (
                <div
                  key={holiday.id}
                  className="rounded-[16px] px-3.5 py-2.5 flex items-start gap-2.5 text-xs"
                  style={{ backgroundColor: col.bg, color: col.fg }}
                >
                  <CalendarSlash size={16} weight="bold" className="shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <div className="font-bold clamp-1">{holiday.title}</div>
                    <div className="opacity-90 mt-0.5">
                      {holidayType?.name || 'Ngày nghỉ'}
                      {skipsAttendance ? ' · Nghỉ học, miễn điểm danh' : ''}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex-1 p-surface pb-12" style={{ borderTop: '1px solid var(--p-divider)' }}>
            <div className="class-hdr px-4 py-2 flex items-center justify-between text-xs font-bold">
              <span className="clamp-1">
                {selectedDate
                  ? `Hạng mục điểm danh · ${formatViDate(selectedDate)}`
                  : 'Tất cả buổi điểm danh'}
              </span>
              <span className="tabular-nums shrink-0">{visibleSessions.length} mục</span>
            </div>

            {visibleSessions.length === 0 ? (
              <div className="py-10 px-4 text-center space-y-3">
                <div className="text-sm font-semibold">
                  {selectedDate
                    ? `Không có lịch điểm danh ngày ${formatViDate(selectedDate)}`
                    : 'Chưa có buổi học / điểm danh nào'}
                </div>
                <p className="text-xs p-muted clamp-2 max-w-xs mx-auto">
                  Chọn ngày có chấm màu trên lịch tuần hoặc tạo mới buổi Giáo lý / Thánh lễ / Sinh hoạt.
                </p>
                <div className="flex items-center justify-center gap-2">
                  {selectedDate && allClassSessions.length > 0 && (
                    <button
                      type="button"
                      onClick={() => onSelectedDateChange(null)}
                      className="btn-secondary px-4 py-2 text-xs font-semibold cursor-pointer"
                    >
                      Xem tất cả buổi
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onAddSession}
                    className="btn-primary px-4 py-2 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus size={15} weight="bold" /> Tạo buổi mới
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-divider">
                {visibleSessions.map((s) => {
                  const typeMeta = SESSION_TYPE_META[s.sessionType];
                  const match = findMatchingHolidayForSession(s, holidays, holidayTypes);
                  const isWaived = Boolean(match?.skipsAttendance);
                  const isFuture = s.date > todayIso;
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
                          ) : isFuture ? (
                            <span className="st-pill p-subtle p-muted">
                              Sắp tới{excused > 0 ? ` · ${excused} xin phép` : ' · Xin phép trước'}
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

                        {!isWaived && !isFuture && (excused > 0 || absent > 0) && (
                          <div className="text-xs p-muted tabular-nums">
                            {excused > 0 ? `Có phép: ${excused}` : ''}
                            {excused > 0 && absent > 0 ? ' · ' : ''}
                            {absent > 0 ? `Vắng: ${absent}` : ''}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        {canTakeAttendance && !isWaived && !isFuture && (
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

      {/* TAB 3: CLASS SCORES */}
      {activeTab === 'scores' && canViewScores && scoreSheet && (
        <ClassScoresTab
          cls={cls}
          students={allClassStudents}
          sheet={scoreSheet}
          search={search}
          canManageScores={canManageScores}
          canExport={canExport}
          onSaveSheet={onSaveScoreSheet}
          onOpenProfile={onOpenProfile}
          onToast={onToast}
        />
      )}

      {/* TAB 4: CLASS INFO, CLASS QR CODE & ASSIGNED CATECHISTS */}
      {activeTab === 'info' && (
        <div className="px-4 pb-12 space-y-4">
          {/* Class QR Code Card */}
          <section className="p-surface rounded-[22px] p-4 p-shadow flex items-center gap-4">
            <InlineQrSvg value={classQrCode} size={108} />
            <div className="min-w-0 flex-1 space-y-2">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider p-muted">Mã QR lớp học</div>
                <button
                  type="button"
                  onClick={() => onCopy(classQrCode, `Đã sao chép mã lớp ${classQrCode}`)}
                  className="mt-1 inline-flex items-center gap-1 font-mono text-sm font-bold hover:underline cursor-pointer"
                >
                  <span className="clamp-1">{classQrCode}</span>
                  <Copy size={14} className="p-muted shrink-0" />
                </button>
              </div>
              <p className="text-xs p-muted leading-relaxed clamp-2">
                Mã QR định danh riêng cho lớp {cls.name} — in dán cửa phòng hoặc sổ điểm danh.
              </p>
              <button
                type="button"
                onClick={async () => {
                  const ok = await downloadClassQrCardPng(cls, allClassStudents.length);
                  onToast(
                    ok ? `Đã tải mã QR lớp ${cls.name} (.png)!` : 'Không thể tải ảnh mã QR lớp.',
                  );
                }}
                className="btn-secondary px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <DownloadSimple size={15} weight="bold" />
                <span>Tải mã QR lớp (.png)</span>
              </button>
            </div>
          </section>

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
              <div className="py-2.5 flex items-center justify-between gap-3">
                <span className="text-xs p-muted shrink-0">Năm học</span>
                <span className="font-semibold text-right tabular-nums clamp-1">
                  {cls.academicYear || '—'}
                </span>
              </div>
            </div>
          </section>

          <AssignedStaffSection
            staff={staff}
            highlightStaffId={currentUserStaffId}
            onOpenProfile={(pid) => onOpenProfile(pid)}
            variant="card"
            emptyText="Chưa phân công Giáo lý viên — chọn nút ••• để sửa lớp."
          />
        </div>
      )}

      {/* Attendance Alerts Bottom Sheet */}
      <BottomSheet
        open={alertsSheetOpen}
        onClose={() => setAlertsSheetOpen(false)}
        title="Theo dõi chuyên cần & Vắng nhiều"
        subtitle={`${cls.name} · ${attendanceOverview.completedSessions.length} buổi đã qua`}
        footer={
          <button
            type="button"
            onClick={() => setAlertsSheetOpen(false)}
            className="btn-ghost w-full py-2.5 text-sm font-semibold cursor-pointer"
          >
            Đóng
          </button>
        }
      >
        {attendanceOverview.alertStudents.length === 0 ? (
          <div className="py-8 text-center space-y-2">
            <div className="text-sm font-semibold">Không có em nào vắng nhiều liên tiếp</div>
            <p className="text-xs p-muted">
              Hệ thống tự động cảnh báo khi thiếu nhi vắng không phép từ 2 buổi liên tiếp hoặc chuyên cần dưới 60%.
            </p>
          </div>
        ) : (
          <div className="p-divider">
            {attendanceOverview.alertStudents.map((item) => (
              <button
                key={item.person.id}
                type="button"
                onClick={() => {
                  setAlertsSheetOpen(false);
                  onOpenProfile(item.person.id, 'attendance');
                }}
                className="list-row w-full py-3 flex items-center justify-between gap-3 text-left cursor-pointer"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-[15px] font-semibold clamp-1">
                    {getDisplayWithSaint(item.person)}
                  </div>
                  <div className="text-xs p-muted mt-0.5 tabular-nums clamp-1">
                    Có mặt {item.presentCount} · Có phép {item.excusedCount} · Vắng {item.absentCount}
                    {item.attendanceRate !== null ? ` · ${item.attendanceRate}%` : ''}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {item.consecutiveAbsences >= 2 ? (
                    <span className="st-pill st-warning tabular-nums">
                      Vắng {item.consecutiveAbsences} buổi liên tiếp
                    </span>
                  ) : (
                    <span className="st-pill st-warning tabular-nums">
                      {item.attendanceRate ?? 0}%
                    </span>
                  )}
                  <CaretRight size={14} className="p-muted" />
                </div>
              </button>
            ))}
          </div>
        )}
      </BottomSheet>
    </div>
  );
};
