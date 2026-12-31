import { PERSON_TYPES, STUDENT_DIV_CODES } from '../data/constants';
import type {
  AccessScopeType,
  ClassScheduleSession,
  EditableParishRole,
  HolidayEvent,
  ParishClass,
  ParishMember,
  ParishRole,
  ParishTenant,
  PermissionKey,
  Person,
  RolePermissionMatrix,
  RolePreviewConfig,
  StudentDivisionCode,
} from '../types/parish';

export const DEFAULT_PARISH_ID = 'tntt-thuan-phat';

/**
 * Bootstrapped SuperAdmin email (owner of the Firebase project & first parish).
 * Mirrors the exact server-side check in firestore.rules.
 */
export const BOOTSTRAP_SUPER_ADMIN_EMAIL = 'locnguyenphuocloc67@gmail.com';

export const ROLE_META: Record<
  ParishRole,
  {
    label: string;
    shortLabel: string;
    desc: string;
    defaultScope: AccessScopeType;
    pillClass: string;
  }
> = {
  SUPER_ADMIN: {
    label: 'SuperAdmin · Toàn hệ thống',
    shortLabel: 'SuperAdmin',
    desc: 'Quản trị tối cao nhiều Giáo xứ, tùy chỉnh Ma trận quyền & duyệt mọi tài khoản.',
    defaultScope: 'ALL',
    pillClass: 'st-purple',
  },
  ADMIN: {
    label: 'Ban Điều Hành · Quản trị',
    shortLabel: 'Quản trị',
    desc: 'Quản lý toàn bộ lớp, thiếu nhi, lịch học, điểm danh & phân công trong Giáo xứ.',
    defaultScope: 'ALL',
    pillClass: 'st-error',
  },
  SUPERVISOR: {
    label: 'Giám sát (Cha · Sơ · Thầy)',
    shortLabel: 'Giám sát',
    desc: 'Theo dõi báo cáo, hồ sơ 360°, SĐT phụ huynh & chuyên cần — không xóa dữ liệu.',
    defaultScope: 'ALL',
    pillClass: 'st-info',
  },
  DIVISION_LEAD: {
    label: 'Ngành Trưởng',
    shortLabel: 'Ngành trưởng',
    desc: 'Quản lý lớp, thiếu nhi, điểm danh & phân công GLV trong phạm vi Ngành phụ trách.',
    defaultScope: 'DIVISIONS',
    pillClass: 'st-warning',
  },
  CATECHIST: {
    label: 'Huynh Trưởng / GLV',
    shortLabel: 'GLV lớp',
    desc: 'Chỉ xem & tác nghiệp (hồ sơ, điểm danh QR, xuất thẻ) tại các lớp được phân công.',
    defaultScope: 'CLASSES',
    pillClass: 'st-success',
  },
};

export const EDITABLE_ROLES: EditableParishRole[] = [
  'ADMIN',
  'SUPERVISOR',
  'DIVISION_LEAD',
  'CATECHIST',
];

export interface PermissionGroupDef {
  id: string;
  title: string;
  items: Array<{
    key: PermissionKey;
    label: string;
    hint: string;
    sensitive?: boolean;
  }>;
}

export const PERMISSION_GROUPS: PermissionGroupDef[] = [
  {
    id: 'classes',
    title: 'Lớp học & Cơ cấu',
    items: [
      { key: 'viewClasses', label: 'Xem danh sách lớp', hint: 'Truy cập danh sách lớp trong phạm vi được cấp' },
      { key: 'createEditClass', label: 'Tạo & sửa lớp học', hint: 'Tạo lớp mới, đổi phòng học, phân công GLV' },
      { key: 'deleteClass', label: 'Xóa lớp học', hint: 'Xóa lớp khỏi cơ cấu năm học', sensitive: true },
      { key: 'bulkImport', label: 'Nhập hàng loạt (PDF/CSV)', hint: 'Tải danh sách lớp từ file mẫu, PDF hoặc link' },
    ],
  },
  {
    id: 'students',
    title: 'Thiếu nhi & Hồ sơ 360°',
    items: [
      { key: 'viewStudents', label: 'Xem hồ sơ thiếu nhi', hint: 'Xem danh sách và chi tiết 360° trong phạm vi' },
      { key: 'createEditStudent', label: 'Thêm & sửa hồ sơ thiếu nhi', hint: 'Cập nhật ngày sinh, bí tích, phụ huynh, ghi chú' },
      { key: 'deleteStudent', label: 'Xóa hồ sơ thiếu nhi', hint: 'Xóa vĩnh viễn hồ sơ thiếu nhi', sensitive: true },
      { key: 'viewUnmaskedPhone', label: 'Mở xem SĐT phụ huynh', hint: 'Hiển thị đầy đủ số điện thoại phụ huynh trong phạm vi' },
      { key: 'yearEndPromotion', label: 'Xét lên lớp cuối năm', hint: 'Ghi nhận Lên lớp / Ở lại cho thiếu nhi' },
    ],
  },
  {
    id: 'attendance',
    title: 'Điểm danh, Lịch học & Xuất thẻ',
    items: [
      { key: 'takeAttendance', label: 'Quét QR & Điểm danh', hint: 'Ghi nhận Có mặt, Có phép, Vắng buổi học/lễ' },
      { key: 'manageSchedules', label: 'Tạo & sửa lịch học', hint: 'Lập buổi giáo lý, Thánh lễ, lịch lặp tuần' },
      { key: 'manageHolidays', label: 'Cấu hình ngày nghỉ', hint: 'Thiết lập loại ngày nghỉ & miễn điểm danh' },
      { key: 'viewScores', label: 'Xem bảng điểm', hint: 'Xem điểm HK1, HK2, Cả năm trong phạm vi lớp' },
      { key: 'manageScores', label: 'Nhập & cấu hình điểm số', hint: 'Nhập điểm thang 10, cấu hình cột điểm & xếp loại' },
      { key: 'exportDataAndQr', label: 'Tải thẻ QR & xuất CSV', hint: 'Tải thẻ định danh QR và bảng danh sách lớp' },
    ],
  },
  {
    id: 'staff',
    title: 'Ban Giáo Lý',
    items: [
      { key: 'viewStaff', label: 'Xem danh sách Ban Giáo Lý', hint: 'Xem danh bạ Cha, Sơ, Thầy & Huynh Trưởng' },
      { key: 'manageStaff', label: 'Thêm, sửa & xóa Ban Giáo Lý', hint: 'Quản lý hồ sơ và thời gian phục vụ', sensitive: true },
    ],
  },
  {
    id: 'admin',
    title: 'Quản trị & Bảo mật',
    items: [
      { key: 'manageMembers', label: 'Duyệt tài khoản & phân phạm vi', hint: 'Mời email/SĐT, duyệt thành viên, gán Ngành/Lớp', sensitive: true },
      { key: 'managePermissionMatrix', label: 'Chỉnh sửa Ma trận quyền', hint: 'Bật/tắt quyền chi tiết cho từng vai trò', sensitive: true },
      { key: 'manageSystemData', label: 'Nạp demo / Xóa sạch dữ liệu', hint: 'Thao tác quản trị kho dữ liệu toàn Giáo xứ', sensitive: true },
    ],
  },
];

export const DEFAULT_ROLE_MATRIX: RolePermissionMatrix = {
  ADMIN: {
    viewClasses: true,
    createEditClass: true,
    deleteClass: true,
    bulkImport: true,
    viewStudents: true,
    createEditStudent: true,
    deleteStudent: true,
    viewUnmaskedPhone: true,
    yearEndPromotion: false,
    takeAttendance: true,
    manageSchedules: true,
    manageHolidays: true,
    viewScores: true,
    manageScores: true,
    exportDataAndQr: true,
    viewStaff: true,
    manageStaff: true,
    manageMembers: true,
    managePermissionMatrix: false,
    manageSystemData: true,
  },
  SUPERVISOR: {
    viewClasses: true,
    createEditClass: false,
    deleteClass: false,
    bulkImport: false,
    viewStudents: true,
    createEditStudent: false,
    deleteStudent: false,
    viewUnmaskedPhone: true,
    yearEndPromotion: false,
    takeAttendance: false,
    manageSchedules: false,
    manageHolidays: false,
    viewScores: true,
    manageScores: false,
    exportDataAndQr: true,
    viewStaff: true,
    manageStaff: false,
    manageMembers: false,
    managePermissionMatrix: false,
    manageSystemData: false,
  },
  DIVISION_LEAD: {
    viewClasses: true,
    createEditClass: true,
    deleteClass: false,
    bulkImport: true,
    viewStudents: true,
    createEditStudent: true,
    deleteStudent: false,
    viewUnmaskedPhone: true,
    yearEndPromotion: false,
    takeAttendance: true,
    manageSchedules: true,
    manageHolidays: false,
    viewScores: true,
    manageScores: true,
    exportDataAndQr: true,
    viewStaff: true,
    manageStaff: false,
    manageMembers: true,
    managePermissionMatrix: false,
    manageSystemData: false,
  },
  CATECHIST: {
    viewClasses: true,
    createEditClass: false,
    deleteClass: false,
    bulkImport: false,
    viewStudents: true,
    createEditStudent: true,
    deleteStudent: false,
    viewUnmaskedPhone: true,
    yearEndPromotion: false,
    takeAttendance: true,
    manageSchedules: false,
    manageHolidays: false,
    viewScores: true,
    manageScores: true,
    exportDataAndQr: true,
    viewStaff: true,
    manageStaff: false,
    manageMembers: false,
    managePermissionMatrix: false,
    manageSystemData: false,
  },
};

export function createDefaultParishTenant(
  id = DEFAULT_PARISH_ID,
  name = 'Đoàn TNTT Thuận Phát',
  diocese = 'Tổng Giáo Phận TP.HCM',
  code = 'TP-01',
  logoUrl = '',
): ParishTenant {
  return {
    id,
    name,
    diocese,
    code,
    ...(logoUrl ? { logoUrl } : {}),
    roleMatrix: cloneRoleMatrix(DEFAULT_ROLE_MATRIX),
  };
}

export function cloneRoleMatrix(matrix: RolePermissionMatrix): RolePermissionMatrix {
  return {
    ADMIN: { ...DEFAULT_ROLE_MATRIX.ADMIN, ...(matrix?.ADMIN || {}) },
    SUPERVISOR: { ...DEFAULT_ROLE_MATRIX.SUPERVISOR, ...(matrix?.SUPERVISOR || {}) },
    DIVISION_LEAD: { ...DEFAULT_ROLE_MATRIX.DIVISION_LEAD, ...(matrix?.DIVISION_LEAD || {}) },
    CATECHIST: { ...DEFAULT_ROLE_MATRIX.CATECHIST, ...(matrix?.CATECHIST || {}) },
  };
}

export function isBootstrapSuperAdminEmail(email: string | null | undefined): boolean {
  return (email || '').trim().toLowerCase() === BOOTSTRAP_SUPER_ADMIN_EMAIL;
}

/** Normalize Vietnamese phone numbers to E.164 (+84...) for consistent invite/login matching */
export function normalizePhoneE164(raw: string | null | undefined): string {
  const cleaned = (raw || '').replace(/[^\d+]/g, '');
  if (!cleaned) return '';
  if (cleaned.startsWith('+84')) {
    const rest = cleaned.slice(3).replace(/^0+/, '');
    return rest.length >= 8 ? `+84${rest}` : '';
  }
  if (cleaned.startsWith('84') && cleaned.length >= 10) {
    const rest = cleaned.slice(2).replace(/^0+/, '');
    return `+84${rest}`;
  }
  if (cleaned.startsWith('0') && cleaned.length >= 9) {
    return `+84${cleaned.slice(1)}`;
  }
  if (cleaned.startsWith('+') && cleaned.length >= 10) return cleaned;
  return '';
}

export function formatPhoneLocal(raw: string | null | undefined): string {
  const e164 = normalizePhoneE164(raw);
  if (e164.startsWith('+84')) return `0${e164.slice(3)}`;
  return (raw || '').trim();
}

export interface EffectiveAccess {
  /** True when user is not signed in (local demo mode) or signed in as SuperAdmin/active member */
  isActive: boolean;
  isPending: boolean;
  isSuspended: boolean;
  isSuperAdmin: boolean;
  isPreviewing: boolean;
  actualRole: ParishRole;
  role: ParishRole;
  scopeType: AccessScopeType;
  divisionIds: StudentDivisionCode[];
  classIds: string[];
  permissions: Record<PermissionKey, boolean>;
  can: (perm: PermissionKey) => boolean;
  canAccessClass: (classId: string | null | undefined, allClasses: ParishClass[]) => boolean;
  canAccessDivision: (division: StudentDivisionCode) => boolean;
  getVisibleClasses: (allClasses: ParishClass[]) => ParishClass[];
  getVisibleDivisions: (allClasses: ParishClass[]) => StudentDivisionCode[];
  getVisiblePeople: (allPeople: Person[], allClasses: ParishClass[]) => Person[];
  getVisibleSchedules: (allSchedules: ClassScheduleSession[], allClasses: ParishClass[]) => ClassScheduleSession[];
  getVisibleHolidays: (allHolidays: HolidayEvent[], allClasses: ParishClass[]) => HolidayEvent[];
}

const ALL_TRUE_PERMS: Record<PermissionKey, boolean> = {
  viewClasses: true,
  createEditClass: true,
  deleteClass: true,
  bulkImport: true,
  viewStudents: true,
  createEditStudent: true,
  deleteStudent: true,
  viewUnmaskedPhone: true,
  yearEndPromotion: false,
  takeAttendance: true,
  viewScores: true,
  manageScores: true,
  manageSchedules: true,
  manageHolidays: true,
  exportDataAndQr: true,
  viewStaff: true,
  manageStaff: true,
  manageMembers: true,
  managePermissionMatrix: true,
  manageSystemData: true,
};

const ALL_FALSE_PERMS: Record<PermissionKey, boolean> = {
  viewClasses: false,
  createEditClass: false,
  deleteClass: false,
  bulkImport: false,
  viewStudents: false,
  createEditStudent: false,
  deleteStudent: false,
  viewUnmaskedPhone: false,
  yearEndPromotion: false,
  takeAttendance: false,
  viewScores: false,
  manageScores: false,
  manageSchedules: false,
  manageHolidays: false,
  exportDataAndQr: false,
  viewStaff: false,
  manageStaff: false,
  manageMembers: false,
  managePermissionMatrix: false,
  manageSystemData: false,
};

export function resolveEffectiveAccess(params: {
  isSignedIn: boolean;
  email?: string | null;
  member: ParishMember | null;
  roleMatrix: RolePermissionMatrix;
  preview: RolePreviewConfig;
  fallbackAssignedClassIds?: string[];
}): EffectiveAccess {
  const { isSignedIn, email, member, roleMatrix, preview, fallbackAssignedClassIds = [] } = params;

  const isBootstrap = isSignedIn && isBootstrapSuperAdminEmail(email);
  const actualRole: ParishRole = !isSignedIn
    ? 'SUPER_ADMIN'
    : isBootstrap
      ? 'SUPER_ADMIN'
      : member?.role || 'CATECHIST';

  const status = !isSignedIn
    ? 'ACTIVE'
    : isBootstrap
      ? 'ACTIVE'
      : member?.status || 'PENDING';

  const isSuperAdmin = actualRole === 'SUPER_ADMIN' && status === 'ACTIVE';
  const isPending = isSignedIn && status === 'PENDING';
  const isSuspended = isSignedIn && status === 'SUSPENDED';
  const isActive = status === 'ACTIVE';

  const isPreviewing = isSuperAdmin && preview.enabled;

  const effectiveRole: ParishRole = isPreviewing ? preview.role : actualRole;
  const effectiveScopeType: AccessScopeType = isPreviewing
    ? preview.scopeType
    : effectiveRole === 'SUPER_ADMIN' || effectiveRole === 'ADMIN'
      ? 'ALL'
      : member?.scopeType || ROLE_META[effectiveRole].defaultScope;

  const effectiveDivisionIds: StudentDivisionCode[] = isPreviewing
    ? preview.divisionIds
    : member?.divisionIds || [];

  const effectiveClassIds: string[] = isPreviewing
    ? preview.classIds
    : member?.classIds && member.classIds.length > 0
      ? member.classIds
      : fallbackAssignedClassIds;

  const permissions: Record<PermissionKey, boolean> = !isActive
    ? ALL_FALSE_PERMS
    : effectiveRole === 'SUPER_ADMIN'
      ? {
          ...ALL_TRUE_PERMS,
          yearEndPromotion: Boolean(roleMatrix.ADMIN?.yearEndPromotion),
        }
      : { ...DEFAULT_ROLE_MATRIX[effectiveRole], ...(roleMatrix[effectiveRole] || {}) };

  const can = (perm: PermissionKey) => Boolean(isActive && permissions[perm]);

  const canAccessDivision = (division: StudentDivisionCode): boolean => {
    if (!isActive) return false;
    if (effectiveScopeType === 'ALL') return true;
    if (effectiveScopeType === 'DIVISIONS') return effectiveDivisionIds.includes(division);
    return false;
  };

  const getVisibleClasses = (allClasses: ParishClass[]): ParishClass[] => {
    if (!isActive) return [];
    if (effectiveScopeType === 'ALL') return allClasses;
    if (effectiveScopeType === 'DIVISIONS') {
      const divSet = new Set(effectiveDivisionIds);
      return allClasses.filter((c) => divSet.has(c.division));
    }
    const clsSet = new Set(effectiveClassIds);
    return allClasses.filter((c) => clsSet.has(c.id));
  };

  const canAccessClass = (
    classId: string | null | undefined,
    allClasses: ParishClass[],
  ): boolean => {
    if (!isActive) return false;
    if (effectiveScopeType === 'ALL') return true;
    if (!classId) return false;
    if (effectiveScopeType === 'CLASSES') return effectiveClassIds.includes(classId);
    const cls = allClasses.find((c) => c.id === classId);
    return Boolean(cls && effectiveDivisionIds.includes(cls.division));
  };

  const getVisibleDivisions = (allClasses: ParishClass[]): StudentDivisionCode[] => {
    if (!isActive) return [];
    if (effectiveScopeType === 'ALL') return STUDENT_DIV_CODES;
    if (effectiveScopeType === 'DIVISIONS') return effectiveDivisionIds;
    const clsSet = new Set(effectiveClassIds);
    const divs = new Set<StudentDivisionCode>();
    allClasses.forEach((c) => {
      if (clsSet.has(c.id)) divs.add(c.division);
    });
    return STUDENT_DIV_CODES.filter((d) => divs.has(d));
  };

  const getVisiblePeople = (allPeople: Person[], allClasses: ParishClass[]): Person[] => {
    if (!isActive) return [];
    if (effectiveScopeType === 'ALL') return allPeople;
    const visClassSet = new Set(getVisibleClasses(allClasses).map((c) => c.id));
    return allPeople.filter((p) => {
      if (PERSON_TYPES[p.personType].isStaff) {
        return permissions.viewStaff;
      }
      return Boolean(p.classId && visClassSet.has(p.classId));
    });
  };

  const getVisibleSchedules = (
    allSchedules: ClassScheduleSession[],
    allClasses: ParishClass[],
  ): ClassScheduleSession[] => {
    if (!isActive) return [];
    if (effectiveScopeType === 'ALL') return allSchedules;
    const visClassSet = new Set(getVisibleClasses(allClasses).map((c) => c.id));
    if (visClassSet.size === 0) return [];
    return allSchedules.filter(
      (s) => s.scope === 'ALL' || s.classIds.some((cid) => visClassSet.has(cid)),
    );
  };

  const getVisibleHolidays = (
    allHolidays: HolidayEvent[],
    allClasses: ParishClass[],
  ): HolidayEvent[] => {
    if (!isActive) return [];
    if (effectiveScopeType === 'ALL') return allHolidays;
    const visClassSet = new Set(getVisibleClasses(allClasses).map((c) => c.id));
    if (visClassSet.size === 0) return [];
    return allHolidays.filter(
      (h) => h.scope === 'ALL' || h.classIds.some((cid) => visClassSet.has(cid)),
    );
  };

  return {
    isActive,
    isPending,
    isSuspended,
    isSuperAdmin,
    isPreviewing,
    actualRole,
    role: effectiveRole,
    scopeType: effectiveScopeType,
    divisionIds: effectiveDivisionIds,
    classIds: effectiveClassIds,
    permissions,
    can,
    canAccessClass,
    canAccessDivision,
    getVisibleClasses,
    getVisibleDivisions,
    getVisiblePeople,
    getVisibleSchedules,
    getVisibleHolidays,
  };
}
