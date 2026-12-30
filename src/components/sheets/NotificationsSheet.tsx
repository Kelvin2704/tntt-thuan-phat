import React, { useMemo } from 'react';
import {
  Bell,
  CalendarCheck,
  CalendarHeart,
  CalendarSlash,
  CaretRight,
  CloudArrowUp,
  ShieldCheck,
  UserMinus,
  WarningCircle,
} from '@phosphor-icons/react';
import { BottomSheet } from '../BottomSheet';
import { PERSON_TYPES } from '../../data/constants';
import { getUpcomingFeastPeople } from '../../data/saintDefaults';
import {
  findMatchingHolidayForSession,
  formatViDate,
  toIsoDate,
} from '../../data/scheduleDefaults';
import type {
  AttendanceRecord,
  ClassScheduleSession,
  HolidayEvent,
  HolidayType,
  ParishClass,
  Person,
  SaintFeastConfig,
  UserAccountProfile,
} from '../../types/parish';
import { computeClassAttendanceSummary } from '../../utils/attendanceUtils';
import { analyzeProfile, getDisplayWithSaint } from '../../utils/formatters';

interface NotificationsSheetProps {
  open: boolean;
  onClose: () => void;
  classes: ParishClass[];
  people: Person[];
  schedules: ClassScheduleSession[];
  holidays: HolidayEvent[];
  holidayTypes: HolidayType[];
  attendance: AttendanceRecord[];
  saintFeasts: SaintFeastConfig[];
  pendingMemberCount: number;
  userAccount: UserAccountProfile | null;
  onOpenSession: (sessionId: string) => void;
  onOpenClassAttendance: (classId: string) => void;
  onOpenProfile: (personId: string) => void;
  onOpenHolidays: () => void;
  onOpenStudents: () => void;
  onOpenAccount: () => void;
  onOpenAccessControl: () => void;
}

export interface ParishNotificationItem {
  id: string;
  kind: 'session' | 'pending' | 'absence' | 'feast' | 'holiday' | 'profile' | 'cloud';
  title: string;
  subtitle: string;
  onClick: () => void;
}

export function useParishNotifications({
  classes,
  people,
  schedules,
  holidays,
  holidayTypes,
  attendance,
  saintFeasts,
  pendingMemberCount,
  userAccount,
  onOpenSession,
  onOpenClassAttendance,
  onOpenProfile,
  onOpenHolidays,
  onOpenStudents,
  onOpenAccount,
  onOpenAccessControl,
}: Omit<NotificationsSheetProps, 'open' | 'onClose'>): ParishNotificationItem[] {
  return useMemo(() => {
    const items: ParishNotificationItem[] = [];
    const todayIso = toIsoDate(new Date());
    const in7 = new Date();
    in7.setDate(in7.getDate() + 7);
    const next7Iso = toIsoDate(in7);

    // 1. Pending member approvals for admins
    if (pendingMemberCount > 0) {
      items.push({
        id: 'notif-pending-members',
        kind: 'pending',
        title: `${pendingMemberCount} tài khoản mới đang chờ duyệt`,
        subtitle: 'Bấm để cấp vai trò và phạm vi lớp phụ trách',
        onClick: onOpenAccessControl,
      });
    }

    // 2. Active sessions today (not waived by holiday)
    schedules
      .filter((s) => s.date === todayIso)
      .forEach((s) => {
        const hol = findMatchingHolidayForSession(s, holidays, holidayTypes);
        if (hol?.skipsAttendance) return;
        const present = attendance.filter(
          (r) => r.sessionId === s.id && r.status === 'PRESENT',
        ).length;
        items.push({
          id: `notif-sch-${s.id}`,
          kind: 'session',
          title: `Điểm danh hôm nay: ${s.title}`,
          subtitle: `${s.startTime}–${s.endTime} · ${present > 0 ? `${present} em đã có mặt` : 'Chưa điểm danh'}`,
          onClick: () => onOpenSession(s.id),
        });
      });

    // 3. Consecutive absence / low attendance alerts across visible classes
    const students = people.filter((p) => !PERSON_TYPES[p.personType].isStaff);
    const flaggedClasses: Array<{ cls: ParishClass; count: number }> = [];
    classes.forEach((cls) => {
      const clsStudents = students.filter((s) => s.classId === cls.id);
      if (clsStudents.length === 0) return;
      const summary = computeClassAttendanceSummary(
        cls.id,
        clsStudents,
        schedules,
        attendance,
        holidays,
        holidayTypes,
      );
      if (summary.alertStudents.length > 0) {
        flaggedClasses.push({ cls, count: summary.alertStudents.length });
      }
    });
    if (flaggedClasses.length > 0) {
      const totalFlagged = flaggedClasses.reduce((sum, x) => sum + x.count, 0);
      const topClassNames = flaggedClasses
        .slice(0, 2)
        .map((x) => `${x.cls.name} (${x.count})`)
        .join(', ');
      items.push({
        id: 'notif-absence-alerts',
        kind: 'absence',
        title: `${totalFlagged} thiếu nhi vắng nhiều cần nhắc nhở`,
        subtitle:
          flaggedClasses.length > 2
            ? `${topClassNames} và ${flaggedClasses.length - 2} lớp khác`
            : topClassNames,
        onClick: () => onOpenClassAttendance(flaggedClasses[0].cls.id),
      });
    }

    // 4. Upcoming Saint feast days within next 7 days
    const upcomingFeasts = getUpcomingFeastPeople(people, saintFeasts, 7);
    upcomingFeasts.slice(0, 3).forEach((m) => {
      items.push({
        id: `notif-feast-${m.person.id}`,
        kind: 'feast',
        title:
          m.daysUntil === 0
            ? `Hôm nay Bổn mạng: ${getDisplayWithSaint(m.person)}`
            : `Sắp tới Bổn mạng (${m.feastDay}): ${getDisplayWithSaint(m.person)}`,
        subtitle: m.feastTitle
          ? `${m.feastTitle}${m.daysUntil > 0 ? ` · Còn ${m.daysUntil} ngày` : ''}`
          : m.daysUntil === 0
            ? 'Chúc mừng ngày Bổn mạng!'
            : `Còn ${m.daysUntil} ngày nữa`,
        onClick: () => onOpenProfile(m.person.id),
      });
    });

    // 5. Upcoming holidays within next 7 days
    holidays
      .filter((h) => h.endDate >= todayIso && h.startDate <= next7Iso)
      .slice(0, 3)
      .forEach((h) => {
        items.push({
          id: `notif-hol-${h.id}`,
          kind: 'holiday',
          title: `Ngày nghỉ sắp tới: ${h.title}`,
          subtitle: `${formatViDate(h.startDate)}${h.skipAttendance ? ' · Miễn điểm danh' : ''}`,
          onClick: onOpenHolidays,
        });
      });

    // 6. Incomplete student profiles
    const incompleteCount = students.filter((s) => analyzeProfile(s).pct < 100).length;
    if (incompleteCount > 0) {
      items.push({
        id: 'notif-incomplete',
        kind: 'profile',
        title: `${incompleteCount} hồ sơ thiếu nhi cần bổ sung`,
        subtitle: 'Thiếu SĐT phụ huynh, địa chỉ hoặc thông tin Bí tích',
        onClick: onOpenStudents,
      });
    }

    // 7. Google Cloud backup reminder if not signed in
    if (!userAccount && people.length > 0) {
      items.push({
        id: 'notif-cloud',
        kind: 'cloud',
        title: 'Chưa kết nối lưu trữ Google Cloud',
        subtitle: 'Đăng nhập để đồng bộ miễn phí danh sách & điểm danh',
        onClick: onOpenAccount,
      });
    }

    return items;
  }, [
    classes,
    people,
    schedules,
    holidays,
    holidayTypes,
    attendance,
    saintFeasts,
    pendingMemberCount,
    userAccount,
    onOpenSession,
    onOpenClassAttendance,
    onOpenProfile,
    onOpenHolidays,
    onOpenStudents,
    onOpenAccount,
    onOpenAccessControl,
  ]);
}

export const NotificationsSheet: React.FC<{
  open: boolean;
  onClose: () => void;
  items: ParishNotificationItem[];
}> = ({ open, onClose, items }) => {
  const iconForKind = (kind: ParishNotificationItem['kind']) => {
    switch (kind) {
      case 'pending':
        return { bg: 'rgba(185, 28, 28, 0.12)', fg: '#B91C1C', Icon: ShieldCheck };
      case 'session':
        return { bg: '#DCFCE7', fg: '#15803D', Icon: CalendarCheck };
      case 'absence':
        return { bg: '#FEF3C7', fg: '#B45309', Icon: UserMinus };
      case 'feast':
        return { bg: '#DBEAFE', fg: '#1D4ED8', Icon: CalendarHeart };
      case 'holiday':
        return { bg: '#F3E8FF', fg: '#6B21A8', Icon: CalendarSlash };
      case 'profile':
        return { bg: '#FFEDD5', fg: '#C2410C', Icon: WarningCircle };
      default:
        return { bg: 'var(--p-brand-soft)', fg: 'var(--p-brand-text)', Icon: CloudArrowUp };
    }
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Thông báo"
      subtitle={items.length > 0 ? `${items.length} nhắc việc cần chú ý` : 'Mọi thông tin đều đã cập nhật'}
      footer={
        <button
          type="button"
          onClick={onClose}
          className="btn-ghost w-full py-2.5 text-sm font-semibold cursor-pointer"
        >
          Đóng
        </button>
      }
    >
      {items.length === 0 ? (
        <div className="py-10 text-center space-y-2">
          <span
            className="w-12 h-12 rounded-full inline-flex items-center justify-center mx-auto"
            style={{ background: 'var(--p-subtle)', color: 'var(--p-muted)' }}
          >
            <Bell size={22} />
          </span>
          <div className="text-sm font-semibold">Không có thông báo mới</div>
          <p className="text-xs p-muted">
            Các nhắc nhở về điểm danh, vắng nhiều, bổn mạng và duyệt tài khoản sẽ xuất hiện tại đây.
          </p>
        </div>
      ) : (
        <div className="p-divider">
          {items.map((item) => {
            const { bg, fg, Icon } = iconForKind(item.kind);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onClose();
                  item.onClick();
                }}
                className="list-row w-full py-3 flex items-center justify-between gap-3 text-left cursor-pointer"
              >
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <span
                    className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 mt-0.5"
                    style={{ background: bg, color: fg }}
                  >
                    <Icon size={18} weight="bold" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold leading-snug clamp-2">{item.title}</div>
                    <div className="text-xs p-muted mt-0.5 clamp-1">{item.subtitle}</div>
                  </div>
                </div>
                <CaretRight size={15} className="p-muted shrink-0" />
              </button>
            );
          })}
        </div>
      )}
    </BottomSheet>
  );
};
