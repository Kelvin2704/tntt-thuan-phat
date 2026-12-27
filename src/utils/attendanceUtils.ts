import { PERSON_TYPES } from '../data/constants';
import {
  SESSION_TYPE_META,
  findMatchingHolidayForSession,
  formatViDate,
} from '../data/scheduleDefaults';
import type {
  AttendanceRecord,
  AttendanceStatus,
  ClassScheduleSession,
  HolidayEvent,
  HolidayType,
  ParishClass,
  Person,
} from '../types/parish';
import { getFullName } from './formatters';
import { triggerBlobDownload } from './qrCardExporter';

export const ATTENDANCE_STATUS_META: Record<
  AttendanceStatus,
  { label: string; shortLabel: string; badgeClass: string }
> = {
  PRESENT: { label: 'Có mặt', shortLabel: 'Có mặt', badgeClass: 'st-success' },
  EXCUSED: { label: 'Nghỉ có phép', shortLabel: 'Có phép', badgeClass: 'st-info' },
  ABSENT: { label: 'Vắng không phép', shortLabel: 'Vắng', badgeClass: 'st-warning' },
};

export function doesSessionApplyToClass(
  session: ClassScheduleSession,
  classId: string,
): boolean {
  return session.scope === 'ALL' || session.classIds.length === 0 || session.classIds.includes(classId);
}

export function getSessionEligibleStudents(
  session: ClassScheduleSession,
  people: Person[],
  filterClassId?: string | null,
): Person[] {
  return people
    .filter((p) => {
      if (PERSON_TYPES[p.personType].isStaff) return false;
      if (filterClassId) return p.classId === filterClassId;
      if (session.scope === 'ALL' || session.classIds.length === 0) return true;
      return Boolean(p.classId && session.classIds.includes(p.classId));
    })
    .sort(
      (a, b) =>
        (a.classId || '').localeCompare(b.classId || '') ||
        a.firstName.localeCompare(b.firstName, 'vi') ||
        a.lastMiddleName.localeCompare(b.lastMiddleName, 'vi'),
    );
}

export function downloadAttendanceSessionCsv(
  session: ClassScheduleSession,
  students: Person[],
  records: AttendanceRecord[],
  classes: ParishClass[],
  scopeClassName?: string,
): void {
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const recMap = new Map(
    records.filter((r) => r.sessionId === session.id).map((r) => [r.personId, r]),
  );
  const typeLabel = SESSION_TYPE_META[session.sessionType].label;

  const headers = [
    'STT',
    'User ID',
    'Tên Thánh',
    'Họ & Tên',
    'Lớp',
    'Ngày',
    'Hạng mục',
    'Buổi',
    'Trạng thái',
    'Phương thức',
    'Giờ điểm danh',
    'Ghi chú',
  ];

  const lines = [headers.map(esc).join(',')];
  students.forEach((p, idx) => {
    const rec = recMap.get(p.id);
    const clsName = classes.find((c) => c.id === p.classId)?.name || 'Chưa xếp lớp';
    const statusLabel = rec ? ATTENDANCE_STATUS_META[rec.status].label : 'Chưa điểm danh';
    const methodLabel = rec ? (rec.method === 'QR' ? 'Quét mã QR' : 'Thủ công') : '';
    lines.push(
      [
        idx + 1,
        p.userId,
        p.saintName,
        getFullName(p),
        clsName,
        formatViDate(session.date),
        typeLabel,
        session.title,
        statusLabel,
        methodLabel,
        rec?.checkedAt || '',
        rec?.note || '',
      ]
        .map(esc)
        .join(','),
    );
  });

  const safeTitle = (scopeClassName || session.title)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^a-zA-Z0-9]+/g, '_');

  const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  triggerBlobDownload(blob, `Diem_danh_${safeTitle}_${session.date}.csv`);
}

/**
 * Generates realistic demo attendance records for the first 2 non-holiday sessions
 * so users immediately experience synchronized attendance between Class, Session, and Student Profile.
 */
export function createDemoAttendanceRecords(
  schedules: ClassScheduleSession[],
  people: Person[],
  holidays: HolidayEvent[],
  holidayTypes: HolidayType[],
): AttendanceRecord[] {
  const activeSessions = schedules
    .filter((s) => {
      const m = findMatchingHolidayForSession(s, holidays, holidayTypes);
      return !m?.skipsAttendance;
    })
    .slice(0, 3);

  const students = people.filter((p) => !PERSON_TYPES[p.personType].isStaff);
  const out: AttendanceRecord[] = [];

  activeSessions.forEach((session, sIdx) => {
    const baseHour = session.startTime.slice(0, 2) || '08';
    students.forEach((p, idx) => {
      const seed = (idx * 7 + sIdx * 13) % 20;
      let status: AttendanceStatus = 'PRESENT';
      let method: 'QR' | 'MANUAL' = 'QR';
      let note = '';
      if (seed === 17) {
        status = 'EXCUSED';
        method = 'MANUAL';
        note = 'Phụ huynh xin phép';
      } else if (seed === 19) {
        status = 'ABSENT';
        method = 'MANUAL';
      }
      const min = String((idx * 3 + sIdx * 5) % 25).padStart(2, '0');
      out.push({
        id: `${session.id}__${p.id}`,
        sessionId: session.id,
        personId: p.id,
        classId: p.classId,
        status,
        method,
        checkedAt: status === 'PRESENT' ? `${baseHour}:${min}` : '',
        note,
      });
    });
  });

  return out;
}
