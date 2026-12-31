import type {
  AttendanceRecord,
  ClassScheduleSession,
  ClassScoreSheet,
  HolidayEvent,
  HolidayType,
  ParishClass,
  ParishInvite,
  ParishMember,
  ParishTenant,
  Person,
  SaintFeastConfig,
  UserAccountProfile,
} from '../types/parish';
import { migrateLegacyClassNames } from '../data/constants';
import { createDefaultParishTenant, DEFAULT_PARISH_ID } from './permissions';

const STORAGE_PEOPLE_KEY = 'tntt_tp_people_v1';
const STORAGE_CLASSES_KEY = 'tntt_tp_classes_v1';
const STORAGE_SCHEDULES_KEY = 'tntt_tp_schedules_v1';
const STORAGE_HOLIDAY_TYPES_KEY = 'tntt_tp_holiday_types_v1';
const STORAGE_HOLIDAYS_KEY = 'tntt_tp_holidays_v1';
const STORAGE_ATTENDANCE_KEY = 'tntt_tp_attendance_v1';
const STORAGE_SCORES_KEY = 'tntt_tp_scores_v1';
const STORAGE_SAINT_FEASTS_KEY = 'tntt_tp_saint_feasts_v1';
const STORAGE_ACCOUNT_KEY = 'tntt_tp_account_local_v1';
const STORAGE_THEME_KEY = 'tntt_tp_theme_v1';
const STORAGE_PARISHES_KEY = 'tntt_tp_parishes_v1';
const STORAGE_ACTIVE_PARISH_KEY = 'tntt_tp_active_parish_v1';
const STORAGE_MEMBERS_KEY = 'tntt_tp_members_v1';
const STORAGE_INVITES_KEY = 'tntt_tp_invites_v1';

function readJsonArray<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed as T[];
    }
  } catch {
    // ignore corrupted storage
  }
  return [];
}

function writeJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota error
  }
}

export function loadStoredClasses(): ParishClass[] {
  return migrateLegacyClassNames(readJsonArray<ParishClass>(STORAGE_CLASSES_KEY));
}
export function saveStoredClasses(classes: ParishClass[]): void {
  writeJson(STORAGE_CLASSES_KEY, classes);
}

export function loadStoredPeople(): Person[] {
  return readJsonArray<Person>(STORAGE_PEOPLE_KEY);
}
export function saveStoredPeople(people: Person[]): void {
  writeJson(STORAGE_PEOPLE_KEY, people);
}

export function loadStoredSchedules(): ClassScheduleSession[] {
  return readJsonArray<ClassScheduleSession>(STORAGE_SCHEDULES_KEY);
}
export function saveStoredSchedules(schedules: ClassScheduleSession[]): void {
  writeJson(STORAGE_SCHEDULES_KEY, schedules);
}

export function loadStoredHolidayTypes(): HolidayType[] {
  return readJsonArray<HolidayType>(STORAGE_HOLIDAY_TYPES_KEY);
}
export function saveStoredHolidayTypes(types: HolidayType[]): void {
  writeJson(STORAGE_HOLIDAY_TYPES_KEY, types);
}

export function loadStoredHolidays(): HolidayEvent[] {
  return readJsonArray<HolidayEvent>(STORAGE_HOLIDAYS_KEY);
}
export function saveStoredHolidays(holidays: HolidayEvent[]): void {
  writeJson(STORAGE_HOLIDAYS_KEY, holidays);
}

export function loadStoredAttendance(): AttendanceRecord[] {
  return readJsonArray<AttendanceRecord>(STORAGE_ATTENDANCE_KEY);
}
export function saveStoredAttendance(records: AttendanceRecord[]): void {
  writeJson(STORAGE_ATTENDANCE_KEY, records);
}

export function loadStoredSaintFeasts(): SaintFeastConfig[] {
  return readJsonArray<SaintFeastConfig>(STORAGE_SAINT_FEASTS_KEY);
}
export function saveStoredSaintFeasts(items: SaintFeastConfig[]): void {
  writeJson(STORAGE_SAINT_FEASTS_KEY, items);
}

export function loadStoredLocalAccount(): Partial<UserAccountProfile> {
  try {
    const raw = localStorage.getItem(STORAGE_ACCOUNT_KEY);
    if (raw) return JSON.parse(raw) as Partial<UserAccountProfile>;
  } catch {
    // ignore
  }
  return {};
}
export function saveStoredLocalAccount(acc: Partial<UserAccountProfile>): void {
  writeJson(STORAGE_ACCOUNT_KEY, acc);
}

export function loadStoredParishes(): ParishTenant[] {
  const list = readJsonArray<ParishTenant>(STORAGE_PARISHES_KEY);
  return list.length > 0 ? list : [createDefaultParishTenant()];
}
export function saveStoredParishes(parishes: ParishTenant[]): void {
  writeJson(STORAGE_PARISHES_KEY, parishes);
}

export function loadStoredActiveParishId(): string {
  try {
    return localStorage.getItem(STORAGE_ACTIVE_PARISH_KEY) || DEFAULT_PARISH_ID;
  } catch {
    return DEFAULT_PARISH_ID;
  }
}
export function saveStoredActiveParishId(parishId: string): void {
  try {
    localStorage.setItem(STORAGE_ACTIVE_PARISH_KEY, parishId);
  } catch {
    // ignore
  }
}

export function loadStoredMembers(): ParishMember[] {
  return readJsonArray<ParishMember>(STORAGE_MEMBERS_KEY);
}
export function saveStoredMembers(members: ParishMember[]): void {
  writeJson(STORAGE_MEMBERS_KEY, members);
}

export function loadStoredInvites(): ParishInvite[] {
  return readJsonArray<ParishInvite>(STORAGE_INVITES_KEY);
}
export function saveStoredInvites(invites: ParishInvite[]): void {
  writeJson(STORAGE_INVITES_KEY, invites);
}

export function loadStoredScores(): ClassScoreSheet[] {
  return readJsonArray<ClassScoreSheet>(STORAGE_SCORES_KEY);
}
export function saveStoredScores(scores: ClassScoreSheet[]): void {
  writeJson(STORAGE_SCORES_KEY, scores);
}

export function loadStoredDarkTheme(): boolean {
  try {
    const saved = localStorage.getItem(STORAGE_THEME_KEY);
    if (saved === 'dark') return true;
    if (saved === 'light') return false;
  } catch {
    // ignore
  }
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches;
}

export function saveStoredDarkTheme(dark: boolean): void {
  try {
    localStorage.setItem(STORAGE_THEME_KEY, dark ? 'dark' : 'light');
  } catch {
    // ignore
  }
}

const STORAGE_FONT_SCALE_KEY = 'tntt_tp_font_scale_v1';

export function loadStoredFontScale(): 'sm' | 'md' | 'lg' {
  try {
    const saved = localStorage.getItem(STORAGE_FONT_SCALE_KEY);
    if (saved === 'sm' || saved === 'md' || saved === 'lg') return saved;
  } catch {
    // ignore
  }
  return 'md';
}

export function saveStoredFontScale(scale: 'sm' | 'md' | 'lg'): void {
  try {
    localStorage.setItem(STORAGE_FONT_SCALE_KEY, scale);
  } catch {
    // ignore
  }
}
