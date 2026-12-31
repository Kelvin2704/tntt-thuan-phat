export type StudentDivisionCode =
  | 'CHIEN_CON'
  | 'AU_NHI'
  | 'THIEU_NHI'
  | 'NGHIA_SI'
  | 'HIEP_SI';

export type DivisionCode = 'ALL' | StudentDivisionCode | 'HUYNH_TRUONG' | 'CLERGY';

export type PersonType =
  | 'PRIEST'
  | 'RELIGIOUS_SISTER'
  | 'SEMINARIAN'
  | 'EXECUTIVE_LEADER'
  | 'CATECHIST'
  | 'STUDENT';

export type StaffTabKey = 'ALL' | 'PRIEST' | 'RELIGIOUS_SISTER' | 'SEMINARIAN' | 'CATECHIST_ALL';

export type AppTab = 'home' | 'classes' | 'schedule' | 'account';

export type FontScale = 'sm' | 'md' | 'lg';

export type ProfileTabKey = 'overview' | 'attendance' | 'sacraments';
export type ClassDetailTabKey = 'students' | 'attendance' | 'scores' | 'info';

export type SubView =
  | null
  | { type: 'students'; scrollY?: number }
  | { type: 'classDetail'; classId: string; initialTab?: ClassDetailTabKey; selectedDate?: string; scrollY?: number }
  | { type: 'profile'; personId: string; initialTab?: ProfileTabKey; scrollY?: number }
  | { type: 'attendanceSession'; sessionId: string; classId?: string | null; scrollY?: number }
  | { type: 'staff'; scrollY?: number }
  | { type: 'holidays'; scrollY?: number }
  | { type: 'saints'; scrollY?: number }
  | { type: 'settings'; scrollY?: number }
  | { type: 'guide'; scrollY?: number }
  | { type: 'accountProfile'; scrollY?: number }
  | { type: 'accountClasses'; scrollY?: number }
  | { type: 'accessControl'; scrollY?: number };

export type ParishRole =
  | 'SUPER_ADMIN'
  | 'ADMIN'
  | 'SUPERVISOR'
  | 'DIVISION_LEAD'
  | 'CATECHIST';

export type EditableParishRole = Exclude<ParishRole, 'SUPER_ADMIN'>;

export type AccessScopeType = 'ALL' | 'DIVISIONS' | 'CLASSES';

export type MemberStatus = 'ACTIVE' | 'PENDING' | 'SUSPENDED';

export type PermissionKey =
  | 'viewClasses'
  | 'createEditClass'
  | 'deleteClass'
  | 'bulkImport'
  | 'viewStudents'
  | 'createEditStudent'
  | 'deleteStudent'
  | 'viewUnmaskedPhone'
  | 'yearEndPromotion'
  | 'takeAttendance'
  | 'manageSchedules'
  | 'manageHolidays'
  | 'viewScores'
  | 'manageScores'
  | 'exportDataAndQr'
  | 'viewStaff'
  | 'manageStaff'
  | 'manageMembers'
  | 'managePermissionMatrix'
  | 'manageSystemData';

export type RolePermissionMatrix = Record<EditableParishRole, Record<PermissionKey, boolean>>;

export interface ParishTenant {
  id: string;
  name: string;
  diocese: string;
  code: string;
  logoUrl?: string;
  roleMatrix: RolePermissionMatrix;
  createdByUid?: string;
}

export interface ParishMember {
  id: string; // `${parishId}__${uid}`
  parishId: string;
  uid: string;
  email: string;
  phone: string;
  displayName: string;
  saintName: string;
  photoURL: string;
  role: ParishRole;
  status: MemberStatus;
  scopeType: AccessScopeType;
  divisionIds: StudentDivisionCode[];
  classIds: string[];
  linkedStaffId: string;
  requestNote?: string;
  updatedAt?: string;
}

export interface ParishInvite {
  id: string; // `${parishId}__${normalizedTarget}`
  parishId: string;
  email: string;
  phone: string;
  displayName: string;
  role: EditableParishRole;
  scopeType: AccessScopeType;
  divisionIds: StudentDivisionCode[];
  classIds: string[];
  linkedStaffId: string;
  createdByUid?: string;
  note?: string;
  emailSentAt?: string;
  emailSentCount?: number;
}

export interface RolePreviewConfig {
  enabled: boolean;
  role: EditableParishRole;
  scopeType: AccessScopeType;
  divisionIds: StudentDivisionCode[];
  classIds: string[];
}

export type StudentSort = 'NAME_ASC' | 'COMPLETENESS_ASC';

export type YearEndOutcome = 'PROMOTED' | 'RETAINED';

export type SessionType = 'CATECHISM' | 'SUNDAY_MASS' | 'WEEKDAY_MASS' | 'EVENT';

export type ScheduleScope = 'ALL' | 'CLASSES';

export type HolidayColor = 'rose' | 'amber' | 'blue' | 'green' | 'purple' | 'slate';

export type AttendanceStatus = 'PRESENT' | 'EXCUSED' | 'ABSENT';

export type AttendanceMethod = 'QR' | 'MANUAL';

export interface AttendanceRecord {
  id: string; // `${sessionId}__${personId}`
  sessionId: string;
  personId: string;
  classId: string | null;
  status: AttendanceStatus;
  method: AttendanceMethod;
  checkedAt: string; // HH:MM
  note?: string;
}

export type ScoreTerm = 'HK1' | 'HK2';

export type ScoreRankingMode = 'NONE' | 'DEFAULT' | 'CUSTOM';

export type ScorePillClass = 'st-success' | 'st-info' | 'st-warning' | 'st-error' | 'st-purple';

export interface ScoreRankRule {
  id: string;
  label: string;
  minScore: number;
  pillClass: ScorePillClass;
}

export interface ScoreColumnDef {
  id: string;
  term: ScoreTerm;
  name: string;
  weight: number; // percentage weight (e.g. 20, 30, 50)
}

export interface ClassScoreSheet {
  id: string; // `${classId}__${academicYear}`
  classId: string;
  academicYear: string;
  hk1Weight: number; // percentage (default 40 -> HK2 = 60)
  rankingMode: ScoreRankingMode;
  customRanks: ScoreRankRule[];
  columns: ScoreColumnDef[];
  scores: Record<string, Record<string, number>>; // personId -> columnId -> score (0..10)
  updatedAt?: string;
}

export interface DivisionMeta {
  code: DivisionCode;
  abbr: string;
  shortName: string;
  colorLabel: string;
  desc: string;
}

export interface GradeMeta {
  id: string;
  division: StudentDivisionCode;
  name: string;
  birthYear: number;
  prevLabel: string;
}

export interface ParishClass {
  id: string;
  gradeId: string;
  division: StudentDivisionCode;
  name: string;
  short: string;
  room: string;
  targetCount?: number;
  academicYear?: string;
}

export interface SacramentRecord {
  date: string;
  parish: string;
}

export interface Sacraments {
  baptism: SacramentRecord;
  firstCommunion: SacramentRecord;
  confirmation: SacramentRecord;
}

export interface Guardians {
  father: string;
  mother: string;
  phones: string[];
}

export interface YearEndDecision {
  year: string;
  outcome: YearEndOutcome;
  nextClassId: string;
  nextClassName: string;
  reason: string;
  decidedAt: string;
}

export interface ClassHistoryEntry {
  year: string;
  className: string;
  outcome: YearEndOutcome;
  reason: string;
  nextClassName?: string;
}

export interface Person {
  id: string;
  userId: string;
  memberCode: string;
  personType: PersonType;
  division: DivisionCode;
  classId: string | null;
  previousClass?: string;
  saintName: string;
  feastDay?: string; // DD/MM
  lastMiddleName: string;
  firstName: string;
  gender: 'Nam' | 'Nữ';
  dob: string;
  birthPlace: string;
  address: string;
  phone?: string;
  email?: string;
  roleTitle?: string;
  assignedClasses?: string[];
  activeFrom?: string;
  activeTo?: string;
  isCurrentActive?: boolean;
  guardians?: Guardians | null;
  sacraments: Sacraments;
  status: string;
  notes: string;
  academicYear?: string;
  createdAt?: string;
  updatedAt?: string;
  importSource?: string;
  yearEndDecision?: YearEndDecision;
  classHistory?: ClassHistoryEntry[];
}

export interface SaintFeastConfig {
  id: string;
  saintName: string;
  feastDay: string; // DD/MM
  feastTitle?: string;
}

export interface ClassScheduleSession {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  sessionType: SessionType;
  scope: ScheduleScope;
  classIds: string[];
  note: string;
  recurrenceGroupId?: string;
}

export interface HolidayType {
  id: string;
  name: string;
  color: HolidayColor;
  skipAttendance: boolean;
  description: string;
}

export interface HolidayEvent {
  id: string;
  title: string;
  typeId: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  scope: ScheduleScope;
  classIds: string[];
  skipAttendance: boolean;
  note: string;
}

export interface UserAccountProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  saintName: string;
  roleTitle: string;
  phone: string;
  dob?: string;
  address?: string;
  activeFrom?: string;
  linkedStaffId: string;
  assignedClassIds: string[];
  activeParishId?: string;
}

export interface ProfileCheck {
  key: string;
  label: string;
  ok: boolean;
  invalidPhone?: string | null;
}

export interface ProfileAnalysis {
  pct: number;
  missing: ProfileCheck[];
  hasMissingPhone: boolean;
  invalidPhone: string | null;
}

export interface RawImportedStudent {
  explicitUserId?: string;
  saintName: string;
  lastMiddleName: string;
  firstName: string;
  gender: 'Nam' | 'Nữ';
  dob: string;
  birthPlace: string;
  sacraments: Sacraments;
  guardians: Guardians;
  address: string;
  previousClass: string;
}

export interface StaffImportPreview {
  raw: string;
  personType: PersonType;
  saintName: string;
  lastMiddleName: string;
  firstName: string;
  matchedUserId: string | null;
  assignedUserId: string;
  isNew: boolean;
}

export interface StudentImportPreview extends RawImportedStudent {
  matchedUserId: string | null;
  assignedUserId: string;
  isNew: boolean;
}

export interface ParsedImportRaw {
  sourceFile: string;
  className: string;
  division: StudentDivisionCode;
  gradeId: string;
  short: string;
  room: string;
  staffRaw: string[];
  students: RawImportedStudent[];
}

export interface EnrichedImportData extends ParsedImportRaw {
  targetClassId: string;
  staffPreview: StaffImportPreview[];
  studentPreview: StudentImportPreview[];
}

export type InfoKey = 'about' | 'completeness' | 'tenure' | 'privacyPhone' | 'attendancePreview';
