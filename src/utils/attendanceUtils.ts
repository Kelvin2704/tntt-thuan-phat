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

function parseTimeToMinutes(hhmm: string, fallbackMinutes = 8 * 60): number {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return fallbackMinutes;
  return Math.max(0, Math.min(23 * 60 + 59, h * 60 + m));
}

function formatMinutesToTime(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.floor(totalMinutes)));
  const hh = String(Math.floor(clamped / 60)).padStart(2, '0');
  const mm = String(clamped % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

/**
 * Generates realistic demo attendance records for recent past/started non-holiday sessions
 * so users immediately experience synchronized attendance between Class, Session, and Student Profile.
 */
export function createDemoAttendanceRecords(
  schedules: ClassScheduleSession[],
  people: Person[],
  holidays: HolidayEvent[],
  holidayTypes: HolidayType[],
): AttendanceRecord[] {
  const now = new Date();
  const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  const activeSessions = schedules
    .filter((s) => {
      const m = findMatchingHolidayForSession(s, holidays, holidayTypes);
      if (m?.skipsAttendance) return false;
      if (s.date > todayIso) return false;
      if (s.date === todayIso) {
        const startMin = parseTimeToMinutes(s.startTime);
        if (nowMinutes < startMin) return false;
      }
      return true;
    })
    .slice(0, 3);

  const students = people.filter((p) => !PERSON_TYPES[p.personType].isStaff);
  const out: AttendanceRecord[] = [];

  activeSessions.forEach((session, sIdx) => {
    const startMinutes = parseTimeToMinutes(session.startTime);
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
      // Realistic arrival window: 12 minutes before startTime to 10 minutes after startTime
      const offset = ((idx * 3 + sIdx * 5) % 23) - 12;
      let checkedMinutes = startMinutes + offset;
      if (session.date === todayIso) {
        checkedMinutes = Math.min(checkedMinutes, nowMinutes);
      }
      out.push({
        id: `${session.id}__${p.id}`,
        sessionId: session.id,
        personId: p.id,
        classId: p.classId,
        status,
        method,
        checkedAt: status === 'PRESENT' ? formatMinutesToTime(checkedMinutes) : '',
        note,
      });
    });
  });

  return out;
}
