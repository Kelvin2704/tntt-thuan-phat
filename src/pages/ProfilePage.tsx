import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarCheck,
  CalendarSlash,
  CaretDown,
  CaretLeft,
  CaretRight,
  ChatCircle,
  Check,
  Clock,
  Copy,
  DotsThree,
  Eye,
  EyeSlash,
  GraduationCap,
  Info,
  MagnifyingGlass,
  PencilSimple,
  Phone,
  QrCode,
  WarningCircle,
} from '@phosphor-icons/react';
import { AssignedStaffSection } from '../components/AssignedStaffSection';
import { BackButton } from '../components/BackButton';
import { BottomSheet } from '../components/BottomSheet';
import { InlineQrSvg } from '../components/InlineQrSvg';
import { DIVISIONS, PERSON_TYPES } from '../data/constants';
import {
  HOLIDAY_COLOR_META,
  SESSION_TYPE_META,
  findMatchingHolidayForSession,
  formatViDate,
  toIsoDate,
} from '../data/scheduleDefaults';
import { resolvePersonFeastDay } from '../data/saintDefaults';
import type {
  AttendanceRecord,
  ClassScheduleSession,
  ClassScoreSheet,
  HolidayEvent,
  HolidayType,
  InfoKey,
  ParishClass,
  Person,
  ProfileTabKey,
  SacramentRecord,
  SaintFeastConfig,
  SessionType,
} from '../types/parish';
import {
  ATTENDANCE_STATUS_META,
  doesSessionApplyToClass,
} from '../utils/attendanceUtils';
import {
  calcTermAverage,
  calcYearAverage,
  formatScore,
  resolveScoreRank,
} from '../utils/scoreUtils';
import {
  analyzeProfile,
  calcAge,
  formatActivePeriod,
  formatDateTimeVi,
  formatFullPhone,
  formatMaskedPhone,
  getDisplayWithSaint,
  getFullName,
  getInitials,
  getSaintWithHonorific,
  isValidPhone,
  normalizeVi,
} from '../utils/formatters';

function getTextInitials(name?: string): string {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'PH';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[parts.length - 2][0] + parts[parts.length - 1][0]).toUpperCase();
}

interface ProfilePageProps {
  person: Person;
  activeTab: ProfileTabKey;
  onTabChange: (tab: ProfileTabKey) => void;
  classes: ParishClass[];
  people: Person[];
  schedules: ClassScheduleSession[];
  holidays: HolidayEvent[];
  holidayTypes: HolidayType[];
  attendance: AttendanceRecord[];
  scoreSheet?: ClassScoreSheet | null;
  saintFeasts?: SaintFeastConfig[];
  canEdit?: boolean;
  canViewUnmaskedPhone?: boolean;
  canViewScores?: boolean;
  canExport?: boolean;
  canYearEnd?: boolean;
  onBack: () => void;
  onLongPressBack?: () => void;
  onSwitchPerson: (personId: string, keepTab: ProfileTabKey) => void;
  onEdit: () => void;
  onOpenQr: () => void;
  onOpenMoreMenu: () => void;
  onOpenYearEnd: () => void;
  onOpenClassDetail: (classId: string) => void;
  onOpenAttendanceSession: (sessionId: string, classId: string | null) => void;
  onOpenProfile: (personId: string, initialTab?: ProfileTabKey) => void;
  onOpenInfo: (key: InfoKey) => void;
  onCopy: (text: string, msg: string) => void;
}

const SESSION_FILTERS: Array<{ id: 'ALL' | SessionType; label: string }> = [
  { id: 'ALL', label: 'Tất cả' },
  { id: 'CATECHISM', label: 'Giáo lý' },
  { id: 'SUNDAY_MASS', label: 'Lễ CN' },
  { id: 'WEEKDAY_MASS', label: 'Lễ tuần' },
  { id: 'EVENT', label: 'Sinh hoạt' },
];

export const ProfilePage: React.FC<ProfilePageProps> = ({
  person: p,
  activeTab,
  onTabChange,
  classes,
  people,
  schedules,
  holidays,
  holidayTypes,
  attendance,
  scoreSheet = null,
  saintFeasts = [],
  canEdit = true,
  canViewUnmaskedPhone = true,
  canViewScores = true,
  canExport = true,
  canYearEnd = false,
  onBack,
  onLongPressBack,
  onSwitchPerson,
  onEdit,
  onOpenQr,
  onOpenMoreMenu,
  onOpenYearEnd,
  onOpenClassDetail,
  onOpenAttendanceSession,
  onOpenProfile,
  onOpenInfo,
  onCopy,
}) => {
  const feastInfo = resolvePersonFeastDay(p, saintFeasts);
  const [attFilter, setAttFilter] = useState<'ALL' | SessionType>('ALL');
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [scrolled, setScrolled] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [peerSearch, setPeerSearch] = useState('');
  const [switchAnim, setSwitchAnim] = useState<{ key: number; dir: 'next' | 'prev' | 'fade' }>({
    key: 0,
    dir: 'fade',
  });
  const [barDragX, setBarDragX] = useState(0);
  const [barDragging, setBarDragging] = useState(false);
  const barTouchRef = useRef<{ x: number; y: number; active: boolean; lockedHorizontal: boolean }>({
    x: 0,
    y: 0,
    active: false,
    lockedHorizontal: false,
  });

  useEffect(() => {
    setRevealed({});
    setPickerOpen(false);
    setPeerSearch('');
  }, [p.id]);

  const div = DIVISIONS[p.division];
  const isStaff = PERSON_TYPES[p.personType].isStaff;
  const cls = classes.find((c) => c.id === p.classId);
  const a = analyzeProfile(p);
  const age = calcAge(p.dob);
  const todayIso = toIsoDate(new Date());

  // Peer list for Prev / Next switching inside the detail page
  const peerList = useMemo(() => {
    const base = isStaff
      ? people.filter((o) => PERSON_TYPES[o.personType].isStaff)
      : people.filter((o) => !PERSON_TYPES[o.personType].isStaff && o.classId === p.classId);
    return base.sort(
      (x, y) =>
        x.firstName.localeCompare(y.firstName, 'vi') ||
        x.lastMiddleName.localeCompare(y.lastMiddleName, 'vi'),
    );
  }, [people, isStaff, p.classId]);

  const filteredPeers = useMemo(() => {
    const q = normalizeVi(peerSearch);
    if (!q) return peerList;
    return peerList.filter((o) =>
      normalizeVi(`${o.saintName} ${o.lastMiddleName} ${o.firstName} ${o.userId}`).includes(q),
    );
  }, [peerList, peerSearch]);

  const currentIdx = peerList.findIndex((o) => o.id === p.id);
  const prevPeer = currentIdx > 0 ? peerList[currentIdx - 1] : null;
  const nextPeer = currentIdx >= 0 && currentIdx < peerList.length - 1 ? peerList[currentIdx + 1] : null;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 72);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const classStaff =
    !isStaff && p.classId
      ? people.filter(
          (st) => PERSON_TYPES[st.personType].isStaff && (st.assignedClasses || []).includes(p.classId!),
        )
      : [];

  const siblings =
    !isStaff && p.guardians?.phones?.length
      ? people.filter(
          (o) =>
            o.id !== p.id &&
            !PERSON_TYPES[o.personType].isStaff &&
            o.guardians?.phones?.some((ph) => p.guardians?.phones?.includes(ph)),
        )
      : [];

  const primaryPhone = isStaff ? p.phone || '' : p.guardians?.phones?.[0] || '';
  const pctBadgeClass = a.pct === 100 ? 'st-success' : a.hasMissingPhone || a.invalidPhone ? 'st-warning' : 'st-info';

  // Synchronized attendance timeline for this person
  const personAttendanceEntries = useMemo(() => {
    const recBySession = new Map<string, AttendanceRecord>();
    attendance.forEach((r) => {
      if (r.personId === p.id) recBySession.set(r.sessionId, r);
    });

    const relevantSessions = schedules.filter((s) => {
      if (recBySession.has(s.id)) return true;
      if (p.classId) return doesSessionApplyToClass(s, p.classId);
      return s.scope === 'ALL';
    });

    return relevantSessions
      .sort((x, y) => {
        const xFuture = x.date > todayIso;
        const yFuture = y.date > todayIso;
        if (xFuture !== yFuture) return xFuture ? 1 : -1;
        // Today & Past: newest first; Future: closest upcoming first
        if (xFuture && yFuture) {
          return x.date.localeCompare(y.date) || x.startTime.localeCompare(y.startTime);
        }
        return y.date.localeCompare(x.date) || y.startTime.localeCompare(x.startTime);
      })
      .map((session) => ({
        session,
        record: recBySession.get(session.id) || null,
        holidayMatch: findMatchingHolidayForSession(session, holidays, holidayTypes),
      }));
  }, [attendance, p.id, p.classId, schedules, holidays, holidayTypes, todayIso]);

  const attStats = useMemo(() => {
    let present = 0;
    let excused = 0;
    let absent = 0;
    personAttendanceEntries.forEach(({ record }) => {
      if (record?.status === 'PRESENT') present++;
      else if (record?.status === 'EXCUSED') excused++;
      else if (record?.status === 'ABSENT') absent++;
    });
    const recorded = present + excused + absent;
    const rate = recorded > 0 ? Math.round((present / recorded) * 100) : 0;
    return { present, excused, absent, recorded, rate };
  }, [personAttendanceEntries]);

  const visibleAttEntries = useMemo(
    () =>
      personAttendanceEntries.filter(
        ({ session }) => attFilter === 'ALL' || session.sessionType === attFilter,
      ),
    [personAttendanceEntries, attFilter],
  );

  const renderPhoneChip = (rawPh: string, idx: number) => {
    const key = `${p.id}-${idx}`;
    const shown = canViewUnmaskedPhone && Boolean(revealed[key]);
    const ok = isValidPhone(rawPh);
    return (
      <div key={key} className="inline-flex items-center gap-1.5">
        <span
          className="font-mono text-sm font-semibold tabular-nums"
          style={{ color: ok ? 'var(--p-fg)' : 'var(--p-error)' }}
        >
          {shown ? formatFullPhone(rawPh) : formatMaskedPhone(rawPh)}
        </span>
        {!ok && <span className="st-pill st-error">{rawPh.replace(/\D/g, '').length} số</span>}
        {canViewUnmaskedPhone && (
          <button
            type="button"
            onClick={() => setRevealed((prev) => ({ ...prev, [key]: !prev[key] }))}
            className="btn-ghost w-7 h-7 inline-flex items-center justify-center p-muted cursor-pointer"
            title={shown ? 'Ẩn số' : 'Hiện số đầy đủ'}
          >
            {shown ? <EyeSlash size={16} /> : <Eye size={16} />}
          </button>
        )}
      </div>
    );
  };

  const renderSacrament = (label: string, rec?: SacramentRecord) => {
    const ok = Boolean(rec?.date);
    const parishTxt = ok ? rec?.parish || 'Chưa ghi nơi lãnh nhận' : 'Chưa cập nhật';
    return (
      <div className="py-3 flex items-center justify-between gap-3 text-sm">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
              ok ? 'st-success' : 'st-warning'
            }`}
          >
            {ok ? <Check size={13} weight="bold" /> : <WarningCircle size={14} weight="bold" />}
          </span>
          <div className="min-w-0">
            <div className="font-semibold text-[14.5px] clamp-1">{label}</div>
            <div className="text-xs p-muted clamp-1">{parishTxt}</div>
          </div>
        </div>
        {ok ? (
          <span className="font-mono text-xs tabular-nums shrink-0">{rec?.date}</span>
        ) : canEdit ? (
          <button type="button" onClick={onEdit} className="st-pill st-warning shrink-0 cursor-pointer">
            + Bổ sung
          </button>
        ) : (
          <span className="st-pill p-subtle p-muted shrink-0">Chưa có</span>
        )}
      </div>
    );
  };

  const tabs: Array<{ id: ProfileTabKey; label: string }> = isStaff
    ? [
        { id: 'overview', label: 'Tổng quan' },
        { id: 'sacraments', label: 'Phục vụ & Bí tích' },
      ]
    : [
        { id: 'overview', label: 'Tổng quan' },
        { id: 'attendance', label: `Điểm danh (${attStats.recorded})` },
        { id: 'sacraments', label: 'Bí tích & Lớp' },
      ];

  const resolvedTab: ProfileTabKey = isStaff && activeTab === 'attendance' ? 'overview' : activeTab;

  const triggerSwitch = (targetId: string, dir: 'next' | 'prev' | 'fade') => {
    setSwitchAnim((prev) => ({ key: prev.key + 1, dir }));
    onSwitchPerson(targetId, resolvedTab);
  };

  const switchAnimClass =
    switchAnim.key > 0
      ? switchAnim.dir === 'next'
        ? 'anim-slide-next'
        : switchAnim.dir === 'prev'
          ? 'anim-slide-prev'
          : 'anim-gentle-fade'
      : '';

  return (
    <div className={`div-${p.division} page-enter flex-1 flex flex-col pb-12`}>
      {/* Scroll-Morphing Header */}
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
                scrolled || resolvedTab !== 'overview'
                  ? '-translate-y-2 opacity-0 pointer-events-none'
                  : 'translate-y-0 opacity-100'
              }`}
            >
              <span className="text-lg font-bold tracking-tight clamp-1">Chi tiết hồ sơ</span>
            </div>

            <div
              className={`absolute inset-0 flex items-center gap-2 transition-all duration-300 ${
                scrolled || resolvedTab !== 'overview'
                  ? 'translate-y-0 opacity-100'
                  : 'translate-y-2 opacity-0 pointer-events-none'
              }`}
            >
              <div className="w-8 h-8 rounded-full d-avatar flex items-center justify-center font-bold text-[11px] shrink-0">
                {getInitials(p)}
              </div>
              <div className="min-w-0 flex-1">
                {getSaintWithHonorific(p) && (
                  <div className="text-[11px] p-muted leading-tight clamp-1">{getSaintWithHonorific(p)}</div>
                )}
                <div className="text-[14.5px] font-bold tracking-tight leading-tight clamp-1">
                  {getFullName(p)}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right: More · Secondary (QR Sheet) · Highlighted Primary (Edit — rightmost) */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onOpenMoreMenu}
            className="btn-ghost w-9 h-9 flex items-center justify-center cursor-pointer"
            title="Thêm tùy chọn"
            aria-label="Thêm tùy chọn"
          >
            <DotsThree size={22} weight="bold" />
          </button>
          {canExport && (
            <button
              type="button"
              onClick={onOpenQr}
              className={`${!canEdit ? 'header-btn-primary' : 'btn-ghost'} w-9 h-9 flex items-center justify-center cursor-pointer`}
              title="Xem & Tải thẻ QR"
              aria-label="Xem thẻ QR"
            >
              <QrCode size={20} weight={!canEdit ? 'bold' : 'regular'} />
            </button>
          )}
          {canEdit && (
            <button
              type="button"
              onClick={onEdit}
              className="header-btn-primary w-9 h-9 flex items-center justify-center cursor-pointer"
              title="Chỉnh sửa hồ sơ"
              aria-label="Chỉnh sửa hồ sơ"
            >
              <PencilSimple size={20} weight="bold" />
            </button>
          )}
        </div>
      </header>

      {/* Sticky Student Switcher + Segmented Tabs directly below Header */}
      <div
        className="sticky top-[57px] z-10 p-surface transition-shadow duration-200"
        style={{
          borderBottom: '1px solid var(--p-divider)',
          boxShadow: scrolled ? '0 4px 14px -6px rgba(0, 0, 0, 0.10)' : 'none',
        }}
      >
        {peerList.length > 1 && (
          <div
            className="px-4 py-2 grid grid-cols-[34px_1fr_34px] items-center gap-2 select-none"
            style={{ borderBottom: '1px solid var(--p-divider)' }}
            onTouchStart={(e) => {
              const t = e.touches[0];
              if (!t || t.clientX <= 28) {
                barTouchRef.current.active = false;
                return;
              }
              barTouchRef.current = { x: t.clientX, y: t.clientY, active: true, lockedHorizontal: false };
              setBarDragging(false);
            }}
            onTouchMove={(e) => {
              if (!barTouchRef.current.active) return;
              const t = e.touches[0];
              if (!t) return;
              const dx = t.clientX - barTouchRef.current.x;
              const dy = t.clientY - barTouchRef.current.y;
              if (!barTouchRef.current.lockedHorizontal) {
                if (Math.abs(dy) > 14 && Math.abs(dy) > Math.abs(dx)) {
                  barTouchRef.current.active = false;
                  setBarDragX(0);
                  setBarDragging(false);
                  return;
                }
                if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 1.1) {
                  barTouchRef.current.lockedHorizontal = true;
                  setBarDragging(true);
                }
              }
              if (barTouchRef.current.lockedHorizontal) {
                const atEdge = (dx > 0 && !prevPeer) || (dx < 0 && !nextPeer);
                const factor = atEdge ? 0.16 : 0.42;
                setBarDragX(Math.max(-36, Math.min(36, dx * factor)));
              }
            }}
            onTouchEnd={(e) => {
              if (!barTouchRef.current.active) return;
              const wasHorizontal = barTouchRef.current.lockedHorizontal;
              barTouchRef.current.active = false;
              barTouchRef.current.lockedHorizontal = false;
              setBarDragging(false);
              setBarDragX(0);
              const t = e.changedTouches[0];
              if (!t) return;
              const dx = t.clientX - barTouchRef.current.x;
              const dy = t.clientY - barTouchRef.current.y;
              if ((wasHorizontal || Math.abs(dx) > Math.abs(dy) * 1.2) && Math.abs(dx) > 38) {
                if (dx < 0 && nextPeer) triggerSwitch(nextPeer.id, 'next');
                else if (dx > 0 && prevPeer) triggerSwitch(prevPeer.id, 'prev');
              }
            }}
            onTouchCancel={() => {
              barTouchRef.current.active = false;
              barTouchRef.current.lockedHorizontal = false;
              setBarDragging(false);
              setBarDragX(0);
            }}
          >
            <button
              type="button"
              disabled={!prevPeer}
              onClick={() => prevPeer && triggerSwitch(prevPeer.id, 'prev')}
              className={`btn-secondary w-[34px] h-[34px] flex items-center justify-center cursor-pointer ${
                !prevPeer ? 'opacity-30 pointer-events-none' : ''
              }`}
              title={prevPeer ? `Trước: ${getFullName(prevPeer)}` : 'Đầu danh sách'}
              aria-label="Thiếu nhi trước"
            >
              <CaretLeft size={16} weight="bold" />
            </button>

            <button
              type="button"
              onClick={() => setPickerOpen(true)}
              className="btn-ghost h-[34px] px-2.5 flex items-center justify-center min-w-0 mx-auto max-w-full overflow-hidden cursor-pointer"
              title="Vuốt trái/phải hoặc chạm để đổi nhanh thiếu nhi"
            >
              <span
                style={{
                  transform: `translate3d(${barDragX}px, 0, 0)`,
                  opacity: barDragX ? Math.max(0.65, 1 - Math.abs(barDragX) / 110) : 1,
                  transition: barDragging
                    ? 'none'
                    : 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease',
                }}
                className="inline-flex items-center justify-center min-w-0 max-w-full"
              >
                <span
                  key={`sw-name-${switchAnim.key}-${p.id}`}
                  className={`inline-flex items-center justify-center gap-2 min-w-0 max-w-full ${switchAnimClass}`}
                >
                  <span className="px-2 py-0.5 rounded-full p-subtle text-[11px] font-bold tabular-nums shrink-0">
                    {currentIdx + 1}/{peerList.length}
                  </span>
                  <span className="text-sm font-semibold clamp-1">{getFullName(p)}</span>
                  <CaretDown size={13} weight="bold" className="p-muted shrink-0" />
                </span>
              </span>
            </button>

            <button
              type="button"
              disabled={!nextPeer}
              onClick={() => nextPeer && triggerSwitch(nextPeer.id, 'next')}
              className={`btn-secondary w-[34px] h-[34px] flex items-center justify-center cursor-pointer ${
                !nextPeer ? 'opacity-30 pointer-events-none' : ''
              }`}
              title={nextPeer ? `Tiếp: ${getFullName(nextPeer)}` : 'Cuối danh sách'}
              aria-label="Thiếu nhi tiếp theo"
            >
              <CaretRight size={16} weight="bold" />
            </button>
          </div>
        )}

        <div className="px-4 py-2">
          <div className={`grid ${tabs.length === 3 ? 'grid-cols-3' : 'grid-cols-2'} p-1 rounded-full p-subtle`}>
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => onTabChange(t.id)}
                className={`py-1.5 px-2 rounded-full text-xs font-semibold transition cursor-pointer clamp-1 ${
                  resolvedTab === t.id ? 'p-surface p-shadow' : 'p-muted'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div
        key={`profile-body-${p.id}`}
        className={`px-4 pt-3.5 space-y-3.5 overflow-x-hidden ${switchAnimClass}`}
      >
        {/* TAB 1: OVERVIEW (Hero Card + Inline QR + Personal Info + Family + Scores + Notes) */}
        {resolvedTab === 'overview' && (
          <div className="space-y-4">
            {/* Compact Hero Profile Card */}
            <section className="p-surface rounded-[22px] p-4 p-shadow space-y-3.5">
              <div className="flex items-center gap-3.5">
                <div
                  className="rounded-full d-avatar flex items-center justify-center font-bold text-lg shrink-0"
                  style={{ width: 58, height: 58 }}
                >
                  {getInitials(p)}
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="text-xs p-muted clamp-1">{getSaintWithHonorific(p) || 'Chưa có Tên Thánh'}</div>
                  <h1 className="text-lg font-bold tracking-tight leading-snug clamp-2">{getFullName(p)}</h1>
                  <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                    <span className="d-pill px-2.5 py-0.5 rounded-full text-xs font-semibold clamp-1">
                      {isStaff ? PERSON_TYPES[p.personType].label : `${div.shortName}${cls ? ` · ${cls.name}` : ''}`}
                    </span>
                    <span className="st-pill st-success">{p.status || 'Đang sinh hoạt'}</span>
                  </div>
                </div>
              </div>

              {primaryPhone && isValidPhone(primaryPhone) && (
                <div className="grid grid-cols-2 gap-2 pt-2" style={{ borderTop: '1px solid var(--p-divider)' }}>
                  <a
                    href={`tel:${primaryPhone.replace(/\D/g, '')}`}
                    className="btn-secondary py-2 px-3 text-sm font-semibold inline-flex items-center justify-center gap-1.5"
                  >
                    <Phone size={16} /> Gọi điện
                  </a>
                  <a
                    href={`sms:${primaryPhone.replace(/\D/g, '')}`}
                    className="btn-ghost py-2 px-3 text-sm font-semibold inline-flex items-center justify-center gap-1.5"
                    style={{ border: '1px solid var(--p-border)' }}
                  >
                    <ChatCircle size={16} /> Nhắn tin
                  </a>
                </div>
              )}

              <div className="space-y-1.5 pt-2" style={{ borderTop: '1px solid var(--p-divider)' }}>
                <div className="flex items-center justify-between text-xs">
                  <span className="p-muted inline-flex items-center gap-1 font-medium">
                    Độ hoàn thiện hồ sơ
                    <button
                      type="button"
                      onClick={() => onOpenInfo('completeness')}
                      className="btn-ghost w-5 h-5 inline-flex items-center justify-center cursor-pointer"
                    >
                      <Info size={14} />
                    </button>
                  </span>
                  <span className={`st-pill ${pctBadgeClass}`}>{a.pct}%</span>
                </div>
                <div className="h-1.5 rounded-full p-subtle overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${a.pct}%`,
                      background: a.pct === 100 ? '#16A34A' : a.hasMissingPhone || a.invalidPhone ? '#EA580C' : '#2563EB',
                    }}
                  />
                </div>
              </div>
            </section>
            {/* Inline Ready-to-Scan QR Card right on Overview */}
            <section className="p-surface rounded-[22px] p-4 p-shadow flex items-center gap-4">
              <InlineQrSvg value={p.userId} size={108} />
              <div className="min-w-0 flex-1 space-y-2">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider p-muted">
                    Mã QR điểm danh nhanh
                  </div>
                  <button
                    type="button"
                    onClick={() => onCopy(p.userId, `Đã sao chép ${p.userId}`)}
                    className="mt-1 inline-flex items-center gap-1 font-mono text-sm font-bold hover:underline cursor-pointer"
                  >
                    <span className="clamp-1">{p.userId}</span>
                    <Copy size={14} className="p-muted shrink-0" />
                  </button>
                </div>
                <p className="text-xs p-muted leading-relaxed clamp-2">
                  Đưa mã này trước camera để điểm danh ngay hoặc bấm xem thẻ để tải in.
                </p>
                <button
                  type="button"
                  onClick={onOpenQr}
                  className="btn-secondary px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <QrCode size={15} weight="bold" />
                  <span>Xem &amp; Tải thẻ QR</span>
                </button>
              </div>
            </section>

            <section className="p-surface rounded-[22px] p-4 p-shadow space-y-3 text-sm">
              <h2 className="text-[15px] font-bold">Thông tin cá nhân</h2>
              <div className="grid grid-cols-2 gap-y-3 gap-x-4">
                <div className="min-w-0">
                  <div className="text-xs p-muted">Họ &amp; tên</div>
                  <div className="font-semibold mt-0.5 clamp-2">{getFullName(p)}</div>
                </div>
                <div className="min-w-0">
                  <div className="text-xs p-muted">Mã định danh (User ID)</div>
                  <button
                    type="button"
                    onClick={() => onCopy(p.userId, `Đã sao chép ${p.userId}`)}
                    className="mt-0.5 inline-flex items-center gap-1 font-mono text-xs font-semibold p-muted hover:underline cursor-pointer"
                  >
                    <span className="clamp-1">{p.userId}</span>
                    <Copy size={13} className="shrink-0" />
                  </button>
                </div>
                <div>
                  <div className="text-xs p-muted">Giới tính</div>
                  <div className="font-medium mt-0.5">{p.gender || '—'}</div>
                </div>
                <div>
                  <div className="text-xs p-muted">Ngày sinh</div>
                  <div className="font-medium mt-0.5">
                    {p.dob ? `${p.dob}${age ? ` (${age}t)` : ''}` : <span className="st-pill st-warning">Chưa có</span>}
                  </div>
                </div>
                <div className="min-w-0">
                  <div className="text-xs p-muted">Nơi sinh</div>
                  <div className="font-medium mt-0.5 clamp-1">{p.birthPlace || '—'}</div>
                </div>
                <div className="min-w-0">
                  <div className="text-xs p-muted">Ngày bổn mạng</div>
                  <div className="font-medium mt-0.5 clamp-1">
                    {feastInfo ? (
                      <span className="inline-flex items-center gap-1.5">
                        <span className="st-pill st-info tabular-nums">{feastInfo.feastDay}</span>
                        {feastInfo.feastTitle && (
                          <span className="text-xs p-muted clamp-1">{feastInfo.feastTitle}</span>
                        )}
                      </span>
                    ) : (
                      '—'
                    )}
                  </div>
                </div>
                <div className="col-span-2 min-w-0">
                  <div className="text-xs p-muted">Địa chỉ</div>
                  <div className="font-medium mt-0.5 clamp-2">
                    {p.address || <span className="st-pill st-warning">Chưa cập nhật</span>}
                  </div>
                </div>
                <div className="min-w-0">
                  <div className="text-xs p-muted">Năm học</div>
                  <div className="font-medium mt-0.5 tabular-nums clamp-1">
                    {p.academicYear || '—'}
                  </div>
                </div>
                <div className="min-w-0">
                  <div className="text-xs p-muted">Ngày tạo hồ sơ</div>
                  <div className="font-medium mt-0.5 tabular-nums text-xs p-muted clamp-1">
                    {formatDateTimeVi(p.createdAt)}
                  </div>
                </div>
                {(p.updatedAt || p.importSource) && (
                  <div className="col-span-2 min-w-0 pt-2" style={{ borderTop: '1px solid var(--p-divider)' }}>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs p-muted">
                      {p.updatedAt && (
                        <span className="tabular-nums">Cập nhật: {formatDateTimeVi(p.updatedAt)}</span>
                      )}
                      {p.importSource && (
                        <span className="clamp-1">Nguồn: {p.importSource}</span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </section>

            {isStaff ? (
              <section className="p-surface rounded-[22px] p-4 p-shadow space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <h2 className="text-[15px] font-bold">Phục vụ &amp; Liên hệ</h2>
                  <button
                    type="button"
                    onClick={() => onOpenInfo('tenure')}
                    className="btn-ghost w-7 h-7 inline-flex items-center justify-center p-muted cursor-pointer"
                  >
                    <Info size={16} />
                  </button>
                </div>
                <div className="p-divider">
                  <div className="py-2.5 flex items-center justify-between gap-3">
                    <span className="text-xs p-muted shrink-0">Thời gian hoạt động</span>
                    <span className="font-semibold tabular-nums clamp-1">{formatActivePeriod(p)}</span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-3">
                    <span className="text-xs p-muted shrink-0">Nhiệm vụ</span>
                    <span className="font-medium text-right clamp-2">{p.roleTitle || '—'}</span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-3">
                    <span className="text-xs p-muted inline-flex items-center gap-1 shrink-0">
                      Điện thoại
                      <button
                        type="button"
                        onClick={() => onOpenInfo('privacyPhone')}
                        className="btn-ghost w-5 h-5 inline-flex items-center justify-center cursor-pointer"
                      >
                        <Info size={14} />
                      </button>
                    </span>
                    <div>{p.phone ? renderPhoneChip(p.phone, 0) : '—'}</div>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-3">
                    <span className="text-xs p-muted shrink-0">Email</span>
                    <span className="font-medium clamp-1">{p.email || '—'}</span>
                  </div>
                </div>
              </section>
            ) : (
              <section className="p-surface rounded-[22px] p-4 p-shadow space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <h2 className="text-[15px] font-bold">Gia đình &amp; Phụ huynh</h2>
                  <button
                    type="button"
                    onClick={() => onOpenInfo('privacyPhone')}
                    className="btn-ghost w-7 h-7 inline-flex items-center justify-center p-muted cursor-pointer"
                  >
                    <Info size={16} />
                  </button>
                </div>
                {p.guardians?.father || p.guardians?.mother || p.guardians?.phones?.length ? (
                  <div className="p-divider">
                    <div className="py-2.5 flex items-center justify-between gap-3">
                      <span className="text-xs p-muted shrink-0">Cha</span>
                      {p.guardians?.father ? (
                        <div className="flex items-center gap-2 min-w-0 justify-end">
                          <span
                            className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0"
                            style={{ background: 'var(--p-subtle)', color: 'var(--p-fg)' }}
                          >
                            {getTextInitials(p.guardians.father)}
                          </span>
                          <span className="font-semibold text-right clamp-1">{p.guardians.father}</span>
                        </div>
                      ) : (
                        <span className="font-semibold">—</span>
                      )}
                    </div>
                    <div className="py-2.5 flex items-center justify-between gap-3">
                      <span className="text-xs p-muted shrink-0">Mẹ</span>
                      {p.guardians?.mother ? (
                        <div className="flex items-center gap-2 min-w-0 justify-end">
                          <span
                            className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0"
                            style={{ background: 'var(--p-subtle)', color: 'var(--p-fg)' }}
                          >
                            {getTextInitials(p.guardians.mother)}
                          </span>
                          <span className="font-semibold text-right clamp-1">{p.guardians.mother}</span>
                        </div>
                      ) : (
                        <span className="font-semibold">—</span>
                      )}
                    </div>
                    <div className="py-2.5 flex items-start justify-between gap-3">
                      <span className="text-xs p-muted shrink-0 pt-1">Điện thoại</span>
                      <div className="flex flex-col items-end gap-1">
                        {(p.guardians?.phones || []).map((phStr, i) => renderPhoneChip(phStr, i))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="py-2">
                    <span className="st-pill st-warning">Chưa có thông tin phụ huynh</span>
                  </div>
                )}

                {siblings.length > 0 && (
                  <div className="pt-3 space-y-2" style={{ borderTop: '1px solid var(--p-divider)' }}>
                    <div className="text-xs p-muted">Anh / Chị / Em cùng sinh hoạt</div>
                    <div className="flex flex-wrap gap-2">
                      {siblings.map((sb) => (
                        <button
                          key={sb.id}
                          type="button"
                          onClick={() => onOpenProfile(sb.id)}
                          className={`div-${sb.division} btn-ghost pl-1.5 pr-3 py-1 text-xs font-semibold inline-flex items-center gap-2 cursor-pointer max-w-full`}
                          style={{ border: '1px solid var(--p-border)' }}
                        >
                          <span className="w-6 h-6 rounded-full d-avatar flex items-center justify-center font-bold text-[10px] shrink-0">
                            {getInitials(sb)}
                          </span>
                          <span className="clamp-1">
                            {getDisplayWithSaint(sb)} · {classes.find((c) => c.id === sb.classId)?.name || ''}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            )}

            {!isStaff && canViewScores && scoreSheet && (() => {
              const pScores = scoreSheet.scores[p.id];
              const hk1 = calcTermAverage(pScores, scoreSheet.columns, 'HK1');
              const hk2 = calcTermAverage(pScores, scoreSheet.columns, 'HK2');
              const yr = calcYearAverage(hk1, hk2, scoreSheet.hk1Weight);
              const rank = resolveScoreRank(yr ?? hk2 ?? hk1, scoreSheet);
              return (
                <section className="p-surface rounded-[22px] p-4 p-shadow space-y-2.5 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-[15px] font-bold">
                      Điểm số ({scoreSheet.academicYear.replace('-', '–')})
                    </h2>
                    {rank && <span className={`st-pill ${rank.pillClass}`}>{rank.label}</span>}
                  </div>
                  <div className="grid grid-cols-3 text-center pt-1">
                    <div>
                      <div className="text-base font-bold tabular-nums">{formatScore(hk1)}</div>
                      <div className="text-xs p-muted">HK1</div>
                    </div>
                    <div
                      style={{
                        borderLeft: '1px solid var(--p-divider)',
                        borderRight: '1px solid var(--p-divider)',
                      }}
                    >
                      <div className="text-base font-bold tabular-nums">{formatScore(hk2)}</div>
                      <div className="text-xs p-muted">HK2</div>
                    </div>
                    <div>
                      <div
                        className="text-base font-bold tabular-nums"
                        style={{ color: yr !== null ? 'var(--p-brand-text)' : 'var(--p-fg)' }}
                      >
                        {formatScore(yr)}
                      </div>
                      <div className="text-xs p-muted">Cả năm</div>
                    </div>
                  </div>
                </section>
              );
            })()}

            <section className="p-surface rounded-[22px] p-4 p-shadow space-y-2 text-sm">
              <h2 className="text-[15px] font-bold">Ghi chú mục vụ</h2>
              <p className="text-sm p-muted leading-relaxed clamp-2">{p.notes || 'Chưa có ghi chú.'}</p>
            </section>
          </div>
        )}

        {/* TAB 2: SYNCHRONIZED ATTENDANCE HISTORY */}
        {resolvedTab === 'attendance' && !isStaff && (
          <div className="space-y-3.5">
            <section className="p-surface rounded-[22px] p-4 p-shadow grid grid-cols-3 text-center">
              <div className="py-0.5">
                <div className="text-lg font-bold tabular-nums" style={{ color: 'var(--p-success)' }}>
                  {attStats.present}
                  {attStats.recorded > 0 && (
                    <span className="text-xs font-semibold ml-1">({attStats.rate}%)</span>
                  )}
                </div>
                <div className="text-xs p-muted clamp-1">Có mặt</div>
              </div>
              <div
                className="py-0.5"
                style={{ borderLeft: '1px solid var(--p-divider)', borderRight: '1px solid var(--p-divider)' }}
              >
                <div className="text-lg font-bold tabular-nums" style={{ color: '#2563EB' }}>
                  {attStats.excused}
                </div>
                <div className="text-xs p-muted clamp-1">Có phép</div>
              </div>
              <div className="py-0.5">
                <div className="text-lg font-bold tabular-nums" style={{ color: 'var(--p-warning)' }}>
                  {attStats.absent}
                </div>
                <div className="text-xs p-muted clamp-1">Vắng</div>
              </div>
            </section>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {SESSION_FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setAttFilter(f.id)}
                  className={`drill-chip shrink-0 ${attFilter === f.id ? 'is-active' : ''}`}
                >
                  <span>{f.label}</span>
                </button>
              ))}
            </div>

            <section
              className="-mx-4 p-surface"
              style={{
                borderTop: '1px solid var(--p-divider)',
                borderBottom: '1px solid var(--p-divider)',
              }}
            >
              <div
                className="px-4 py-2.5 flex items-center justify-between text-xs font-bold p-muted"
                style={{ borderBottom: '1px solid var(--p-divider)' }}
              >
                <span>Lịch sử điểm danh theo buổi</span>
                <span className="tabular-nums">{visibleAttEntries.length} buổi</span>
              </div>

              {visibleAttEntries.length === 0 ? (
                <div className="py-10 px-4 text-center text-sm p-muted">
                  Chưa có dữ liệu điểm danh ở hạng mục này.
                </div>
              ) : (
                <div className="p-divider">
                  {visibleAttEntries.map(({ session, record, holidayMatch }) => {
                    const typeMeta = SESSION_TYPE_META[session.sessionType];
                    const isWaived = Boolean(holidayMatch?.skipsAttendance);
                    const isToday = session.date === todayIso;
                    const isFuture = session.date > todayIso;
                    const holColor = holidayMatch?.holidayType
                      ? HOLIDAY_COLOR_META[holidayMatch.holidayType.color]
                      : HOLIDAY_COLOR_META.amber;
                    const recMeta = record ? ATTENDANCE_STATUS_META[record.status] : null;

                    return (
                      <div
                        key={session.id}
                        onClick={() => onOpenAttendanceSession(session.id, p.classId)}
                        className={`list-row px-4 py-3 flex items-center justify-between gap-3 cursor-pointer transition-opacity ${
                          isFuture ? 'opacity-45 hover:opacity-75' : ''
                        }`}
                        style={
                          isToday
                            ? { background: 'color-mix(in srgb, var(--p-brand) 5%, transparent)' }
                            : undefined
                        }
                      >
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className={`st-pill ${typeMeta.badgeClass}`}>{typeMeta.label}</span>
                            {isToday && (
                              <span
                                className="st-pill"
                                style={{
                                  background: 'var(--p-brand-soft)',
                                  color: 'var(--p-brand-text)',
                                }}
                              >
                                Hôm nay
                              </span>
                            )}
                            {isFuture && !isWaived && (
                              <span className="st-pill p-subtle p-muted">Chưa tới</span>
                            )}
                          </div>
                          <div className="text-[15px] font-semibold leading-snug clamp-1">
                            {session.title}
                          </div>
                          <div className="flex items-center gap-2 text-xs p-muted">
                            <span className="font-semibold" style={{ color: 'var(--p-fg)' }}>
                              {formatViDate(session.date)}
                            </span>
                            <span className="inline-flex items-center gap-1 tabular-nums">
                              <Clock size={12} /> {session.startTime}
                            </span>
                            {record && (
                              <span className="clamp-1">
                                · {record.method === 'QR' ? 'Quét QR' : 'Thủ công'}
                                {record.checkedAt ? ` (${record.checkedAt})` : ''}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {isWaived ? (
                            <span
                              className="st-pill inline-flex items-center gap-1"
                              style={{ backgroundColor: holColor.bg, color: holColor.fg }}
                            >
                              <CalendarSlash size={12} /> Nghỉ
                            </span>
                          ) : recMeta ? (
                            <span className={`st-pill ${recMeta.badgeClass} inline-flex items-center gap-1`}>
                              {record?.status === 'PRESENT' && <CalendarCheck size={12} weight="bold" />}
                              {recMeta.shortLabel}
                            </span>
                          ) : (
                            <span className="st-pill p-subtle p-muted">
                              {isFuture ? 'Xin phép' : 'Chưa ĐD'}
                            </span>
                          )}
                          <CaretRight size={15} className="p-muted" />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}

        {/* TAB 3: SACRAMENTS & CLASS HISTORY / ASSIGNED CLASSES */}
        {resolvedTab === 'sacraments' && (
          <div className="space-y-4">
            <section className="p-surface rounded-[22px] p-4 p-shadow">
              <h2 className="text-[15px] font-bold mb-1">Hành trình Bí tích</h2>
              <div className="p-divider">
                {renderSacrament('Bí tích Rửa Tội', p.sacraments?.baptism)}
                {renderSacrament('Rước Lễ Lần Đầu', p.sacraments?.firstCommunion)}
                {renderSacrament('Bí tích Thêm Sức', p.sacraments?.confirmation)}
              </div>
            </section>

            <section className="p-surface rounded-[22px] p-4 p-shadow space-y-3 text-sm">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[15px] font-bold clamp-1">{isStaff ? 'Lớp đang phụ trách' : 'Lịch sử lớp học'}</h2>
                {!isStaff && canYearEnd && (
                  <button
                    type="button"
                    onClick={onOpenYearEnd}
                    className="btn-ghost px-2.5 py-1 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
                    style={{ color: 'var(--p-brand-text)' }}
                  >
                    <GraduationCap size={16} />
                    <span>{p.yearEndDecision ? 'Sửa xét lớp' : 'Xét cuối năm'}</span>
                  </button>
                )}
              </div>

              {isStaff ? (
                <div className="flex flex-wrap gap-2 pt-1">
                  {(p.assignedClasses || []).includes('ALL') ? (
                    <span className="text-sm font-medium">Toàn bộ các lớp trong Xứ Đoàn</span>
                  ) : (p.assignedClasses || []).length > 0 ? (
                    (p.assignedClasses || []).map((cid) => {
                      const c = classes.find((x) => x.id === cid);
                      return c ? (
                        <button
                          key={cid}
                          type="button"
                          onClick={() => onOpenClassDetail(cid)}
                          className={`div-${c.division} d-pill px-3 py-1 rounded-full text-xs font-semibold cursor-pointer`}
                        >
                          {c.name} →
                        </button>
                      ) : null;
                    })
                  ) : (
                    <span className="text-xs p-muted">Chưa phân công lớp cụ thể.</span>
                  )}
                </div>
              ) : (
                <>
                  {p.yearEndDecision && (
                    <div className="rounded-2xl p-3 space-y-1" style={{ background: 'var(--p-subtle)' }}>
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`st-pill ${
                            p.yearEndDecision.outcome === 'PROMOTED' ? 'st-success' : 'st-warning'
                          }`}
                        >
                          {p.yearEndDecision.outcome === 'PROMOTED' ? 'Lên lớp' : 'Ở lại'} · 2027–2028
                        </span>
                        <span className="text-xs p-muted">{p.yearEndDecision.decidedAt}</span>
                      </div>
                      <div className="text-sm font-semibold clamp-1">Lớp năm mới: {p.yearEndDecision.nextClassName}</div>
                      {p.yearEndDecision.reason && (
                        <div className="text-xs p-muted leading-relaxed clamp-2">Lý do: {p.yearEndDecision.reason}</div>
                      )}
                    </div>
                  )}

                  <div className="p-divider">
                    <div
                      onClick={() => cls && onOpenClassDetail(cls.id)}
                      className={`py-2.5 flex items-center justify-between gap-2 ${cls ? 'cursor-pointer' : ''}`}
                    >
                      <span className="font-semibold clamp-1">
                        2026–2027 · {cls?.name || 'Chưa xếp lớp'}
                      </span>
                      <span className="st-pill st-success shrink-0">Hiện tại</span>
                    </div>

                    {(p.classHistory || []).map((h, i) => (
                      <div key={`${h.year}-${i}`} className="py-2.5 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium clamp-1">
                            {h.year} · {h.className}
                          </span>
                          <span
                            className={`st-pill ${h.outcome === 'PROMOTED' ? 'st-success' : 'st-warning'} shrink-0`}
                          >
                            {h.outcome === 'PROMOTED' ? 'Lên lớp' : 'Ở lại'}
                          </span>
                        </div>
                        {h.reason && <div className="text-xs p-muted clamp-2">Lý do: {h.reason}</div>}
                      </div>
                    ))}

                    {p.previousClass && (
                      <div className="py-2.5 flex items-center justify-between text-xs p-muted">
                        <span className="clamp-1">2025–2026 · {p.previousClass}</span>
                        <span className="shrink-0">Lớp cũ</span>
                      </div>
                    )}
                  </div>

                  {classStaff.length > 0 && (
                    <AssignedStaffSection staff={classStaff} onOpenProfile={(pid) => onOpenProfile(pid)} />
                  )}
                </>
              )}
            </section>
          </div>
        )}
      </div>

      {/* Quick Peer Switcher Bottom Sheet */}
      <BottomSheet
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        title={isStaff ? 'Chuyển nhanh Ban Giáo Lý' : `Đổi thiếu nhi · ${cls?.name || 'Danh sách'}`}
        footer={
          <button
            type="button"
            onClick={() => setPickerOpen(false)}
            className="btn-ghost w-full py-2.5 text-sm font-semibold cursor-pointer"
          >
            Đóng
          </button>
        }
      >
        <div className="space-y-3">
          <div className="relative">
            <MagnifyingGlass
              size={16}
              className="p-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            />
            <input
              type="text"
              value={peerSearch}
              onChange={(e) => setPeerSearch(e.target.value)}
              placeholder={isStaff ? 'Tìm tên thánh, họ tên Ban Giáo Lý...' : 'Tìm tên thánh, họ tên hoặc mã em...'}
              className="p-input w-full rounded-full pl-10 pr-3.5 py-2 text-sm"
            />
          </div>

          <div className="p-divider max-h-72 overflow-y-auto">
            {filteredPeers.length === 0 ? (
              <div className="py-8 text-center text-xs p-muted">
                Không tìm thấy kết quả phù hợp với &ldquo;{peerSearch}&rdquo;.
              </div>
            ) : (
              filteredPeers.map((peer) => {
                const origIdx = peerList.findIndex((o) => o.id === peer.id);
                const isCur = peer.id === p.id;
                return (
                  <button
                    key={peer.id}
                    type="button"
                    onClick={() => {
                      setPickerOpen(false);
                      setPeerSearch('');
                      if (!isCur) {
                        triggerSwitch(peer.id, origIdx > currentIdx ? 'next' : 'prev');
                      }
                    }}
                    className={`div-${peer.division} list-row w-full py-2.5 px-2 flex items-center justify-between gap-2.5 text-left cursor-pointer`}
                    style={isCur ? { background: 'var(--p-brand-soft)', borderRadius: 14 } : undefined}
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <span className="w-5 text-right font-mono text-xs p-muted tabular-nums shrink-0">
                        {String(origIdx + 1).padStart(2, '0')}
                      </span>
                      <div className="w-8 h-8 rounded-full d-avatar flex items-center justify-center font-bold text-xs shrink-0">
                        {getInitials(peer)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs p-muted leading-tight clamp-1">{peer.saintName || '—'}</div>
                        <div className="text-sm font-semibold clamp-1">{getFullName(peer)}</div>
                      </div>
                    </div>
                    {isCur && (
                      <Check size={16} weight="bold" style={{ color: 'var(--p-brand-text)' }} className="shrink-0" />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      </BottomSheet>
    </div>
  );
};
