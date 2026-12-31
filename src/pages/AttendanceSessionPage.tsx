import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarSlash,
  CaretRight,
  Clock,
  DotsThree,
  DownloadSimple,
  Info,
  MagnifyingGlass,
  QrCode,
} from '@phosphor-icons/react';
import { BackButton } from '../components/BackButton';
import { SearchableSelect } from '../components/SearchableSelect';
import { DIVISIONS } from '../data/constants';
import {
  HOLIDAY_COLOR_META,
  SESSION_TYPE_META,
  findMatchingHolidayForSession,
  formatViDate,
  toIsoDate,
} from '../data/scheduleDefaults';
import type {
  AttendanceRecord,
  AttendanceStatus,
  ClassScheduleSession,
  HolidayEvent,
  HolidayType,
  ParishClass,
  Person,
  ProfileTabKey,
} from '../types/parish';
import {
  ATTENDANCE_STATUS_META,
  downloadAttendanceSessionCsv,
  getSessionEligibleStudents,
} from '../utils/attendanceUtils';
import { getFullName, getInitials, normalizeVi } from '../utils/formatters';

interface AttendanceSessionPageProps {
  session: ClassScheduleSession;
  lockedClassId?: string | null;
  classes: ParishClass[];
  people: Person[];
  holidays: HolidayEvent[];
  holidayTypes: HolidayType[];
  attendance: AttendanceRecord[];
  canTakeAttendance?: boolean;
  canExport?: boolean;
  onBack: () => void;
  onLongPressBack?: () => void;
  onOpenScanner: (classId: string | null) => void;
  onSetStatus: (
    sessionId: string,
    person: Person,
    status: AttendanceStatus | null,
  ) => void;
  onOpenMoreMenu: (activeClassId: string | null, students: Person[], isFuture: boolean) => void;
  onOpenProfile: (personId: string, initialTab?: ProfileTabKey) => void;
  onToast: (msg: string) => void;
}

type StatusFilter = 'ALL' | AttendanceStatus | 'UNMARKED';

const STATUS_CYCLE: Array<AttendanceStatus | null> = ['PRESENT', 'EXCUSED', 'ABSENT', null];

export const AttendanceSessionPage: React.FC<AttendanceSessionPageProps> = ({
  session,
  lockedClassId = null,
  classes,
  people,
  holidays,
  holidayTypes,
  attendance,
  canTakeAttendance = true,
  canExport = true,
  onBack,
  onLongPressBack,
  onOpenScanner,
  onSetStatus,
  onOpenMoreMenu,
  onOpenProfile,
  onToast,
}) => {
  const [scrolled, setScrolled] = useState(false);
  const [selectedClassId, setSelectedClassId] = useState<string>(lockedClassId || 'ALL');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [search, setSearch] = useState('');

  useEffect(() => {
    setSelectedClassId(lockedClassId || 'ALL');
  }, [lockedClassId, session.id]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 72);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const todayIso = toIsoDate(new Date());
  const isFuture = session.date > todayIso;
  const isPast = session.date < todayIso;

  const activeClassId = lockedClassId || (selectedClassId === 'ALL' ? null : selectedClassId);
  const activeClass = activeClassId ? classes.find((c) => c.id === activeClassId) ?? null : null;
  const typeMeta = SESSION_TYPE_META[session.sessionType];
  const holidayMatch = findMatchingHolidayForSession(session, holidays, holidayTypes);
  const isWaived = Boolean(holidayMatch?.skipsAttendance);
  const holColor = holidayMatch?.holidayType
    ? HOLIDAY_COLOR_META[holidayMatch.holidayType.color]
    : HOLIDAY_COLOR_META.amber;

  const eligibleClasses = useMemo(() => {
    if (session.scope === 'ALL' || session.classIds.length === 0) return classes;
    return classes.filter((c) => session.classIds.includes(c.id));
  }, [classes, session]);

  const students = useMemo(
    () => getSessionEligibleStudents(session, people, activeClassId),
    [session, people, activeClassId],
  );

  const recMap = useMemo(() => {
    const m = new Map<string, AttendanceRecord>();
    attendance.forEach((r) => {
      if (r.sessionId === session.id) m.set(r.personId, r);
    });
    return m;
  }, [attendance, session.id]);

  const counts = useMemo(() => {
    let present = 0;
    let excused = 0;
    let absent = 0;
    let unmarked = 0;
    students.forEach((p) => {
      const st = recMap.get(p.id)?.status;
      if (st === 'PRESENT') present++;
      else if (st === 'EXCUSED') excused++;
      else if (st === 'ABSENT') absent++;
      else unmarked++;
    });
    return { present, excused, absent, unmarked };
  }, [students, recMap]);

  const q = normalizeVi(search);
  const filtered = useMemo(() => {
    return students.filter((p) => {
      const rec = recMap.get(p.id);
      if (statusFilter === 'UNMARKED' && rec) return false;
      if (
        statusFilter !== 'ALL' &&
        statusFilter !== 'UNMARKED' &&
        rec?.status !== statusFilter
      ) {
        return false;
      }
      if (!q) return true;
      const clsName = classes.find((c) => c.id === p.classId)?.name || '';
      const hay = normalizeVi([p.saintName, p.lastMiddleName, p.firstName, p.userId, clsName].join(' '));
      return hay.includes(q);
    });
  }, [students, recMap, statusFilter, q, classes]);

  // Future dates only allow pre-registering EXCUSED (Xin phép trước); Today & Past allow full cycle!
  const handleToggleStatus = (e: React.MouseEvent, person: Person) => {
    e.stopPropagation();
    const cur = recMap.get(person.id)?.status ?? null;
    if (isFuture) {
      const next: AttendanceStatus | null = cur === 'EXCUSED' ? null : 'EXCUSED';
      onSetStatus(session.id, person, next);
      onToast(
        next === 'EXCUSED'
          ? `Đã ghi nhận xin phép trước cho ${person.firstName}.`
          : `Đã hủy xin phép trước cho ${person.firstName}.`,
      );
      return;
    }
    const idx = STATUS_CYCLE.indexOf(cur);
    const next = STATUS_CYCLE[(idx + 1) % STATUS_CYCLE.length];
    onSetStatus(session.id, person, next);
  };

  const handleExportCsv = () => {
    downloadAttendanceSessionCsv(session, students, attendance, classes, activeClass?.name);
    onToast(`Đã tải dữ liệu điểm danh ngày ${formatViDate(session.date)} (.csv)!`);
  };

  return (
    <div className="page-enter flex-1 flex flex-col">
      {/* Scroll-Morphing Subpage Header */}
      <header
        className="sticky top-0 z-20 px-4 py-2.5 flex items-center justify-between gap-2 backdrop-blur-md"
        style={{
          background: 'var(--p-surface)',
          borderBottom: '1px solid var(--p-divider)',
        }}
      >
        <div className="flex items-center gap-1 min-w-0 flex-1">
          <BackButton onBack={onBack} onLongPress={onLongPressBack} />

          <div className="relative h-9 flex-1 min-w-0 overflow-hidden">
            <div
              className={`absolute inset-0 flex items-center transition-all duration-300 ${
                scrolled ? '-translate-y-2 opacity-0 pointer-events-none' : 'translate-y-0 opacity-100'
              }`}
            >
              <span className="text-lg font-bold tracking-tight clamp-1">Chi tiết điểm danh</span>
            </div>

            <div
              className={`absolute inset-0 flex flex-col justify-center transition-all duration-300 ${
                scrolled ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0 pointer-events-none'
              }`}
            >
              <div className="text-[14.5px] font-bold leading-tight clamp-1">
                {activeClass ? `${activeClass.name} · ${session.title}` : session.title}
              </div>
              <div className="text-[11px] p-muted leading-tight clamp-1">
                {formatViDate(session.date)} · {counts.present}/{students.length} có mặt
              </div>
            </div>
          </div>
        </div>

        {/* Right: More (leftmost of 3) · Secondary (Download CSV) · Primary (QR when active) */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onOpenMoreMenu(activeClassId, students, isFuture)}
            className="btn-ghost w-9 h-9 flex items-center justify-center cursor-pointer"
            title="Thêm tùy chọn"
            aria-label="Thêm tùy chọn"
          >
            <DotsThree size={22} weight="bold" />
          </button>
          {canExport && (
            <button
              type="button"
              onClick={handleExportCsv}
              className={`${isFuture || isWaived || !canTakeAttendance ? 'header-btn-primary' : 'btn-ghost'} w-9 h-9 flex items-center justify-center cursor-pointer`}
              title="Tải xuống dữ liệu điểm danh (.csv)"
              aria-label="Tải xuống điểm danh"
            >
              <DownloadSimple size={20} weight={isFuture || isWaived || !canTakeAttendance ? 'bold' : 'regular'} />
            </button>
          )}
          {canTakeAttendance && !isFuture && !isWaived && (
            <button
              type="button"
              onClick={() => onOpenScanner(activeClassId)}
              className="header-btn-primary w-9 h-9 flex items-center justify-center cursor-pointer"
              title="Quét mã QR điểm danh"
              aria-label="Quét mã QR điểm danh"
            >
              <QrCode size={20} weight="bold" />
            </button>
          )}
        </div>
      </header>

      {/* Hero Session Info + Attendance Summary */}
      <div className="px-4 pt-4 pb-3 space-y-3">
        <section className="p-surface rounded-[22px] p-4 p-shadow space-y-3">
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className={`st-pill ${typeMeta.badgeClass}`}>{typeMeta.label}</span>
              {activeClass && (
                <span className={`div-${activeClass.division} d-pill px-2.5 py-0.5 rounded-full text-xs font-bold`}>
                  {activeClass.name}
                </span>
              )}
              {isPast && !isWaived && (
                <span className="st-pill p-subtle p-muted">
                  {canTakeAttendance ? 'Ngày đã qua · Có thể cập nhật' : 'Ngày đã qua · Chỉ xem'}
                </span>
              )}
              {isFuture && !isWaived && (
                <span className="st-pill st-info">Sắp diễn ra</span>
              )}
            </div>
            <h1 className="text-lg font-bold leading-snug clamp-2">{session.title}</h1>
            <div className="flex items-center gap-2 text-xs p-muted">
              <span className="font-semibold" style={{ color: 'var(--p-fg)' }}>
                {formatViDate(session.date)}
              </span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Clock size={12} /> {session.startTime}–{session.endTime}
              </span>
            </div>
          </div>

          {isWaived && holidayMatch && (
            <div
              className="rounded-2xl p-3 flex items-center gap-2.5 text-xs font-medium"
              style={{ backgroundColor: holColor.bg, color: holColor.fg }}
            >
              <CalendarSlash size={18} className="shrink-0" />
              <span className="clamp-2">
                Ngày nghỉ ({holidayMatch.holiday.title}) — buổi này được miễn điểm danh đi học.
              </span>
            </div>
          )}

          {isFuture && !isWaived && (
            <div
              className="rounded-2xl p-3 flex items-center gap-2.5 text-xs font-medium"
              style={{ backgroundColor: 'var(--p-subtle)', color: 'var(--p-fg)' }}
            >
              <Info size={18} style={{ color: 'var(--p-brand-text)' }} className="shrink-0" />
              <span className="leading-relaxed">
                {canTakeAttendance ? (
                  <>
                    Chưa đến ngày diễn ra nên chưa thể quét QR điểm danh. Bạn có thể chạm vào từng em để <strong>ghi nhận xin phép trước</strong>.
                  </>
                ) : (
                  'Buổi học sắp diễn ra. Tài khoản của bạn đang ở chế độ chỉ xem điểm danh.'
                )}
              </span>
            </div>
          )}

          {/* 4 Interactive KPI Filter Counters */}
          <div
            className="grid grid-cols-4 text-center pt-2.5 text-xs gap-1"
            style={{ borderTop: '1px solid var(--p-divider)' }}
          >
            {(
              [
                { id: 'PRESENT', label: 'Có mặt', val: counts.present, color: 'var(--p-success)' },
                { id: 'EXCUSED', label: 'Có phép', val: counts.excused, color: '#2563EB' },
                { id: 'ABSENT', label: 'Vắng', val: counts.absent, color: 'var(--p-warning)' },
                { id: 'UNMARKED', label: 'Chưa ĐD', val: counts.unmarked, color: 'var(--p-muted)' },
              ] as const
            ).map((item) => {
              const active = statusFilter === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setStatusFilter((cur) => (cur === item.id ? 'ALL' : item.id))}
                  className="py-1.5 px-1 rounded-xl transition cursor-pointer"
                  style={{
                    background: active ? 'var(--p-subtle)' : 'transparent',
                  }}
                >
                  <div className="text-base font-bold tabular-nums" style={{ color: item.color }}>
                    {item.val}
                  </div>
                  <div className="p-muted clamp-1">{item.label}</div>
                </button>
              );
            })}
          </div>

          {/* Start Camera QR Scanner (Today & Past only) */}
          {canTakeAttendance && !isWaived && !isFuture && (
            <button
              type="button"
              onClick={() => onOpenScanner(activeClassId)}
              className="btn-primary w-full py-2.5 px-4 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <QrCode size={18} weight="bold" />
              <span>{isPast ? 'Quét QR bổ sung điểm danh' : 'Bắt đầu quét mã QR điểm danh'}</span>
            </button>
          )}
        </section>

        {/* Side-by-Side Search + Borderless Class Filter Pill */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1 min-w-0">
            <MagnifyingGlass
              size={17}
              className="p-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Tìm trong ${students.length} em...`}
              className="w-full pl-10 pr-4 py-2.5 rounded-full p-surface p-shadow text-base outline-none"
              style={{ color: 'var(--p-fg)' }}
            />
          </div>

          {!lockedClassId && eligibleClasses.length > 1 && (
            <div className="shrink-0 max-w-[46%]">
              <SearchableSelect
                mode="single"
                compact
                surface
                value={selectedClassId}
                onChange={setSelectedClassId}
                prefixLabel="Lớp:"
                sheetTitle="Lọc điểm danh theo lớp"
                searchPlaceholder="Tìm nhanh tên lớp..."
                options={[
                  {
                    value: 'ALL',
                    label: `Tất cả (${eligibleClasses.length})`,
                    subtitle: 'Xem toàn bộ thiếu nhi tham gia buổi này',
                  },
                  ...eligibleClasses.map((c) => ({
                    value: c.id,
                    label: c.name,
                    subtitle: DIVISIONS[c.division].shortName,
                    avatarText: c.short,
                    divClass: `div-${c.division}`,
                  })),
                ]}
              />
            </div>
          )}
        </div>
      </div>

      {/* Attendance Roster List */}
      <div className="flex-1 p-surface pb-12" style={{ borderTop: '1px solid var(--p-divider)' }}>
        <div
          className="px-4 py-2 flex items-center justify-between text-xs font-bold p-muted"
          style={{ borderBottom: '1px solid var(--p-divider)' }}
        >
          <span className="clamp-1">
            {!canTakeAttendance
              ? 'Chế độ chỉ xem · chạm tên xem hồ sơ 360°'
              : isFuture
                ? 'Chạm nút bên phải để ghi nhận xin phép trước'
                : 'Chạm trạng thái để đổi nhanh · chạm tên xem hồ sơ'}
          </span>
          <span className="tabular-nums shrink-0">{filtered.length} em</span>
        </div>

        <div className="p-divider">
          {filtered.length === 0 ? (
            <div className="py-12 px-4 text-center text-sm p-muted">
              Không có thiếu nhi nào phù hợp bộ lọc.
            </div>
          ) : (
            filtered.map((p, idx) => {
              const rec = recMap.get(p.id);
              const meta = rec ? ATTENDANCE_STATUS_META[rec.status] : null;
              const clsName = !activeClass
                ? classes.find((c) => c.id === p.classId)?.name
                : undefined;
              return (
                <div
                  key={p.id}
                  onClick={() => onOpenProfile(p.id, 'attendance')}
                  className={`div-${p.division} list-row px-4 py-3 flex items-center justify-between gap-2.5 cursor-pointer`}
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <span className="w-5 text-right font-mono text-xs p-muted tabular-nums shrink-0">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <div className="w-9 h-9 rounded-full d-avatar flex items-center justify-center font-bold text-xs shrink-0">
                      {getInitials(p)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs p-muted leading-tight clamp-1">
                        {p.saintName || '—'}
                        {clsName ? ` · ${clsName}` : ''}
                      </div>
                      <div className="text-[15px] font-semibold leading-snug mt-0.5 clamp-1">
                        {getFullName(p)}
                      </div>
                      {rec && (
                        <div className="text-[11px] p-muted mt-0.5 clamp-1">
                          {rec.method === 'QR' ? 'Quét QR' : 'Thủ công'}
                          {rec.checkedAt ? ` · ${rec.checkedAt}` : ''}
                          {rec.note ? ` · ${rec.note}` : ''}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {canTakeAttendance ? (
                      <button
                        type="button"
                        onClick={(e) => handleToggleStatus(e, p)}
                        className={`cursor-pointer ${
                          meta ? `st-pill ${meta.badgeClass}` : 'st-pill p-subtle p-muted'
                        }`}
                        title={
                          isFuture
                            ? 'Chạm để ghi nhận / hủy xin phép trước'
                            : 'Chạm để đổi trạng thái điểm danh'
                        }
                      >
                        {meta ? meta.shortLabel : isFuture ? '+ Xin phép' : 'Chưa ĐD'}
                      </button>
                    ) : (
                      <span className={meta ? `st-pill ${meta.badgeClass}` : 'st-pill p-subtle p-muted'}>
                        {meta ? meta.shortLabel : 'Chưa ĐD'}
                      </span>
                    )}
                    <CaretRight size={15} className="p-muted" />
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
