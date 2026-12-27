import React, { useMemo } from 'react';
import {
  Bell,
  CalendarCheck,
  CalendarSlash,
  CaretRight,
  CloudArrowUp,
  WarningCircle,
} from '@phosphor-icons/react';
import { BottomSheet } from '../BottomSheet';
import { PERSON_TYPES } from '../../data/constants';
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
  Person,
  UserAccountProfile,
} from '../../types/parish';
import { analyzeProfile } from '../../utils/formatters';

interface NotificationsSheetProps {
  open: boolean;
  onClose: () => void;
  people: Person[];
  schedules: ClassScheduleSession[];
  holidays: HolidayEvent[];
  holidayTypes: HolidayType[];
  attendance: AttendanceRecord[];
  userAccount: UserAccountProfile | null;
  onOpenSession: (sessionId: string) => void;
  onOpenHolidays: () => void;
  onOpenStudents: () => void;
  onOpenAccount: () => void;
}

export interface ParishNotificationItem {
  id: string;
  kind: 'session' | 'holiday' | 'profile' | 'cloud';
  title: string;
  subtitle: string;
  onClick: () => void;
}

export function useParishNotifications({
  people,
  schedules,
  holidays,
  holidayTypes,
  attendance,
  userAccount,
  onOpenSession,
  onOpenHolidays,
  onOpenStudents,
  onOpenAccount,
}: Omit<NotificationsSheetProps, 'open' | 'onClose'>): ParishNotificationItem[] {
  return useMemo(() => {
    const items: ParishNotificationItem[] = [];
    const todayIso = toIsoDate(new Date());
    const in7 = new Date();
    in7.setDate(in7.getDate() + 7);
    const next7Iso = toIsoDate(in7);

    // 1. Active sessions today (not waived by holiday)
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

    // 2. Upcoming holidays within next 7 days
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

    // 3. Incomplete student profiles
    const students = people.filter((p) => !PERSON_TYPES[p.personType].isStaff);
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

    // 4. Google Cloud backup reminder if not signed in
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
    people,
    schedules,
    holidays,
    holidayTypes,
    attendance,
    userAccount,
    onOpenSession,
    onOpenHolidays,
    onOpenStudents,
    onOpenAccount,
  ]);
}

export const NotificationsSheet: React.FC<{
  open: boolean;
  onClose: () => void;
  items: ParishNotificationItem[];
}> = ({ open, onClose, items }) => {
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
            Các nhắc nhở về buổi điểm danh hôm nay, ngày nghỉ và hồ sơ sẽ xuất hiện tại đây.
          </p>
        </div>
      ) : (
        <div className="p-divider">
          {items.map((item) => (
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
                  style={
                    item.kind === 'session'
                      ? { background: '#DCFCE7', color: '#15803D' }
                      : item.kind === 'holiday'
                        ? { background: '#F3E8FF', color: '#6B21A8' }
                        : item.kind === 'profile'
                          ? { background: '#FFEDD5', color: '#C2410C' }
                          : { background: 'var(--p-brand-soft)', color: 'var(--p-brand-text)' }
                  }
                >
                  {item.kind === 'session' ? (
                    <CalendarCheck size={18} weight="bold" />
                  ) : item.kind === 'holiday' ? (
                    <CalendarSlash size={18} weight="bold" />
                  ) : item.kind === 'profile' ? (
                    <WarningCircle size={18} weight="bold" />
                  ) : (
                    <CloudArrowUp size={18} weight="bold" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold leading-snug clamp-2">{item.title}</div>
                  <div className="text-xs p-muted mt-0.5 clamp-1">{item.subtitle}</div>
                </div>
              </div>
              <CaretRight size={15} className="p-muted shrink-0" />
            </button>
          ))}
        </div>
      )}
    </BottomSheet>
  );
};
