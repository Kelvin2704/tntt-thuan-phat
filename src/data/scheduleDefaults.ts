import type {
  ClassScheduleSession,
  HolidayColor,
  HolidayEvent,
  HolidayType,
  SessionType,
} from '../types/parish';

export const SESSION_TYPE_META: Record<
  SessionType,
  { label: string; shortLabel: string; badgeClass: string }
> = {
  CATECHISM: { label: 'Giáo lý Chúa Nhật', shortLabel: 'Giáo lý', badgeClass: 'st-info' },
  SUNDAY_MASS: { label: 'Thánh lễ Chúa Nhật', shortLabel: 'Lễ CN', badgeClass: 'st-success' },
  WEEKDAY_MASS: { label: 'Thánh lễ trong tuần', shortLabel: 'Lễ tuần', badgeClass: 'st-warning' },
  EVENT: { label: 'Sinh hoạt / Chuyên đề', shortLabel: 'Sinh hoạt', badgeClass: 'st-info' },
};

export const HOLIDAY_COLOR_META: Record<
  HolidayColor,
  { label: string; bg: string; fg: string; dot: string }
> = {
  rose: { label: 'Hồng đỏ', bg: '#FCE7F3', fg: '#9D174D', dot: '#DB2777' },
  amber: { label: 'Vàng cam', bg: '#FEF3C7', fg: '#92400E', dot: '#D97706' },
  blue: { label: 'Xanh dương', bg: '#DBEAFE', fg: '#1E40AF', dot: '#2563EB' },
  green: { label: 'Xanh lá', bg: '#DCFCE7', fg: '#166534', dot: '#16A34A' },
  purple: { label: 'Tím phụng vụ', bg: '#F3E8FF', fg: '#6B21A8', dot: '#9333EA' },
  slate: { label: 'Xám trung tính', bg: '#F1F5F9', fg: '#334155', dot: '#64748B' },
};

export const DEFAULT_HOLIDAY_TYPES: HolidayType[] = [
  {
    id: 'ht-feast',
    name: 'Lễ Trọng / Lễ Buộc',
    color: 'purple',
    skipAttendance: true,
    description: 'Các ngày Lễ Trọng, Giáng Sinh, Phục Sinh nghỉ học giáo lý.',
  },
  {
    id: 'ht-tet',
    name: 'Nghỉ Tết Nguyên Đán',
    color: 'rose',
    skipAttendance: true,
    description: 'Kỳ nghỉ Tết cổ truyền hằng năm — miễn điểm danh toàn Xứ Đoàn.',
  },
  {
    id: 'ht-break',
    name: 'Nghỉ Hè / Giữa kỳ',
    color: 'blue',
    skipAttendance: true,
    description: 'Nghỉ giữa học kỳ, thi học kỳ trường phổ thông hoặc nghỉ hè.',
  },
  {
    id: 'ht-retreat',
    name: 'Tĩnh tâm / Đại hội',
    color: 'green',
    skipAttendance: true,
    description: 'Ngày tĩnh tâm, trại hè hoặc sinh hoạt chung thay thế buổi giáo lý.',
  },
  {
    id: 'ht-weather',
    name: 'Nghỉ đột xuất',
    color: 'amber',
    skipAttendance: true,
    description: 'Mưa bão, sự cố đột xuất theo thông báo của Cha Xứ.',
  },
];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function toIsoDate(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function formatViDate(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  const weekdays = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  const wd = Number.isNaN(d.getTime()) ? '' : `${weekdays[d.getDay()]}, `;
  return `${wd}${parts[2]}/${parts[1]}/${parts[0]}`;
}

/**
 * Generates realistic demo schedule sessions & sample holidays anchored around current date
 * so demo users immediately see both active attendance days and auto-waived holiday sessions.
 */
export function createDemoSchedulesAndHolidays(): {
  holidayTypes: HolidayType[];
  holidays: HolidayEvent[];
  schedules: ClassScheduleSession[];
} {
  const now = new Date();
  const base = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const day = base.getDay();
  // Find most recent past Sunday (7 days ago if today is Sunday) for realistic past demo attendance
  const prevSun = new Date(base);
  prevSun.setDate(base.getDate() - (day === 0 ? 7 : day));

  // Find upcoming Sunday (or today if Sunday)
  const diffToSun = day === 0 ? 0 : 7 - day;
  const sun1 = new Date(base);
  sun1.setDate(base.getDate() + diffToSun);

  const thu1 = new Date(sun1);
  thu1.setDate(sun1.getDate() + 4);

  const sun2 = new Date(sun1);
  sun2.setDate(sun1.getDate() + 7);

  const sun3 = new Date(sun1);
  sun3.setDate(sun1.getDate() + 14);

  const sun4 = new Date(sun1);
  sun4.setDate(sun1.getDate() + 21);

  const holidayTypes = DEFAULT_HOLIDAY_TYPES.map((t) => ({ ...t }));

  const holidays: HolidayEvent[] = [
    {
      id: 'hol-demo-1',
      title: 'Nghỉ lễ Bổn Mạng / Mục vụ Giáo xứ',
      typeId: 'ht-feast',
      startDate: toIsoDate(sun3),
      endDate: toIsoDate(sun3),
      scope: 'ALL',
      classIds: [],
      skipAttendance: true,
      note: 'Toàn Xứ Đoàn tham dự sinh hoạt chung — không cần điểm danh lớp giáo lý.',
    },
    {
      id: 'hol-demo-2',
      title: 'Nghỉ ôn thi học kỳ',
      typeId: 'ht-break',
      startDate: toIsoDate(sun4),
      endDate: toIsoDate(sun4),
      scope: 'CLASSES',
      classIds: ['bd-2a', 'ns-2b', 'hs-1a', 'hs-2a'],
      skipAttendance: true,
      note: 'Áp dụng cho các lớp lớn Nghĩa Sĩ & Hiệp Sĩ ôn thi.',
    },
  ];

  const schedules: ClassScheduleSession[] = [
    {
      id: 'sch-demo-1',
      title: 'Thánh lễ Thiếu nhi Chúa Nhật',
      date: toIsoDate(prevSun),
      startTime: '07:30',
      endTime: '08:30',
      sessionType: 'SUNDAY_MASS',
      scope: 'ALL',
      classIds: [],
      note: 'Tập trung sân nhà thờ lúc 07:15 để điểm danh QR.',
    },
    {
      id: 'sch-demo-2',
      title: 'Giáo lý Chúa Nhật (Tất cả các lớp)',
      date: toIsoDate(prevSun),
      startTime: '08:45',
      endTime: '10:00',
      sessionType: 'CATECHISM',
      scope: 'ALL',
      classIds: [],
      note: 'Học bài giáo lý tuần theo phân phối chương trình.',
    },
    {
      id: 'sch-demo-3',
      title: 'Thánh lễ Thứ Năm (Khối Thêm Sức & Nghĩa Sĩ)',
      date: toIsoDate(thu1),
      startTime: '17:30',
      endTime: '18:30',
      sessionType: 'WEEKDAY_MASS',
      scope: 'CLASSES',
      classIds: ['ts-1a', 'ts-1b', 'ts-2a', 'bd-2a', 'ns-2b'],
      note: 'Tham dự Thánh lễ chiều Thứ Năm trong tuần.',
    },
    {
      id: 'sch-demo-4',
      title: 'Giáo lý Chúa Nhật tuần này',
      date: toIsoDate(sun1),
      startTime: '08:45',
      endTime: '10:00',
      sessionType: 'CATECHISM',
      scope: 'ALL',
      classIds: [],
      note: 'Học bài giáo lý tuần — sẵn sàng điểm danh QR.',
    },
    {
      id: 'sch-demo-5',
      title: 'Giáo lý Chúa Nhật (Trùng ngày lễ nghỉ)',
      date: toIsoDate(sun3),
      startTime: '08:45',
      endTime: '10:00',
      sessionType: 'CATECHISM',
      scope: 'ALL',
      classIds: [],
      note: 'Tự động đánh dấu miễn điểm danh vì trùng ngày nghỉ đã cấu hình.',
    },
  ];

  return { holidayTypes, holidays, schedules };
}

/**
 * Checks whether a given schedule session falls on an active holiday that waives attendance.
 */
export function findMatchingHolidayForSession(
  session: ClassScheduleSession,
  holidays: HolidayEvent[],
  holidayTypes: HolidayType[],
): { holiday: HolidayEvent; holidayType: HolidayType | undefined; skipsAttendance: boolean } | null {
  for (const h of holidays) {
    if (session.date < h.startDate || session.date > h.endDate) continue;
    const scopeMatches =
      h.scope === 'ALL' ||
      session.scope === 'ALL' ||
      session.classIds.some((cid) => h.classIds.includes(cid));
    if (!scopeMatches) continue;
    const hType = holidayTypes.find((t) => t.id === h.typeId);
    const skipsAttendance = h.skipAttendance;
    return { holiday: h, holidayType: hType, skipsAttendance };
  }
  return null;
}

/**
 * Returns all holidays covering a given ISO date (optionally filtered to a specific class).
 */
export function findHolidaysForDate(
  isoDate: string,
  holidays: HolidayEvent[],
  holidayTypes: HolidayType[],
  classId?: string | null,
): Array<{ holiday: HolidayEvent; holidayType: HolidayType | undefined; skipsAttendance: boolean }> {
  return holidays
    .filter((h) => {
      if (isoDate < h.startDate || isoDate > h.endDate) return false;
      if (classId && h.scope === 'CLASSES' && !h.classIds.includes(classId)) return false;
      return true;
    })
    .map((h) => ({
      holiday: h,
      holidayType: holidayTypes.find((t) => t.id === h.typeId),
      skipsAttendance: h.skipAttendance,
    }));
}
