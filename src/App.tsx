import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import {
  BookOpenText,
  CalendarSlash,
  DownloadSimple,
  Eye,
  GearSix,
  GraduationCap,
  House,
  IdentificationBadge,
  Info,
  Moon,
  PencilSimple,
  Plus,
  QrCode,
  ShareNetwork,
  ShieldCheck,
  SlidersHorizontal,
  Sparkle,
  Sun,
  Trash,
  UploadSimple,
} from '@phosphor-icons/react';
import { AppHeader } from './components/AppHeader';
import { AuthGateScreen } from './components/AuthGateScreen';
import { BackToTopButton } from './components/BackToTopButton';
import { ConfirmSheet } from './components/ConfirmSheet';
import { FloatingNav } from './components/FloatingNav';
import { PendingApprovalScreen } from './components/PendingApprovalScreen';
import { Toast } from './components/Toast';
import {
  NavHistorySheet,
  type NavHistoryEntry,
} from './components/sheets/NavHistorySheet';
import {
  NotificationsSheet,
  useParishNotifications,
} from './components/sheets/NotificationsSheet';
import type { StagedScanItem } from './components/sheets/QrScannerSheet';
import type { HolidayPreset } from './components/sheets/ScheduleSheets';
import {
  ActionMenuSheet,
  ExportClassSheet,
  FilterSheet,
  InfoSheet,
  QrSheet,
  ShareClassSheet,
  type MoreActionItem,
} from './components/sheets/UtilitySheets';
import { APP_VERSION, DEFAULT_CLASSES, PERSON_TYPES } from './data/constants';
import { createDemoPeople } from './data/demoGenerator';
import {
  DEFAULT_HOLIDAY_TYPES,
  createDemoSchedulesAndHolidays,
  toIsoDate,
} from './data/scheduleDefaults';
import { DEFAULT_SAINT_FEASTS } from './data/saintDefaults';
import { useContentProtection } from './hooks/useContentProtection';
import { useEdgeSwipeBack } from './hooks/useEdgeSwipeBack';
import { useMainTabSwipe } from './hooks/useMainTabSwipe';
import {
  clearCloudWorkspace,
  createParishTenantDoc,
  deleteParishInviteDoc,
  deleteParishMemberDoc,
  ensureOrClaimParishMember,
  ensureParishTenant,
  ensureUserAccountDoc,
  fetchCloudWorkspace,
  listParishesForUser,
  pushCloudWorkspace,
  saveParishInviteDoc,
  saveParishMemberDoc,
  saveParishRoleMatrix,
  saveUserAccountProfile,
  subscribeOwnMembership,
  subscribeParishInvites,
  subscribeParishMembers,
  subscribeParishTenant,
  subscribeParishWorkspace,
  subscribeUserAccount,
  updateOwnMemberRequest,
} from './lib/cloudSync';
import { auth, signInWithGoogle, signOutAccount } from './lib/firebase';
import {
  buildInviteDeepLink,
  buildInviteShareText,
  clearInviteParamsFromUrl,
  parseIncomingInviteFromUrl,
  sendInviteEmailRequest,
  type IncomingInviteContext,
} from './lib/inviteEmail';
import { ClassesPage } from './pages/ClassesPage';
import { HomePage } from './pages/HomePage';
import { SchedulePage } from './pages/SchedulePage';

// Lazy-loaded subpages & heavy sheets for fast initial load
const AccessControlPage = lazy(() =>
  import('./pages/AccessControlPage').then((m) => ({ default: m.AccessControlPage })),
);
const AccountPage = lazy(() =>
  import('./pages/AccountPage').then((m) => ({ default: m.AccountPage })),
);
const AccountClassesSubpage = lazy(() =>
  import('./pages/AccountPage').then((m) => ({ default: m.AccountClassesSubpage })),
);
const AccountProfileSubpage = lazy(() =>
  import('./pages/AccountPage').then((m) => ({ default: m.AccountProfileSubpage })),
);
const AttendanceSessionPage = lazy(() =>
  import('./pages/AttendanceSessionPage').then((m) => ({ default: m.AttendanceSessionPage })),
);
const ClassDetailPage = lazy(() =>
  import('./pages/ClassDetailPage').then((m) => ({ default: m.ClassDetailPage })),
);
const GuidePage = lazy(() =>
  import('./pages/GuidePage').then((m) => ({ default: m.GuidePage })),
);
const HolidayConfigPage = lazy(() =>
  import('./pages/HolidayConfigPage').then((m) => ({ default: m.HolidayConfigPage })),
);
const ProfilePage = lazy(() =>
  import('./pages/ProfilePage').then((m) => ({ default: m.ProfilePage })),
);
const SaintsConfigPage = lazy(() =>
  import('./pages/SaintsConfigPage').then((m) => ({ default: m.SaintsConfigPage })),
);
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage })),
);
const StaffPage = lazy(() =>
  import('./pages/StaffPage').then((m) => ({ default: m.StaffPage })),
);
const StudentsPage = lazy(() =>
  import('./pages/StudentsPage').then((m) => ({ default: m.StudentsPage })),
);

const AddStudentsToClassSheet = lazy(() =>
  import('./components/sheets/AddStudentsToClassSheet').then((m) => ({
    default: m.AddStudentsToClassSheet,
  })),
);
const ClassFormSheet = lazy(() =>
  import('./components/sheets/ClassFormSheet').then((m) => ({ default: m.ClassFormSheet })),
);
const ImportSheet = lazy(() =>
  import('./components/sheets/ImportSheet').then((m) => ({ default: m.ImportSheet })),
);
const PersonFormSheet = lazy(() =>
  import('./components/sheets/PersonFormSheet').then((m) => ({ default: m.PersonFormSheet })),
);
const QrBatchExportSheet = lazy(() =>
  import('./components/sheets/QrBatchExportSheet').then((m) => ({
    default: m.QrBatchExportSheet,
  })),
);
const QrScannerSheet = lazy(() =>
  import('./components/sheets/QrScannerSheet').then((m) => ({ default: m.QrScannerSheet })),
);
const HolidayEventFormSheet = lazy(() =>
  import('./components/sheets/ScheduleSheets').then((m) => ({
    default: m.HolidayEventFormSheet,
  })),
);
const HolidayTypeFormSheet = lazy(() =>
  import('./components/sheets/ScheduleSheets').then((m) => ({
    default: m.HolidayTypeFormSheet,
  })),
);
const SessionFormSheet = lazy(() =>
  import('./components/sheets/ScheduleSheets').then((m) => ({ default: m.SessionFormSheet })),
);
const YearEndSheet = lazy(() =>
  import('./components/sheets/YearEndSheet').then((m) => ({ default: m.YearEndSheet })),
);
import type {
  AppTab,
  AttendanceRecord,
  AttendanceStatus,
  ClassScheduleSession,
  ClassScoreSheet,
  DivisionCode,
  EnrichedImportData,
  FontScale,
  HolidayEvent,
  HolidayType,
  InfoKey,
  ParishClass,
  ParishInvite,
  ParishMember,
  ParishTenant,
  Person,
  ProfileTabKey,
  RolePermissionMatrix,
  RolePreviewConfig,
  SaintFeastConfig,
  StaffTabKey,
  StudentDivisionCode,
  StudentSort,
  SubView,
  UserAccountProfile,
  YearEndOutcome,
} from './types/parish';
import { createDemoAttendanceRecords } from './utils/attendanceUtils';
import { generateNextUserId, getFullName, resolveAcademicYear } from './utils/formatters';
import {
  createDefaultParishTenant,
  DEFAULT_PARISH_ID,
  isBootstrapSuperAdminEmail,
  resolveEffectiveAccess,
  ROLE_META,
} from './utils/permissions';
import { downloadSingleQrCardPng } from './utils/qrCardExporter';
import { createDefaultClassScoreSheet, makeScoreSheetId } from './utils/scoreUtils';
import {
  loadStoredActiveParishId,
  loadStoredAttendance,
  loadStoredClasses,
  loadStoredDarkTheme,
  loadStoredFontScale,
  loadStoredHolidayTypes,
  loadStoredHolidays,
  loadStoredInvites,
  loadStoredLocalAccount,
  loadStoredMembers,
  loadStoredParishes,
  loadStoredPeople,
  loadStoredSaintFeasts,
  loadStoredSchedules,
  loadStoredScores,
  saveStoredActiveParishId,
  saveStoredAttendance,
  saveStoredClasses,
  saveStoredDarkTheme,
  saveStoredFontScale,
  saveStoredHolidayTypes,
  saveStoredHolidays,
  saveStoredInvites,
  saveStoredLocalAccount,
  saveStoredMembers,
  saveStoredParishes,
  saveStoredPeople,
  saveStoredSaintFeasts,
  saveStoredSchedules,
  saveStoredScores,
} from './utils/storage';
import {
  buildRouteUrl,
  getDocumentTitleForRoute,
  isHistoryNavState,
  parseRouteFromLocation,
  type ActiveSubView,
  type HistoryNavState,
} from './utils/router';

function formatNowTime(): string {
  return new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
}

function splitFullName(fullName: string): { lastMiddleName: string; firstName: string } {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { lastMiddleName: 'Huynh Trưởng', firstName: 'Tài khoản' };
  if (parts.length === 1) return { lastMiddleName: '', firstName: parts[0] };
  const firstName = parts.pop() || '';
  return { lastMiddleName: parts.join(' '), firstName };
}

function findLinkedStaff(
  list: Person[],
  profile: Partial<UserAccountProfile> | null | undefined,
): Person | undefined {
  if (!profile) return undefined;
  if (profile.linkedStaffId) {
    const byId = list.find(
      (p) => p.id === profile.linkedStaffId && PERSON_TYPES[p.personType].isStaff,
    );
    if (byId) return byId;
  }
  const emailLower = (profile.email || '').trim().toLowerCase();
  if (emailLower) {
    const byEmail = list.find(
      (p) =>
        PERSON_TYPES[p.personType].isStaff &&
        (p.email || '').trim().toLowerCase() === emailLower,
    );
    if (byEmail) return byEmail;
  }
  return undefined;
}

function buildStaffFromAccount(
  profile: Partial<UserAccountProfile>,
  existingPeople: Person[],
  assignedIds: string[],
): Person {
  const uid = generateNextUserId('CATECHIST', existingPeople);
  const { lastMiddleName, firstName } = splitFullName(profile.displayName || 'Huynh Trưởng');
  return {
    id: uid,
    userId: uid,
    memberCode: uid,
    personType: 'CATECHIST',
    division: 'HUYNH_TRUONG',
    classId: null,
    saintName: profile.saintName || '',
    lastMiddleName,
    firstName,
    gender: 'Nam',
    dob: profile.dob || '',
    birthPlace: '',
    phone: profile.phone || '',
    email: profile.email || '',
    address: profile.address || '',
    roleTitle: profile.roleTitle || 'Huynh Trưởng / Giáo Lý Viên',
    assignedClasses: assignedIds,
    activeFrom: profile.activeFrom || '09/2026',
    activeTo: '',
    isCurrentActive: true,
    status: 'Đang phục vụ',
    sacraments: {
      baptism: { date: '', parish: '' },
      firstCommunion: { date: '', parish: '' },
      confirmation: { date: '', parish: '' },
    },
    notes: 'Tự động liên kết từ phân công lớp của tài khoản.',
  };
}

function reconcileAccountWithRoster(
  profile: Partial<UserAccountProfile> | null | undefined,
  currentPeople: Person[],
  currentClasses: ParishClass[],
): {
  nextPeople: Person[];
  linkedStaffId: string;
  changedPeople: boolean;
  changedLink: boolean;
} {
  if (!profile) {
    return { nextPeople: currentPeople, linkedStaffId: '', changedPeople: false, changedLink: false };
  }
  const classIdSet = new Set(currentClasses.map((c) => c.id));
  const validIds = Array.from(
    new Set((profile.assignedClassIds || []).filter((id) => classIdSet.has(id))),
  );
  const existing = findLinkedStaff(currentPeople, profile);

  if (validIds.length === 0) {
    const resolvedId = existing?.id ?? profile.linkedStaffId ?? '';
    return {
      nextPeople: currentPeople,
      linkedStaffId: resolvedId,
      changedPeople: false,
      changedLink: Boolean(existing && existing.id !== (profile.linkedStaffId || '')),
    };
  }

  if (existing) {
    const curAssigned = existing.assignedClasses || [];
    const missing = validIds.filter((id) => !curAssigned.includes(id));
    const nextPeople =
      missing.length > 0
        ? currentPeople.map((p) =>
            p.id === existing.id
              ? { ...p, assignedClasses: Array.from(new Set([...curAssigned, ...validIds])) }
              : p,
          )
        : currentPeople;
    return {
      nextPeople,
      linkedStaffId: existing.id,
      changedPeople: missing.length > 0,
      changedLink: existing.id !== (profile.linkedStaffId || ''),
    };
  }

  const newStaff = buildStaffFromAccount(profile, currentPeople, validIds);
  return {
    nextPeople: [newStaff, ...currentPeople],
    linkedStaffId: newStaff.id,
    changedPeople: true,
    changedLink: newStaff.id !== (profile.linkedStaffId || ''),
  };
}

export function App() {
  // Core domain state
  const [classes, setClasses] = useState<ParishClass[]>(() => loadStoredClasses());
  const [people, setPeople] = useState<Person[]>(() => loadStoredPeople());
  const [schedules, setSchedules] = useState<ClassScheduleSession[]>(() => loadStoredSchedules());
  const [holidayTypes, setHolidayTypes] = useState<HolidayType[]>(() => {
    const stored = loadStoredHolidayTypes();
    return stored.length > 0 ? stored : DEFAULT_HOLIDAY_TYPES;
  });
  const [holidays, setHolidays] = useState<HolidayEvent[]>(() => loadStoredHolidays());
  const [attendance, setAttendance] = useState<AttendanceRecord[]>(() => loadStoredAttendance());
  const [scores, setScores] = useState<ClassScoreSheet[]>(() => loadStoredScores());
  const [saintFeasts, setSaintFeasts] = useState<SaintFeastConfig[]>(() => {
    const stored = loadStoredSaintFeasts();
    return stored.length > 0 ? stored : DEFAULT_SAINT_FEASTS;
  });
  const [dark, setDark] = useState<boolean>(() => loadStoredDarkTheme());
  const [fontScale, setFontScale] = useState<FontScale>(() => loadStoredFontScale());

  // Google Cloud Auth, Multi-Parish & RBAC state
  const [userAccount, setUserAccount] = useState<UserAccountProfile | null>(null);
  const [localAccount, setLocalAccount] = useState<Partial<UserAccountProfile>>(() =>
    loadStoredLocalAccount(),
  );
  const [incomingInvite, setIncomingInvite] = useState<IncomingInviteContext | null>(() =>
    parseIncomingInviteFromUrl(),
  );
  const [parishes, setParishes] = useState<ParishTenant[]>(() => loadStoredParishes());
  const [activeParishId, setActiveParishId] = useState<string>(
    () => parseIncomingInviteFromUrl()?.parishId || loadStoredActiveParishId(),
  );
  const [ownMembership, setOwnMembership] = useState<ParishMember | null>(null);
  const [parishMembers, setParishMembers] = useState<ParishMember[]>(() => loadStoredMembers());
  const [parishInvites, setParishInvites] = useState<ParishInvite[]>(() => loadStoredInvites());
  const [rolePreview, setRolePreview] = useState<RolePreviewConfig>({
    enabled: false,
    role: 'CATECHIST',
    scopeType: 'CLASSES',
    divisionIds: [],
    classIds: [],
  });
  const [authInitializing, setAuthInitializing] = useState(true);
  const [authLoading, setAuthLoading] = useState(false);
  const [authNotice, setAuthNotice] = useState<{
    message: string;
    showExternalLink?: boolean;
  } | null>(null);
  const [cloudSyncing, setCloudSyncing] = useState(false);
  const [lastSyncedLabel, setLastSyncedLabel] = useState<string | null>(null);
  const cloudHydratedKeyRef = useRef<string | null>(null);
  const skipNextAutoPushRef = useRef(false);
  const autoPushTimerRef = useRef<number | null>(null);

  const activeParish = useMemo(
    () =>
      parishes.find((p) => p.id === activeParishId) ||
      parishes[0] ||
      createDefaultParishTenant(activeParishId),
    [parishes, activeParishId],
  );

  const access = useMemo(
    () =>
      resolveEffectiveAccess({
        isSignedIn: Boolean(userAccount),
        email: userAccount?.email,
        member: ownMembership,
        roleMatrix: activeParish.roleMatrix,
        preview: rolePreview,
        fallbackAssignedClassIds: userAccount?.assignedClassIds ?? localAccount.assignedClassIds ?? [],
      }),
    [userAccount, ownMembership, activeParish.roleMatrix, rolePreview, localAccount.assignedClassIds],
  );

  // Scoped datasets strictly filtered by current user's Role & Scope (master arrays remain untouched!)
  const scopedClasses = useMemo(() => access.getVisibleClasses(classes), [access, classes]);
  const scopedPeople = useMemo(() => access.getVisiblePeople(people, classes), [access, people, classes]);
  const scopedSchedules = useMemo(
    () => access.getVisibleSchedules(schedules, classes),
    [access, schedules, classes],
  );
  const scopedHolidays = useMemo(
    () => access.getVisibleHolidays(holidays, classes),
    [access, holidays, classes],
  );
  const visibleDivisions = useMemo(() => access.getVisibleDivisions(classes), [access, classes]);

  // Latest workspace snapshot ref for clean initial cloud hydration
  const workspaceRef = useRef({ classes, people, schedules, holidayTypes, holidays, attendance, scores });
  workspaceRef.current = { classes, people, schedules, holidayTypes, holidays, attendance, scores };
  const activeParishIdRef = useRef(activeParishId);
  activeParishIdRef.current = activeParishId;

  // Navigation stack & scroll preservation (synced with browser URL & History API)
  const initialRouteRef = useRef<{ activeTab: AppTab; viewStack: ActiveSubView[]; navIdx: number } | null>(null);
  if (initialRouteRef.current === null) {
    const locPath = typeof window !== 'undefined' ? window.location.pathname : '/';
    const locSearch = typeof window !== 'undefined' ? window.location.search : '';
    const hasInvite = Boolean(parseIncomingInviteFromUrl());
    const parsed = parseRouteFromLocation(locPath, locSearch, hasInvite);
    const hState = typeof window !== 'undefined' ? window.history.state : null;
    if (isHistoryNavState(hState)) {
      const stateUrl = buildRouteUrl(
        hState.activeTab,
        hState.viewStack[hState.viewStack.length - 1] ?? null,
        locSearch,
      );
      const statePath = stateUrl.split('?')[0];
      const normLocPath = locPath.replace(/\/+$/, '') || '/';
      if (statePath === normLocPath) {
        initialRouteRef.current = {
          activeTab: hState.activeTab,
          viewStack: hState.viewStack,
          navIdx: typeof hState.navIdx === 'number' ? hState.navIdx : 0,
        };
      } else {
        initialRouteRef.current = { ...parsed, navIdx: 0 };
      }
    } else {
      initialRouteRef.current = { ...parsed, navIdx: 0 };
    }
  }

  const [activeTab, setActiveTab] = useState<AppTab>(() => initialRouteRef.current!.activeTab);

  // Once an invited user signs in, clear the invite query params & banner cleanly
  useEffect(() => {
    if (userAccount && incomingInvite) {
      setIncomingInvite(null);
      clearInviteParamsFromUrl();
    }
  }, [userAccount, incomingInvite]);
  const [viewStack, setViewStack] = useState<ActiveSubView[]>(
    () => initialRouteRef.current!.viewStack,
  );
  const navIdxRef = useRef<number>(initialRouteRef.current!.navIdx);
  const mainTabScrollRef = useRef<Record<AppTab, number>>({
    home: 0,
    classes: 0,
    schedule: 0,
    account: 0,
  });

  // Filters, Schedule Calendar & Search state
  const [scheduleSelectedDate, setScheduleSelectedDate] = useState<string | null>(() =>
    toIsoDate(new Date()),
  );
  const [scheduleWeekAnchor, setScheduleWeekAnchor] = useState<string>(() => toIsoDate(new Date()));
  const [classesDiv, setClassesDiv] = useState<DivisionCode>('ALL');
  const [classesSearch, setClassesSearch] = useState('');
  const [classSearch, setClassSearch] = useState('');
  const [studentDiv, setStudentDiv] = useState<DivisionCode>('ALL');
  const [studentGrade, setStudentGrade] = useState('ALL');
  const [studentClass, setStudentClass] = useState('ALL');
  const [studentSearch, setStudentSearch] = useState('');
  const [studentSort, setStudentSort] = useState<StudentSort>('NAME_ASC');
  const [staffTab, setStaffTab] = useState<StaffTabKey>('ALL');
  const [staffSearch, setStaffSearch] = useState('');

  // Sheets state
  const [personFormState, setPersonFormState] = useState<{
    open: boolean;
    existing: Person | null;
    defaultIsStaff: boolean;
    presetClassId: string | null;
  }>({ open: false, existing: null, defaultIsStaff: false, presetClassId: null });

  const [classFormState, setClassFormState] = useState<{
    open: boolean;
    existing: ParishClass | null;
    defaultDivision?: StudentDivisionCode | null;
  }>({ open: false, existing: null, defaultDivision: null });

  const [sessionFormState, setSessionFormState] = useState<{
    open: boolean;
    existing: ClassScheduleSession | null;
  }>({ open: false, existing: null });

  const [holidayTypeFormState, setHolidayTypeFormState] = useState<{
    open: boolean;
    existing: HolidayType | null;
  }>({ open: false, existing: null });

  const [holidayEventFormState, setHolidayEventFormState] = useState<{
    open: boolean;
    existing: HolidayEvent | null;
    preset?: HolidayPreset | null;
    returnToSession?: ClassScheduleSession | null;
  }>({ open: false, existing: null, preset: null, returnToSession: null });

  const [scannerState, setScannerState] = useState<{
    open: boolean;
    sessionId: string | null;
    classId: string | null;
  }>({ open: false, sessionId: null, classId: null });

  const [importOpen, setImportOpen] = useState(false);
  const [yearEndState, setYearEndState] = useState<{
    open: boolean;
    classId: string | null;
    singlePersonId: string | null;
  }>({ open: false, classId: null, singlePersonId: null });

  const [addStudentsClassId, setAddStudentsClassId] = useState<string | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [exportClassId, setExportClassId] = useState<string | null>(null);
  const [qrBatchClassId, setQrBatchClassId] = useState<string | null>(null);
  const [shareClassId, setShareClassId] = useState<string | null>(null);
  const [qrPersonId, setQrPersonId] = useState<string | null>(null);
  const [moreMenuState, setMoreMenuState] = useState<{
    open: boolean;
    title: string;
    items: MoreActionItem[];
  }>({ open: false, title: '', items: [] });
  const [infoKey, setInfoKey] = useState<InfoKey | null>(null);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [navHistoryOpen, setNavHistoryOpen] = useState(false);
  const [dangerConfirm, setDangerConfirm] = useState<{
    open: boolean;
    title: string;
    description: string;
    confirmLabel: string;
    onConfirm: () => void;
  }>({
    open: false,
    title: '',
    description: '',
    confirmLabel: 'Xác nhận xóa',
    onConfirm: () => {},
  });

  // Toast
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToastMsg(null), 2600);
  }, []);

  // Local storage persistence
  useEffect(() => {
    saveStoredClasses(classes);
  }, [classes]);

  useEffect(() => {
    saveStoredPeople(people);
  }, [people]);

  useEffect(() => {
    saveStoredSchedules(schedules);
  }, [schedules]);

  useEffect(() => {
    saveStoredHolidayTypes(holidayTypes);
  }, [holidayTypes]);

  useEffect(() => {
    saveStoredHolidays(holidays);
  }, [holidays]);

  useEffect(() => {
    saveStoredAttendance(attendance);
  }, [attendance]);

  useEffect(() => {
    saveStoredScores(scores);
  }, [scores]);

  useEffect(() => {
    saveStoredSaintFeasts(saintFeasts);
  }, [saintFeasts]);

  useEffect(() => {
    saveStoredLocalAccount(localAccount);
  }, [localAccount]);

  useEffect(() => {
    saveStoredParishes(parishes);
  }, [parishes]);

  useEffect(() => {
    saveStoredActiveParishId(activeParishId);
  }, [activeParishId]);

  useEffect(() => {
    saveStoredMembers(parishMembers);
  }, [parishMembers]);

  useEffect(() => {
    saveStoredInvites(parishInvites);
  }, [parishInvites]);

  useEffect(() => {
    saveStoredDarkTheme(dark);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#1C1C1E' : '#FFFFFF');
  }, [dark]);

  useEffect(() => {
    saveStoredFontScale(fontScale);
    document.documentElement.style.fontSize =
      fontScale === 'sm' ? '14px' : fontScale === 'lg' ? '18px' : '16px';
  }, [fontScale]);

  const computeWriteScopes = useCallback((role: ParishMember['role'] | 'SUPER_ADMIN') => {
    const isAdmin = role === 'SUPER_ADMIN' || role === 'ADMIN';
    const isLead = isAdmin || role === 'DIVISION_LEAD';
    const isWriter = isLead || role === 'CATECHIST';
    return {
      canWriteStructure: isLead,
      canWriteHolidays: isAdmin,
      canWriteRosters: isWriter,
      canWriteAttendance: isWriter,
      canWriteScores: isWriter,
    };
  }, []);

  // Hydrate shared workspace for a given signed-in user & active parish
  const hydrateParishWorkspace = useCallback(
    async (fbUid: string, fbEmail: string | null, profile: UserAccountProfile, parishId: string, member: ParishMember) => {
      const hydrationKey = `${fbUid}::${parishId}`;
      const canAccess = isBootstrapSuperAdminEmail(fbEmail) || member.status === 'ACTIVE';
      if (!canAccess) {
        cloudHydratedKeyRef.current = null;
        return;
      }

      setCloudSyncing(true);
      try {
        const { snapshot: cloudData, migratedFromLegacy } = await fetchCloudWorkspace(
          parishId,
          fbUid,
        );
        const cloudHasData =
          cloudData.classes.length > 0 ||
          cloudData.people.length > 0 ||
          cloudData.schedules.length > 0 ||
          cloudData.holidays.length > 0 ||
          cloudData.attendance.length > 0 ||
          (cloudData.scores?.length ?? 0) > 0;

        const effectiveProfile: UserAccountProfile =
          member.classIds.length > 0 && profile.assignedClassIds.length === 0
            ? { ...profile, assignedClassIds: member.classIds, linkedStaffId: member.linkedStaffId || profile.linkedStaffId }
            : profile;

        if (cloudHasData) {
          const rec = reconcileAccountWithRoster(effectiveProfile, cloudData.people, cloudData.classes);
          const shouldAutoPush = migratedFromLegacy || rec.changedPeople;
          if (!shouldAutoPush) skipNextAutoPushRef.current = true;
          setClasses(cloudData.classes);
          setPeople(rec.nextPeople);
          setSchedules(cloudData.schedules);
          if (cloudData.holidayTypes.length > 0) setHolidayTypes(cloudData.holidayTypes);
          setHolidays(cloudData.holidays);
          setAttendance(cloudData.attendance);
          if (cloudData.scores) setScores(cloudData.scores);
          if (migratedFromLegacy) {
            const scopes = computeWriteScopes(isBootstrapSuperAdminEmail(fbEmail) ? 'SUPER_ADMIN' : member.role);
            if (scopes.canWriteStructure) {
              await pushCloudWorkspace(
                parishId,
                fbUid,
                { ...cloudData, people: rec.nextPeople },
                scopes,
              );
            }
          }
          if (rec.changedLink) {
            const patchedProfile: UserAccountProfile = { ...effectiveProfile, linkedStaffId: rec.linkedStaffId };
            setUserAccount(patchedProfile);
            saveUserAccountProfile(patchedProfile).catch(() => {});
          }
          setLastSyncedLabel(
            migratedFromLegacy
              ? `Đã chuyển sang kho chung · ${formatNowTime()}`
              : `Đã tải từ Cloud · ${formatNowTime()}`,
          );
        } else {
          const scopes = computeWriteScopes(isBootstrapSuperAdminEmail(fbEmail) ? 'SUPER_ADMIN' : member.role);
          const localSnap = workspaceRef.current;
          const localHasData =
            localSnap.classes.length > 0 ||
            localSnap.people.length > 0 ||
            localSnap.schedules.length > 0 ||
            localSnap.holidays.length > 0 ||
            localSnap.attendance.length > 0 ||
            (localSnap.scores?.length ?? 0) > 0;

          if (localHasData && parishId === DEFAULT_PARISH_ID && scopes.canWriteStructure) {
            const rec = reconcileAccountWithRoster(effectiveProfile, localSnap.people, localSnap.classes);
            const mergedSnap = rec.changedPeople ? { ...localSnap, people: rec.nextPeople } : localSnap;
            if (rec.changedPeople) setPeople(rec.nextPeople);
            await pushCloudWorkspace(parishId, fbUid, mergedSnap, scopes);
            setLastSyncedLabel(`Đã sao lưu lên kho chung · ${formatNowTime()}`);
          } else if (parishId !== DEFAULT_PARISH_ID) {
            skipNextAutoPushRef.current = true;
            setClasses([]);
            setPeople([]);
            setSchedules([]);
            setHolidays([]);
            setAttendance([]);
            setScores([]);
            setHolidayTypes(DEFAULT_HOLIDAY_TYPES);
            setLastSyncedLabel(`Kho Giáo xứ mới sẵn sàng · ${formatNowTime()}`);
          } else {
            setLastSyncedLabel(`Sẵn sàng đồng bộ · ${formatNowTime()}`);
          }
        }
        cloudHydratedKeyRef.current = hydrationKey;
      } catch (err) {
        console.error(err);
        setAuthNotice({
          message: 'Đã đăng nhập nhưng tạm thời chưa đồng bộ được Firestore. Hãy thử tải lại.',
        });
      } finally {
        setCloudSyncing(false);
      }
    },
    [computeWriteScopes],
  );

  // Firebase Auth listener + Multi-Parish RBAC bootstrap & live subscriptions
  useEffect(() => {
    let unsubAccount: (() => void) | null = null;
    let unsubOwnMember: (() => void) | null = null;
    let unsubTenant: (() => void) | null = null;
    let unsubMembers: (() => void) | null = null;
    let unsubInvites: (() => void) | null = null;
    let unsubWorkspace: (() => void) | null = null;

    const clearSubs = () => {
      if (unsubAccount) { unsubAccount(); unsubAccount = null; }
      if (unsubOwnMember) { unsubOwnMember(); unsubOwnMember = null; }
      if (unsubTenant) { unsubTenant(); unsubTenant = null; }
      if (unsubMembers) { unsubMembers(); unsubMembers = null; }
      if (unsubInvites) { unsubInvites(); unsubInvites = null; }
      if (unsubWorkspace) { unsubWorkspace(); unsubWorkspace = null; }
    };

    const unsubAuth = onAuthStateChanged(auth, async (fbUser) => {
      clearSubs();

      if (!fbUser) {
        cloudHydratedKeyRef.current = null;
        setUserAccount(null);
        setOwnMembership(null);
        setRolePreview((p) => ({ ...p, enabled: false }));
        setLastSyncedLabel(null);
        setAuthInitializing(false);
        return;
      }

      setAuthLoading(true);
      try {
        const profile = await ensureUserAccountDoc(fbUser);
        const targetParishId = profile.activeParishId || activeParishIdRef.current || DEFAULT_PARISH_ID;
        setActiveParishId(targetParishId);
        setUserAccount(profile);
        setAuthNotice(null);

        const isBootSuper = isBootstrapSuperAdminEmail(fbUser.email);
        // Ensure default parish doc exists before membership claim/pending checks
        const tenant = await ensureParishTenant(targetParishId, fbUser);
        setParishes((prev) => {
          const exists = prev.some((p) => p.id === tenant.id);
          return exists ? prev.map((p) => (p.id === tenant.id ? tenant : p)) : [...prev, tenant];
        });

        const member = await ensureOrClaimParishMember(fbUser, targetParishId);
        setOwnMembership(member);

        unsubAccount = subscribeUserAccount(fbUser.uid, (updated) => {
          setUserAccount(updated);
        });

        unsubOwnMember = subscribeOwnMembership(targetParishId, fbUser.uid, (updatedMem) => {
          setOwnMembership((prevMem) => {
            const becameActive = prevMem?.status !== 'ACTIVE' && updatedMem.status === 'ACTIVE';
            if (becameActive) {
              hydrateParishWorkspace(fbUser.uid, fbUser.email, profile, targetParishId, updatedMem);
            }
            return updatedMem;
          });
        });

        if (isBootSuper || member.status === 'ACTIVE') {
          const accessibleParishes = await listParishesForUser(isBootSuper || member.role === 'SUPER_ADMIN', fbUser.uid);
          if (accessibleParishes.length > 0) setParishes(accessibleParishes);

          unsubTenant = subscribeParishTenant(targetParishId, (updatedTenant) => {
            setParishes((prev) => {
              const exists = prev.some((p) => p.id === updatedTenant.id);
              return exists
                ? prev.map((p) => (p.id === updatedTenant.id ? updatedTenant : p))
                : [...prev, updatedTenant];
            });
          });

          if (isBootSuper || member.role === 'SUPER_ADMIN' || member.role === 'ADMIN' || member.role === 'DIVISION_LEAD') {
            unsubMembers = subscribeParishMembers(targetParishId, (list) => setParishMembers(list));
            unsubInvites = subscribeParishInvites(targetParishId, (list) => setParishInvites(list));
          }

          await hydrateParishWorkspace(fbUser.uid, fbUser.email, profile, targetParishId, member);

          // Live multi-user sync so Sunday QR attendance & roster edits appear in real time without overwriting
          unsubWorkspace = subscribeParishWorkspace(targetParishId, (patch) => {
            if (cloudHydratedKeyRef.current !== `${fbUser.uid}::${targetParishId}`) return;
            skipNextAutoPushRef.current = true;
            if (patch.classes) setClasses(patch.classes);
            if (patch.people) setPeople(patch.people);
            if (patch.schedules) setSchedules(patch.schedules);
            if (patch.holidays) setHolidays(patch.holidays);
            if (patch.attendance) setAttendance(patch.attendance);
            if (patch.scores) setScores(patch.scores);
          });
        }
      } catch (err) {
        console.error(err);
        setAuthNotice({
          message: 'Đã đăng nhập nhưng tạm thời chưa đồng bộ được Firestore. Hãy thử tải lại.',
        });
      } finally {
        setAuthLoading(false);
        setAuthInitializing(false);
      }
    });

    return () => {
      unsubAuth();
      clearSubs();
    };
  }, [hydrateParishWorkspace]);

  // Reconcile local account assignedClassIds with roster on initial mount (for offline/returning sessions)
  useEffect(() => {
    const rec = reconcileAccountWithRoster(localAccount, workspaceRef.current.people, workspaceRef.current.classes);
    if (rec.changedPeople) setPeople(rec.nextPeople);
    if (rec.changedLink) {
      setLocalAccount((prev) => ({ ...prev, linkedStaffId: rec.linkedStaffId }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const quotaPausedUntilRef = useRef<number>(0);
  const scopedClassKey = access.classIds.join(',');

  // Debounced diff-only auto-push to Firestore whenever workspace data changes
  useEffect(() => {
    const uid = userAccount?.uid;
    const expectedKey = uid ? `${uid}::${activeParishId}` : null;
    if (!uid || !expectedKey || cloudHydratedKeyRef.current !== expectedKey) return;
    if (!access.isActive || access.isPreviewing) return;
    if (Date.now() < quotaPausedUntilRef.current) return;

    const baseScopes = computeWriteScopes(access.actualRole);
    const canWriteAnything =
      baseScopes.canWriteStructure ||
      baseScopes.canWriteHolidays ||
      baseScopes.canWriteRosters ||
      baseScopes.canWriteAttendance ||
      baseScopes.canWriteScores;
    if (!canWriteAnything) return;

    const allowDeleteBuckets =
      access.actualRole === 'SUPER_ADMIN' || access.actualRole === 'ADMIN';
    const scopedClassIds =
      access.scopeType === 'CLASSES'
        ? scopedClassKey
          ? scopedClassKey.split(',')
          : []
        : null;

    if (skipNextAutoPushRef.current) {
      skipNextAutoPushRef.current = false;
      return;
    }

    if (autoPushTimerRef.current) window.clearTimeout(autoPushTimerRef.current);
    autoPushTimerRef.current = window.setTimeout(async () => {
      if (Date.now() < quotaPausedUntilRef.current) return;
      setCloudSyncing(true);
      try {
        const res = await pushCloudWorkspace(
          activeParishId,
          uid,
          {
            classes,
            people,
            schedules,
            holidayTypes,
            holidays,
            attendance,
            scores,
          },
          {
            ...baseScopes,
            allowDeleteBuckets,
            scopedClassIds,
          },
        );
        if (res.writtenDocs + res.deletedDocs > 0) {
          setLastSyncedLabel(`Đã đồng bộ · ${formatNowTime()}`);
        }
      } catch (err) {
        console.error(err);
        const msg = err instanceof Error ? err.message : String(err);
        if (/resource-exhausted|quota|429/i.test(msg)) {
          quotaPausedUntilRef.current = Date.now() + 5 * 60 * 1000;
          setLastSyncedLabel('Tạm dừng đồng bộ (hết hạn mức ghi miễn phí trong ngày)');
        }
      } finally {
        setCloudSyncing(false);
      }
    }, 1800);

    return () => {
      if (autoPushTimerRef.current) window.clearTimeout(autoPushTimerRef.current);
    };
  }, [
    userAccount?.uid,
    activeParishId,
    access.isActive,
    access.isPreviewing,
    access.actualRole,
    access.scopeType,
    scopedClassKey,
    computeWriteScopes,
    classes,
    people,
    schedules,
    holidayTypes,
    holidays,
    attendance,
    scores,
  ]);

  const handleSignInGoogle = async () => {
    setAuthLoading(true);
    setAuthNotice(null);
    const res = await signInWithGoogle();
    if (res.errorMessage) {
      setAuthNotice({
        message: res.errorMessage,
        showExternalLink: res.needsExternalBrowser,
      });
      setAuthLoading(false);
    } else if (res.user) {
      showToast(`Chào mừng ${res.user.displayName || 'Huynh Trưởng'}!`);
    } else {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOutAccount();
    setUserAccount(null);
    setOwnMembership(null);
    setRolePreview((p) => ({ ...p, enabled: false }));
    setLastSyncedLabel(null);
    showToast('Đã đăng xuất tài khoản.');
  };

  const handleManualPushCloud = async () => {
    if (!userAccount || !access.isActive) return;
    const scopes = computeWriteScopes(access.actualRole);
    setCloudSyncing(true);
    try {
      await pushCloudWorkspace(
        activeParishId,
        userAccount.uid,
        {
          classes,
          people,
          schedules,
          holidayTypes,
          holidays,
          attendance,
          scores,
        },
        scopes,
      );
      setLastSyncedLabel(`Đã lưu lên Cloud · ${formatNowTime()}`);
      showToast('Đã đẩy dữ liệu lên kho chung Google Cloud!');
    } catch {
      showToast('Không thể lưu lên Cloud lúc này. Hãy thử lại.');
    } finally {
      setCloudSyncing(false);
    }
  };

  const persistAccountPatch = useCallback(
    (patch: Partial<UserAccountProfile>) => {
      if (userAccount) {
        const merged: UserAccountProfile = { ...userAccount, ...patch };
        setUserAccount(merged);
        saveUserAccountProfile(merged).catch(() => {});
      } else {
        setLocalAccount((prev) => ({ ...prev, ...patch }));
      }
    },
    [userAccount],
  );

  const handleManualPullCloud = async () => {
    if (!userAccount || !access.isActive) return;
    setCloudSyncing(true);
    try {
      const { snapshot: cloudData } = await fetchCloudWorkspace(activeParishId, userAccount.uid);
      const rec = reconcileAccountWithRoster(userAccount, cloudData.people, cloudData.classes);
      if (!rec.changedPeople) skipNextAutoPushRef.current = true;
      setClasses(cloudData.classes);
      setPeople(rec.nextPeople);
      setSchedules(cloudData.schedules);
      if (cloudData.holidayTypes.length > 0) setHolidayTypes(cloudData.holidayTypes);
      setHolidays(cloudData.holidays);
      setAttendance(cloudData.attendance);
      if (cloudData.scores) setScores(cloudData.scores);
      if (rec.changedLink) {
        persistAccountPatch({ linkedStaffId: rec.linkedStaffId });
      }
      setLastSyncedLabel(`Đã tải từ Cloud · ${formatNowTime()}`);
      showToast(
        `Đã tải từ Cloud: ${cloudData.classes.length} lớp · ${rec.nextPeople.length} hồ sơ.`,
      );
    } catch {
      showToast('Không thể tải dữ liệu từ Cloud lúc này.');
    } finally {
      setCloudSyncing(false);
    }
  };

  /* RBAC, Permission Matrix & Multi-Parish Handlers */
  const handleSaveMember = async (member: ParishMember) => {
    let resolvedMember: ParishMember = { ...member };
    let nextPeople: Person[] | null = null;
    let createdNewStaff = false;

    if (resolvedMember.status === 'ACTIVE') {
      const staffCandidates = people.filter((p) => PERSON_TYPES[p.personType].isStaff);
      let targetStaff = resolvedMember.linkedStaffId
        ? staffCandidates.find((p) => p.id === resolvedMember.linkedStaffId)
        : undefined;

      // 1. Try auto-matching existing Ban Giáo Lý profile by email or phone
      if (!targetStaff) {
        const normEmail = (resolvedMember.email || '').trim().toLowerCase();
        const normPhone = (resolvedMember.phone || '').replace(/\D/g, '');
        targetStaff = staffCandidates.find(
          (p) =>
            (normEmail && (p.email || '').trim().toLowerCase() === normEmail) ||
            (normPhone && (p.phone || '').replace(/\D/g, '') === normPhone),
        );
        if (targetStaff) {
          resolvedMember = { ...resolvedMember, linkedStaffId: targetStaff.id };
        }
      }

      // 2. If still not found and role is active leadership/catechist, auto-create Ban Giáo Lý profile
      if (!targetStaff && resolvedMember.role !== 'SUPERVISOR') {
        const pType =
          resolvedMember.role === 'CATECHIST' ? 'CATECHIST' : 'EXECUTIVE_LEADER';
        const uid = generateNextUserId(pType, people);
        const { lastMiddleName, firstName } = splitFullName(
          resolvedMember.displayName || resolvedMember.email || 'Giáo Lý Viên',
        );
        const newStaff: Person = {
          id: uid,
          userId: uid,
          memberCode: uid,
          personType: pType,
          division: 'HUYNH_TRUONG',
          classId: null,
          saintName: resolvedMember.saintName || '',
          lastMiddleName,
          firstName,
          gender: 'Nam',
          dob: '',
          birthPlace: '',
          phone: resolvedMember.phone || '',
          email: resolvedMember.email || '',
          address: '',
          roleTitle: ROLE_META[resolvedMember.role].shortLabel,
          assignedClasses:
            resolvedMember.scopeType === 'CLASSES'
              ? [...resolvedMember.classIds]
              : resolvedMember.scopeType === 'ALL'
                ? ['ALL']
                : [],
          activeFrom: String(new Date().getFullYear()),
          activeTo: '',
          isCurrentActive: true,
          status: 'Đang phục vụ',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          sacraments: {
            baptism: { date: '', parish: '' },
            firstCommunion: { date: '', parish: '' },
            confirmation: { date: '', parish: '' },
          },
          notes: 'Tự động tạo hồ sơ Ban Giáo Lý khi duyệt tài khoản.',
        };
        targetStaff = newStaff;
        resolvedMember = { ...resolvedMember, linkedStaffId: newStaff.id };
        nextPeople = [newStaff, ...people];
        createdNewStaff = true;
      }

      // 3. Sync assignedClasses onto the linked Ban Giáo Lý profile when scope is CLASSES
      if (targetStaff && resolvedMember.scopeType === 'CLASSES') {
        const baseList = nextPeople || people;
        nextPeople = baseList.map((p) =>
          p.id === targetStaff!.id
            ? { ...p, assignedClasses: [...resolvedMember.classIds] }
            : p,
        );
      }
    }

    if (nextPeople) {
      setPeople(nextPeople);
    }

    setParishMembers((prev) => {
      const exists = prev.some((m) => m.id === resolvedMember.id);
      return exists
        ? prev.map((m) => (m.id === resolvedMember.id ? resolvedMember : m))
        : [resolvedMember, ...prev];
    });
    if (resolvedMember.uid === userAccount?.uid) {
      setOwnMembership(resolvedMember);
      if (resolvedMember.linkedStaffId) {
        setUserAccount((prev) =>
          prev ? { ...prev, linkedStaffId: resolvedMember.linkedStaffId } : prev,
        );
      }
    }
    if (userAccount) {
      try {
        await saveParishMemberDoc(resolvedMember);
      } catch {
        showToast('Đã cập nhật cục bộ, kiểm tra lại kết nối Cloud.');
        return;
      }
    }
    showToast(
      createdNewStaff
        ? `Đã duyệt ${resolvedMember.displayName} & tự động tạo hồ sơ Ban Giáo Lý!`
        : `Đã cập nhật quyền cho ${resolvedMember.displayName} (${ROLE_META[resolvedMember.role].shortLabel})!`,
    );
  };

  const handleDeleteMember = async (memberId: string) => {
    setParishMembers((prev) => prev.filter((m) => m.id !== memberId));
    if (userAccount) {
      try {
        await deleteParishMemberDoc(memberId);
      } catch {
        // ignore
      }
    }
    showToast('Đã gỡ tài khoản khỏi Giáo xứ.');
  };

  const handleSendInviteEmail = async (invite: ParishInvite) => {
    const inviterName =
      [userAccount?.saintName, userAccount?.displayName].filter(Boolean).join(' ').trim() ||
      'Ban Điều Hành';
    const res = await sendInviteEmailRequest({
      invite,
      parish: activeParish,
      classes,
      inviterName,
    });
    if (res.ok) {
      const sentAt = res.sentAt || new Date().toISOString();
      setParishInvites((prev) =>
        prev.map((item) =>
          item.id === invite.id
            ? { ...item, emailSentAt: sentAt, emailSentCount: (item.emailSentCount || 0) + 1 }
            : item,
        ),
      );
      showToast(`Đã gửi email mời kèm link truy cập tới ${invite.email}!`);
    } else {
      showToast(res.error || 'Chưa thể gửi email tự động. Hãy chia sẻ link qua Zalo.');
    }
  };

  const handleShareInvite = async (invite: ParishInvite) => {
    const shareText = buildInviteShareText(invite, activeParish, classes);
    const shareUrl = buildInviteDeepLink(invite);
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `Lời mời tham gia ${activeParish.name}`,
          text: shareText,
          url: shareUrl,
        });
        return;
      } catch (err: unknown) {
        if (err instanceof Error && err.name === 'AbortError') return;
      }
    }
    navigator.clipboard?.writeText(shareText).catch(() => {});
    showToast('Đã sao chép tin nhắn & link mời — dán vào Zalo để gửi ngay!');
  };

  const handleSaveInvite = async (invite: ParishInvite, autoSendEmail = false) => {
    setParishInvites((prev) => {
      const exists = prev.some((i) => i.id === invite.id);
      return exists ? prev.map((i) => (i.id === invite.id ? invite : i)) : [invite, ...prev];
    });
    if (userAccount) {
      try {
        await saveParishInviteDoc(invite);
      } catch {
        showToast('Không thể lưu lời mời lên Cloud lúc này.');
        return;
      }
    }
    if (autoSendEmail && invite.email) {
      await handleSendInviteEmail(invite);
    } else {
      showToast('Đã lưu lời mời phân quyền sẵn!');
    }
  };

  const handleDeleteInvite = async (inviteId: string) => {
    setParishInvites((prev) => prev.filter((i) => i.id !== inviteId));
    if (userAccount) {
      try {
        await deleteParishInviteDoc(inviteId);
      } catch {
        // ignore
      }
    }
    showToast('Đã xóa lời mời.');
  };

  const handleSaveRoleMatrix = async (nextMatrix: RolePermissionMatrix) => {
    setParishes((prev) =>
      prev.map((p) => (p.id === activeParishId ? { ...p, roleMatrix: nextMatrix } : p)),
    );
    if (userAccount) {
      try {
        await saveParishRoleMatrix(activeParishId, nextMatrix);
      } catch {
        showToast('Không thể lưu Ma trận quyền lên Cloud lúc này.');
        return;
      }
    }
    showToast('Đã lưu và áp dụng Ma trận phân quyền mới!');
  };

  const handleSwitchParish = async (nextParishId: string) => {
    if (nextParishId === activeParishId) return;
    setActiveParishId(nextParishId);
    setViewStack([]);
    if (typeof window !== 'undefined') {
      const nextUrl = buildRouteUrl(activeTab, null, window.location.search);
      window.history.replaceState(
        { __tnttNav: true, navIdx: navIdxRef.current, activeTab, viewStack: [] },
        '',
        nextUrl,
      );
    }
    setClassesDiv('ALL');
    setStudentDiv('ALL');
    setStudentGrade('ALL');
    setStudentClass('ALL');
    if (userAccount) {
      const updatedProfile: UserAccountProfile = { ...userAccount, activeParishId: nextParishId };
      setUserAccount(updatedProfile);
      saveUserAccountProfile(updatedProfile).catch(() => {});
      const fbUser = auth.currentUser;
      if (fbUser) {
        const mem = await ensureOrClaimParishMember(fbUser, nextParishId);
        setOwnMembership(mem);
        await hydrateParishWorkspace(fbUser.uid, fbUser.email, updatedProfile, nextParishId, mem);
      }
    }
    const targetName = parishes.find((p) => p.id === nextParishId)?.name || nextParishId;
    showToast(`Đã chuyển sang ${targetName}!`);
  };

  const handleCreateParish = async (draft: {
    id: string;
    name: string;
    diocese: string;
    code: string;
    logoUrl?: string;
  }) => {
    const newTenant = createDefaultParishTenant(
      draft.id,
      draft.name,
      draft.diocese,
      draft.code,
      draft.logoUrl || '',
    );
    if (userAccount) {
      try {
        await createParishTenantDoc(
          {
            id: draft.id,
            name: draft.name,
            diocese: draft.diocese,
            code: draft.code,
            ...(draft.logoUrl ? { logoUrl: draft.logoUrl } : {}),
          },
          userAccount.uid,
        );
      } catch {
        showToast('Không thể tạo Giáo xứ mới trên Cloud (chỉ SuperAdmin được phép).');
        return;
      }
    }
    setParishes((prev) => {
      const exists = prev.some((p) => p.id === newTenant.id);
      return exists ? prev.map((p) => (p.id === newTenant.id ? newTenant : p)) : [...prev, newTenant];
    });
    await handleSwitchParish(newTenant.id);
    showToast(`Đã khởi tạo ${draft.name}!`);
  };

  const handleSubmitPendingRequest = async (patch: {
    displayName: string;
    saintName: string;
    phone: string;
    requestNote: string;
  }) => {
    if (!userAccount) return;
    await updateOwnMemberRequest(activeParishId, userAccount.uid, patch);
    setOwnMembership((prev) => (prev ? { ...prev, ...patch } : prev));
    showToast('Đã gửi thông tin cho Ban Điều Hành phê duyệt!');
  };

  const handleSaveAccountProfile = async (patch: Partial<UserAccountProfile>) => {
    const prevProfile: Partial<UserAccountProfile> = userAccount ?? localAccount;
    const mergedProfile: Partial<UserAccountProfile> = { ...prevProfile, ...patch };
    const existingAssigned = Array.from(
      new Set((mergedProfile.assignedClassIds || []).filter((id) => classes.some((c) => c.id === id))),
    );
    let resolvedLinkedId = mergedProfile.linkedStaffId || '';
    let resolvedAssignedIds = existingAssigned;

    const targetStaff = findLinkedStaff(people, mergedProfile);
    const linkChanged = Boolean(
      patch.linkedStaffId !== undefined && patch.linkedStaffId !== (prevProfile.linkedStaffId || ''),
    );

    if (targetStaff) {
      resolvedLinkedId = targetStaff.id;
      const staffExistingIds = (targetStaff.assignedClasses || []).filter(
        (id) => id !== 'ALL' && classes.some((c) => c.id === id),
      );
      const hasAllFlag = (targetStaff.assignedClasses || []).includes('ALL');
      if (linkChanged) {
        resolvedAssignedIds = Array.from(new Set([...existingAssigned, ...staffExistingIds]));
      }
      const nextStaffAssigned = Array.from(
        new Set([...(hasAllFlag ? ['ALL'] : []), ...staffExistingIds, ...resolvedAssignedIds]),
      );
      const split = mergedProfile.displayName ? splitFullName(mergedProfile.displayName) : null;
      setPeople((prev) =>
        prev.map((p) => {
          if (p.id !== targetStaff.id) return p;
          return {
            ...p,
            saintName: mergedProfile.saintName ?? p.saintName,
            lastMiddleName: split ? split.lastMiddleName : p.lastMiddleName,
            firstName: split ? split.firstName : p.firstName,
            roleTitle: mergedProfile.roleTitle ?? p.roleTitle,
            phone: mergedProfile.phone ?? p.phone,
            dob: mergedProfile.dob ?? p.dob,
            address: mergedProfile.address ?? p.address,
            activeFrom: mergedProfile.activeFrom ?? p.activeFrom,
            email: mergedProfile.email ?? p.email,
            assignedClasses: nextStaffAssigned,
          };
        }),
      );
    } else if (existingAssigned.length > 0) {
      const newStaff = buildStaffFromAccount(mergedProfile, people, existingAssigned);
      setPeople((prev) => [newStaff, ...prev]);
      resolvedLinkedId = newStaff.id;
    }

    const finalPatch: Partial<UserAccountProfile> = {
      ...patch,
      linkedStaffId: resolvedLinkedId,
      assignedClassIds: resolvedAssignedIds,
    };

    if (userAccount) {
      const merged: UserAccountProfile = { ...userAccount, ...finalPatch };
      setUserAccount(merged);
      try {
        await saveUserAccountProfile(merged);
        showToast('Đã lưu và đồng bộ hồ sơ tài khoản!');
      } catch {
        showToast('Đã lưu cục bộ, sẽ đồng bộ khi kết nối ổn định.');
      }
    } else {
      setLocalAccount((prev) => ({ ...prev, ...finalPatch }));
      showToast('Đã lưu thông tin tài khoản cục bộ.');
    }
  };

  const handleSaveAssignedClasses = async (nextIds: string[]) => {
    const activeProfile = userAccount ?? localAccount;
    const dedupIds = Array.from(new Set(nextIds.filter((id) => classes.some((c) => c.id === id))));
    const existingStaff = findLinkedStaff(people, activeProfile);

    let resolvedLinkedId: string = existingStaff?.id ?? activeProfile.linkedStaffId ?? '';

    if (existingStaff) {
      const hasAllFlag = (existingStaff.assignedClasses || []).includes('ALL');
      const nextStaffClasses = hasAllFlag ? ['ALL', ...dedupIds] : dedupIds;
      setPeople((prev) =>
        prev.map((p) =>
          p.id === existingStaff.id
            ? {
                ...p,
                assignedClasses: nextStaffClasses,
                saintName: p.saintName || activeProfile.saintName || '',
                phone: p.phone || activeProfile.phone || '',
                email: p.email || activeProfile.email || '',
                roleTitle: p.roleTitle || activeProfile.roleTitle || 'Huynh Trưởng / Giáo Lý Viên',
              }
            : p,
        ),
      );
    } else if (dedupIds.length > 0) {
      const newStaff = buildStaffFromAccount(activeProfile, people, dedupIds);
      setPeople((prev) => [newStaff, ...prev]);
      resolvedLinkedId = newStaff.id;
    }

    if (userAccount) {
      const merged: UserAccountProfile = {
        ...userAccount,
        assignedClassIds: dedupIds,
        linkedStaffId: resolvedLinkedId,
      };
      setUserAccount(merged);
      try {
        await saveUserAccountProfile(merged);
      } catch {
        // ignore transient error; local state already updated
      }
    } else {
      setLocalAccount((prev) => ({
        ...prev,
        assignedClassIds: dedupIds,
        linkedStaffId: resolvedLinkedId,
      }));
    }

    showToast(
      dedupIds.length > 0
        ? `Đã lưu và đồng bộ tên bạn vào ${dedupIds.length} lớp học!`
        : 'Đã cập nhật: bỏ phân công các lớp phụ trách.',
    );
  };

  const isEmpty = scopedClasses.length === 0 && scopedPeople.length === 0;
  const studentCount = scopedPeople.filter((p) => !PERSON_TYPES[p.personType].isStaff).length;
  const staffCount = scopedPeople.length - studentCount;
  const pendingMemberCount = useMemo(
    () => parishMembers.filter((m) => m.status === 'PENDING').length,
    [parishMembers],
  );

  // Reset division filter if switching role preview hides the currently selected division
  useEffect(() => {
    if (classesDiv !== 'ALL' && visibleDivisions.length > 0 && !visibleDivisions.includes(classesDiv as StudentDivisionCode)) {
      setClassesDiv('ALL');
    }
    if (studentDiv !== 'ALL' && visibleDivisions.length > 0 && !visibleDivisions.includes(studentDiv as StudentDivisionCode)) {
      setStudentDiv('ALL');
      setStudentGrade('ALL');
      setStudentClass('ALL');
    }
  }, [classesDiv, studentDiv, visibleDivisions]);

  const isPrivilegedAdmin =
    Boolean(userAccount) &&
    !access.isPreviewing &&
    (access.isSuperAdmin || access.role === 'ADMIN');

  useContentProtection(!isPrivilegedAdmin);

  const currentAcademicYear = useMemo(
    () => resolveAcademicYear(scopedClasses, scopedPeople),
    [scopedClasses, scopedPeople],
  );

  const handleCopy = (text: string, msg: string) => {
    if (!isPrivilegedAdmin) {
      showToast('Tính năng sao chép chỉ dành cho Ban Quản trị.');
      return;
    }
    navigator.clipboard?.writeText(text).catch(() => {});
    showToast(msg);
  };

  // Demo Data / Clean Reset (includes synchronized demo attendance & preserves user's assigned classes!)
  const handleLoadDemo = () => {
    if (!access.can('manageSystemData')) {
      showToast('Chỉ Quản trị viên / SuperAdmin mới có quyền nạp dữ liệu mẫu.');
      return;
    }
    const nextClasses = DEFAULT_CLASSES.map((c) => ({ ...c }));
    const basePeople = createDemoPeople(nextClasses);
    const activeProfile = userAccount ?? localAccount;
    const rec = reconcileAccountWithRoster(activeProfile, basePeople, nextClasses);
    const nextPeople = rec.nextPeople;
    const demoCal = createDemoSchedulesAndHolidays();
    const demoAtt = createDemoAttendanceRecords(
      demoCal.schedules,
      nextPeople,
      demoCal.holidays,
      demoCal.holidayTypes,
    );
    setClasses(nextClasses);
    setPeople(nextPeople);
    setHolidayTypes(demoCal.holidayTypes);
    setHolidays(demoCal.holidays);
    setSchedules(demoCal.schedules);
    setAttendance(demoAtt);
    if (rec.changedLink) {
      persistAccountPatch({ linkedStaffId: rec.linkedStaffId });
    }
    setViewStack([]);
    if (typeof window !== 'undefined') {
      const nextUrl = buildRouteUrl(activeTab, null, window.location.search);
      window.history.replaceState(
        { __tnttNav: true, navIdx: navIdxRef.current, activeTab, viewStack: [] },
        '',
        nextUrl,
      );
    }
    setStudentDiv('NGHIA_SI');
    const sCount = nextPeople.filter((p) => !PERSON_TYPES[p.personType].isStaff).length;
    showToast(
      `Đã nạp dữ liệu mẫu: ${nextClasses.length} lớp · ${sCount} thiếu nhi · ${demoCal.schedules.length} buổi học!`,
    );
  };

  const handleClearAll = async () => {
    if (!access.can('manageSystemData')) {
      showToast('Chỉ Quản trị viên / SuperAdmin mới có quyền xóa toàn bộ dữ liệu.');
      return;
    }
    setClasses([]);
    setPeople([]);
    setSchedules([]);
    setHolidays([]);
    setAttendance([]);
    setScores([]);
    setHolidayTypes(DEFAULT_HOLIDAY_TYPES);
    setViewStack([]);
    if (typeof window !== 'undefined') {
      const nextUrl = buildRouteUrl(activeTab, null, window.location.search);
      window.history.replaceState(
        { __tnttNav: true, navIdx: navIdxRef.current, activeTab, viewStack: [] },
        '',
        nextUrl,
      );
    }
    setClassesDiv('ALL');
    setStudentDiv('ALL');
    setStudentGrade('ALL');
    setStudentClass('ALL');
    if (userAccount) {
      skipNextAutoPushRef.current = true;
      setCloudSyncing(true);
      try {
        await clearCloudWorkspace(activeParishId);
        setLastSyncedLabel(`Đã làm sạch Cloud · ${formatNowTime()}`);
      } catch {
        // ignore
      } finally {
        setCloudSyncing(false);
      }
    }
    showToast('Đã xóa sạch toàn bộ dữ liệu.');
  };

  // Full Parish JSON Backup & Restore (self-service disaster recovery)
  const handleExportBackupJson = () => {
    const payload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      parish: {
        id: activeParish.id,
        name: activeParish.name,
        diocese: activeParish.diocese,
        code: activeParish.code,
      },
      classes,
      people,
      schedules,
      holidayTypes,
      holidays,
      attendance,
      saintFeasts,
    };
    const json = JSON.stringify(payload, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sao-luu-${activeParish.id}-${toIsoDate(new Date())}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
    showToast(`Đã tải bản sao lưu (${classes.length} lớp · ${people.length} hồ sơ)!`);
  };

  const handleRestoreBackupJson = (file: File) => {
    if (!access.can('manageSystemData')) {
      showToast('Chỉ Quản trị viên / SuperAdmin mới có quyền khôi phục dữ liệu.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}')) as {
          classes?: ParishClass[];
          people?: Person[];
          schedules?: ClassScheduleSession[];
          holidayTypes?: HolidayType[];
          holidays?: HolidayEvent[];
          attendance?: AttendanceRecord[];
          saintFeasts?: SaintFeastConfig[];
        };
        if (!Array.isArray(parsed.classes) || !Array.isArray(parsed.people)) {
          showToast('File sao lưu không đúng định dạng hợp lệ.');
          return;
        }
        const nextClasses = parsed.classes;
        const nextPeople = parsed.people;
        const nextSchedules = Array.isArray(parsed.schedules) ? parsed.schedules : [];
        const nextHolidayTypes =
          Array.isArray(parsed.holidayTypes) && parsed.holidayTypes.length > 0
            ? parsed.holidayTypes
            : DEFAULT_HOLIDAY_TYPES;
        const nextHolidays = Array.isArray(parsed.holidays) ? parsed.holidays : [];
        const nextAttendance = Array.isArray(parsed.attendance) ? parsed.attendance : [];
        const nextSaintFeasts =
          Array.isArray(parsed.saintFeasts) && parsed.saintFeasts.length > 0
            ? parsed.saintFeasts
            : null;

        setDangerConfirm({
          open: true,
          title: 'Khôi phục từ file sao lưu?',
          description: `Sẽ thay thế dữ liệu hiện tại bằng ${nextClasses.length} lớp, ${nextPeople.length} hồ sơ và ${nextAttendance.length} lượt điểm danh từ file "${file.name}".`,
          confirmLabel: 'Khôi phục ngay',
          onConfirm: () => {
            setDangerConfirm((d) => ({ ...d, open: false }));
            setClasses(nextClasses);
            setPeople(nextPeople);
            setSchedules(nextSchedules);
            setHolidayTypes(nextHolidayTypes);
            setHolidays(nextHolidays);
            setAttendance(nextAttendance);
            if (nextSaintFeasts) setSaintFeasts(nextSaintFeasts);
            setViewStack([]);
            if (typeof window !== 'undefined') {
              const nextUrl = buildRouteUrl(activeTab, null, window.location.search);
              window.history.replaceState(
                { __tnttNav: true, navIdx: navIdxRef.current, activeTab, viewStack: [] },
                '',
                nextUrl,
              );
            }
            showToast(`Đã khôi phục ${nextClasses.length} lớp & ${nextPeople.length} hồ sơ!`);
          },
        });
      } catch {
        showToast('Không đọc được file JSON sao lưu.');
      }
    };
    reader.readAsText(file);
  };

  // Attendance mutations (synchronized across Schedule, Class Detail, and Profile!)
  const handleSetAttendanceStatus = useCallback(
    (sessionId: string, person: Person, status: AttendanceStatus | null) => {
      const recId = `${sessionId}__${person.id}`;
      setAttendance((prev) => {
        if (!status) return prev.filter((r) => r.id !== recId);
        const nowTime = formatNowTime();
        const existing = prev.find((r) => r.id === recId);
        const nextRec: AttendanceRecord = {
          id: recId,
          sessionId,
          personId: person.id,
          classId: person.classId,
          status,
          method: existing?.method === 'QR' && status === 'PRESENT' ? 'QR' : 'MANUAL',
          checkedAt: status === 'PRESENT' ? existing?.checkedAt || nowTime : '',
          note: existing?.note || '',
        };
        if (existing) return prev.map((r) => (r.id === recId ? nextRec : r));
        return [nextRec, ...prev];
      });
    },
    [],
  );

  const handleCommitQrScans = useCallback(
    (sessionId: string, items: StagedScanItem[]) => {
      if (items.length === 0) return;
      setAttendance((prev) => {
        const map = new Map(prev.map((r) => [r.id, r]));
        items.forEach(({ person, status, scannedAt }) => {
          const recId = `${sessionId}__${person.id}`;
          const existing = map.get(recId);
          map.set(recId, {
            id: recId,
            sessionId,
            personId: person.id,
            classId: person.classId,
            status,
            method: 'QR',
            checkedAt: scannedAt || existing?.checkedAt || formatNowTime(),
            note: existing?.note || '',
          });
        });
        return Array.from(map.values());
      });
      showToast(`Đã lưu điểm danh cho ${items.length} thiếu nhi!`);
    },
    [showToast],
  );

  const handleRecordQrScan = useCallback(
    (
      sessionId: string,
      targetClassId: string | null,
      person: Person,
      options?: { status: 'PRESENT' | 'EXCUSED'; strictClass: boolean },
    ) => {
      const recId = `${sessionId}__${person.id}`;
      const existing = attendance.find((r) => r.id === recId);
      const checkedAt = formatNowTime();
      const targetStatus: AttendanceStatus = options?.status ?? 'PRESENT';
      const wrongClass =
        targetClassId && person.classId !== targetClassId
          ? classes.find((c) => c.id === person.classId)?.name || 'Chưa xếp lớp'
          : undefined;

      if (options?.strictClass && wrongClass) {
        return {
          alreadyChecked: false,
          wrongClass,
          blockedWrongClass: true,
          checkedAt,
        };
      }

      if (existing && existing.status === targetStatus) {
        return {
          alreadyChecked: true,
          wrongClass,
          checkedAt: existing.checkedAt || checkedAt,
        };
      }

      const nextRec: AttendanceRecord = {
        id: recId,
        sessionId,
        personId: person.id,
        classId: person.classId,
        status: targetStatus,
        method: 'QR',
        checkedAt,
        note: existing?.note || '',
      };
      setAttendance((prev) => {
        const exists = prev.some((r) => r.id === recId);
        return exists ? prev.map((r) => (r.id === recId ? nextRec : r)) : [nextRec, ...prev];
      });
      return { alreadyChecked: false, wrongClass, checkedAt };
    },
    [attendance, classes],
  );

  const handleMarkAllPresent = (sessionId: string, list: Person[]) => {
    const nowTime = formatNowTime();
    setAttendance((prev) => {
      const map = new Map(prev.map((r) => [r.id, r]));
      list.forEach((p) => {
        const recId = `${sessionId}__${p.id}`;
        const existing = map.get(recId);
        if (!existing || existing.status !== 'PRESENT') {
          map.set(recId, {
            id: recId,
            sessionId,
            personId: p.id,
            classId: p.classId,
            status: 'PRESENT',
            method: existing?.method || 'MANUAL',
            checkedAt: existing?.checkedAt || nowTime,
            note: existing?.note || '',
          });
        }
      });
      return Array.from(map.values());
    });
    showToast(`Đã đánh dấu Có mặt cho ${list.length} thiếu nhi!`);
  };

  const handleClearSessionAttendance = (sessionId: string, list: Person[]) => {
    const targetIds = new Set(list.map((p) => `${sessionId}__${p.id}`));
    setAttendance((prev) => prev.filter((r) => !targetIds.has(r.id)));
    showToast('Đã đặt lại điểm danh của buổi này.');
  };

  const handleSaveScoreSheet = useCallback((updated: ClassScoreSheet) => {
    const stamped: ClassScoreSheet = {
      ...updated,
      updatedAt: new Date().toISOString(),
    };
    setScores((prev) => {
      const idx = prev.findIndex((s) => s.id === stamped.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = stamped;
        return next;
      }
      return [...prev, stamped];
    });
  }, []);

  // Navigation stack helpers synced with browser URL & History API
  const currentSubView: SubView = viewStack.length > 0 ? viewStack[viewStack.length - 1] : null;
  const viewStackRef = useRef(viewStack);
  viewStackRef.current = viewStack;
  const activeTabRef = useRef(activeTab);
  activeTabRef.current = activeTab;

  const syncHistory = useCallback(
    (nextTab: AppTab, nextStack: ActiveSubView[], mode: 'push' | 'replace') => {
      if (typeof window === 'undefined') return;
      const top = nextStack.length > 0 ? nextStack[nextStack.length - 1] : null;
      const nextUrl = buildRouteUrl(nextTab, top, window.location.search);
      const currentFull = `${window.location.pathname}${window.location.search}`;
      if (mode === 'push' && nextUrl !== currentFull) {
        navIdxRef.current += 1;
        const state: HistoryNavState = {
          __tnttNav: true,
          navIdx: navIdxRef.current,
          activeTab: nextTab,
          viewStack: nextStack,
        };
        window.history.pushState(state, '', nextUrl);
      } else {
        const state: HistoryNavState = {
          __tnttNav: true,
          navIdx: navIdxRef.current,
          activeTab: nextTab,
          viewStack: nextStack,
        };
        window.history.replaceState(state, '', nextUrl);
      }
    },
    [],
  );

  // Normalize initial history entry and listen to browser Back / Forward (popstate)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    syncHistory(activeTabRef.current, viewStackRef.current, 'replace');

    const handlePopState = (event: PopStateEvent) => {
      let nextTab: AppTab;
      let nextStack: ActiveSubView[];
      if (isHistoryNavState(event.state)) {
        navIdxRef.current = typeof event.state.navIdx === 'number' ? event.state.navIdx : 0;
        nextTab = event.state.activeTab;
        nextStack = event.state.viewStack;
      } else {
        const parsed = parseRouteFromLocation(
          window.location.pathname,
          window.location.search,
          false,
        );
        navIdxRef.current = 0;
        nextTab = parsed.activeTab;
        nextStack = parsed.viewStack;
      }
      activeTabRef.current = nextTab;
      viewStackRef.current = nextStack;
      setActiveTab(nextTab);
      setViewStack(nextStack);

      const targetY =
        nextStack.length > 0
          ? nextStack[nextStack.length - 1].scrollY ?? 0
          : mainTabScrollRef.current[nextTab] ?? 0;
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          window.scrollTo({ top: targetY, behavior: 'auto' });
        });
      });
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [syncHistory]);

  // Keep browser tab title synced with current route
  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.title = getDocumentTitleForRoute(activeTab, currentSubView, classes, people);
  }, [activeTab, currentSubView, classes, people]);

  const selectMainTab = useCallback(
    (tab: AppTab) => {
      if (viewStackRef.current.length === 0) {
        mainTabScrollRef.current[activeTabRef.current] = window.scrollY;
      }
      const nextStack: ActiveSubView[] = [];
      activeTabRef.current = tab;
      viewStackRef.current = nextStack;
      setActiveTab(tab);
      setViewStack(nextStack);
      syncHistory(tab, nextStack, 'push');
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [syncHistory],
  );

  const pushSubView = useCallback(
    (view: ActiveSubView) => {
      const currentY = window.scrollY;
      const prev = viewStackRef.current;
      let nextStack: ActiveSubView[];
      let isSameTarget = false;

      if (prev.length === 0) {
        mainTabScrollRef.current[activeTabRef.current] = currentY;
        nextStack = [{ ...view, scrollY: 0 }];
      } else {
        const top = prev[prev.length - 1];
        isSameTarget =
          top.type === view.type &&
          (top.type !== 'profile' || (view.type === 'profile' && top.personId === view.personId)) &&
          (top.type !== 'classDetail' ||
            (view.type === 'classDetail' && top.classId === view.classId)) &&
          (top.type !== 'attendanceSession' ||
            (view.type === 'attendanceSession' &&
              top.sessionId === view.sessionId &&
              (top.classId ?? null) === (view.classId ?? null)));
        if (isSameTarget) {
          if (view.type === 'profile' && view.initialTab && top.type === 'profile') {
            nextStack = [...prev];
            nextStack[nextStack.length - 1] = { ...top, initialTab: view.initialTab };
          } else {
            return;
          }
        } else {
          const updatedPrev = [...prev];
          updatedPrev[updatedPrev.length - 1] = { ...top, scrollY: currentY };
          // Persist scrollY of previous entry in history state before pushing
          syncHistory(activeTabRef.current, updatedPrev, 'replace');
          nextStack = [...updatedPrev, { ...view, scrollY: 0 }];
        }
      }

      viewStackRef.current = nextStack;
      setViewStack(nextStack);
      syncHistory(activeTabRef.current, nextStack, isSameTarget ? 'replace' : 'push');
      if (view.type === 'classDetail') setClassSearch('');
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [syncHistory],
  );

  const popSubView = useCallback(() => {
    const stack = viewStackRef.current;
    if (stack.length === 0) return;
    if (typeof window !== 'undefined' && navIdxRef.current > 0) {
      window.history.back();
      return;
    }
    const targetY =
      stack.length > 1
        ? stack[stack.length - 2].scrollY ?? 0
        : mainTabScrollRef.current[activeTabRef.current] ?? 0;
    const nextStack = stack.slice(0, -1);
    viewStackRef.current = nextStack;
    setViewStack(nextStack);
    syncHistory(activeTabRef.current, nextStack, 'replace');
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        window.scrollTo({ top: targetY, behavior: 'auto' });
      });
    });
  }, [syncHistory]);

  const updateTopSubView = useCallback(
    (patch: Record<string, unknown>) => {
      const prev = viewStackRef.current;
      if (prev.length === 0) return;
      const next = [...prev];
      next[next.length - 1] = { ...next[next.length - 1], ...patch } as ActiveSubView;
      viewStackRef.current = next;
      setViewStack(next);
      syncHistory(activeTabRef.current, next, 'replace');
    },
    [syncHistory],
  );

  const handleSwitchProfilePerson = useCallback(
    (personId: string, keepTab: ProfileTabKey) => {
      const prev = viewStackRef.current;
      const next: ActiveSubView[] =
        prev.length === 0
          ? [{ type: 'profile', personId, initialTab: keepTab, scrollY: 0 }]
          : [
              ...prev.slice(0, -1),
              {
                type: 'profile',
                personId,
                initialTab: keepTab,
                scrollY: 0,
              },
            ];
      viewStackRef.current = next;
      setViewStack(next);
      syncHistory(activeTabRef.current, next, 'replace');
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [syncHistory],
  );

  const openClassDetail = (cid: string) => pushSubView({ type: 'classDetail', classId: cid });
  const openProfile = (pid: string, initialTab?: ProfileTabKey) =>
    pushSubView({ type: 'profile', personId: pid, initialTab });
  const openAttendanceSession = (sessionId: string, classId: string | null = null) =>
    pushSubView({ type: 'attendanceSession', sessionId, classId });
  const openScannerForSession = (sessionId: string, classId: string | null = null) => {
    const targetSession = schedules.find((s) => s.id === sessionId);
    if (targetSession && targetSession.date > toIsoDate(new Date())) {
      showToast('Buổi trong tương lai chưa mở quét QR — bạn chỉ có thể ghi nhận xin phép trước.');
      return;
    }
    setScannerState({ open: true, sessionId, classId });
  };
  const openStaff = () => pushSubView({ type: 'staff' });
  const openHolidays = () => pushSubView({ type: 'holidays' });
  const openSaints = () => pushSubView({ type: 'saints' });
  const openSettings = () => pushSubView({ type: 'settings' });

  // Edge swipe-right from left edge to go back (disabled when any BottomSheet is open)
  const anySheetOpen =
    personFormState.open ||
    classFormState.open ||
    sessionFormState.open ||
    holidayTypeFormState.open ||
    holidayEventFormState.open ||
    scannerState.open ||
    importOpen ||
    yearEndState.open ||
    Boolean(addStudentsClassId) ||
    filterOpen ||
    Boolean(exportClassId) ||
    Boolean(qrBatchClassId) ||
    Boolean(shareClassId) ||
    Boolean(qrPersonId) ||
    moreMenuState.open ||
    Boolean(infoKey) ||
    notificationsOpen ||
    navHistoryOpen ||
    dangerConfirm.open;

  const jumpToStackDepth = useCallback(
    (depth: number) => {
      const stack = viewStackRef.current;
      const clamped = depth <= 0 ? 0 : Math.min(depth, stack.length);
      const stepsBack = stack.length - clamped;
      if (stepsBack <= 0) return;

      if (typeof window !== 'undefined' && navIdxRef.current >= stepsBack) {
        window.history.go(-stepsBack);
        return;
      }

      const nextStack = clamped === 0 ? [] : stack.slice(0, clamped);
      const targetY =
        clamped === 0
          ? mainTabScrollRef.current[activeTabRef.current] ?? 0
          : stack[clamped - 1]?.scrollY ?? 0;
      viewStackRef.current = nextStack;
      setViewStack(nextStack);
      syncHistory(activeTabRef.current, nextStack, 'replace');
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          window.scrollTo({ top: targetY, behavior: 'auto' });
        });
      });
    },
    [syncHistory],
  );

  const [suppressEnterAnim, setSuppressEnterAnim] = useState(false);

  const popSubViewFromSwipe = useCallback(() => {
    setSuppressEnterAnim(true);
    popSubView();
    window.setTimeout(() => setSuppressEnterAnim(false), 450);
  }, [popSubView]);

  // Both iOS Safari and iOS Add-to-Home-Screen Standalone PWAs run WebKit with native left-edge
  // history swipe-back when pushState entries exist; disable custom JS edge swipe on iOS whenever
  // browser history can go back natively to prevent double-layer ghost overlap.
  const isIosDevice = useMemo(() => {
    if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
    const ua = navigator.userAgent;
    return (
      /iPad|iPhone|iPod/.test(ua) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
    );
  }, []);

  const swipe = useEdgeSwipeBack({
    enabled:
      viewStack.length > 0 &&
      !anySheetOpen &&
      !(isIosDevice && navIdxRef.current > 0),
    onBack: popSubViewFromSwipe,
  });

  const [tabSlideDir, setTabSlideDir] = useState<'none' | 'next' | 'prev'>('none');
  const tabSlideTimerRef = useRef<number | null>(null);

  useMainTabSwipe({
    enabled: viewStack.length === 0 && !anySheetOpen,
    activeTab,
    onChangeTab: (nextTab, dir) => {
      mainTabScrollRef.current[activeTabRef.current] = window.scrollY;
      setTabSlideDir(dir);
      activeTabRef.current = nextTab;
      setActiveTab(nextTab);
      syncHistory(nextTab, [], 'push');
      window.scrollTo({ top: 0, behavior: 'auto' });
      if (tabSlideTimerRef.current) window.clearTimeout(tabSlideTimerRef.current);
      tabSlideTimerRef.current = window.setTimeout(() => setTabSlideDir('none'), 340);
    },
  });

  // CRUD: People
  const handleSavePerson = (
    draft: Omit<Person, 'id' | 'userId' | 'memberCode'>,
    existingId: string | null,
  ) => {
    const activeProfile = userAccount ?? localAccount;
    const activeStaff = findLinkedStaff(people, activeProfile);
    const nowIso = new Date().toISOString();

    if (existingId) {
      setPeople((prev) =>
        prev.map((p) =>
          p.id === existingId
            ? {
                ...p,
                ...draft,
                id: p.id,
                userId: p.userId,
                memberCode: p.memberCode,
                createdAt: p.createdAt || nowIso,
                updatedAt: nowIso,
              }
            : p,
        ),
      );
      // 2-way sync back to Account if user edited their own linked Ban Giao Ly profile
      if (activeStaff && activeStaff.id === existingId && PERSON_TYPES[draft.personType].isStaff) {
        const nextAssigned = (draft.assignedClasses || []).filter((id) => id !== 'ALL');
        persistAccountPatch({
          assignedClassIds: nextAssigned,
          saintName: draft.saintName || activeProfile.saintName || '',
          displayName: getFullName(draft) || activeProfile.displayName || '',
          roleTitle: draft.roleTitle || activeProfile.roleTitle || '',
          phone: draft.phone || activeProfile.phone || '',
        });
      }
      setPersonFormState((s) => ({ ...s, open: false }));
      openProfile(existingId);
      showToast('Đã lưu cập nhật hồ sơ!');
    } else {
      const uid = generateNextUserId(draft.personType, people);
      const created: Person = {
        ...draft,
        id: uid,
        userId: uid,
        memberCode: uid,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      setPeople((prev) => [created, ...prev]);
      setPersonFormState((s) => ({ ...s, open: false }));
      openProfile(created.id);
      showToast('Đã tạo hồ sơ mới!');
    }
  };

  const handleDeletePerson = (id: string) => {
    const target = people.find((p) => p.id === id);
    if (!target) return;
    setPeople((prev) => prev.filter((p) => p.id !== id));
    const activeProfile = userAccount ?? localAccount;
    if (activeProfile.linkedStaffId === id) {
      persistAccountPatch({ linkedStaffId: '' });
    }
    popSubView();
    showToast(`Đã xóa hồ sơ ${getFullName(target)}.`);
  };

  // CRUD: Classes
  const handleSaveClass = (
    draft: Omit<ParishClass, 'id'>,
    staffIds: string[],
    existingId: string | null,
  ) => {
    const clsId = existingId || `cls-${Date.now()}`;
    if (existingId) {
      setClasses((prev) => prev.map((c) => (c.id === existingId ? { ...c, ...draft } : c)));
    } else {
      setClasses((prev) => [...prev, { id: clsId, ...draft }]);
    }

    const staffSet = new Set(staffIds);
    setPeople((prev) =>
      prev.map((p) => {
        if (!PERSON_TYPES[p.personType].isStaff && p.classId === clsId) {
          return { ...p, division: draft.division };
        }
        if (PERSON_TYPES[p.personType].isStaff && !(p.assignedClasses || []).includes('ALL')) {
          const set = new Set(p.assignedClasses || []);
          if (staffSet.has(p.id)) set.add(clsId);
          else set.delete(clsId);
          return { ...p, assignedClasses: Array.from(set) };
        }
        return p;
      }),
    );

    // 2-way sync back to Account if current user's linked staff record was added/removed from this class
    const activeProfile = userAccount ?? localAccount;
    const activeStaff = findLinkedStaff(people, activeProfile);
    if (activeStaff && !(activeStaff.assignedClasses || []).includes('ALL')) {
      const nextSet = new Set(activeProfile.assignedClassIds || []);
      if (staffSet.has(activeStaff.id)) nextSet.add(clsId);
      else nextSet.delete(clsId);
      const nextArr = Array.from(nextSet);
      const prevArr = activeProfile.assignedClassIds || [];
      if (nextArr.length !== prevArr.length || nextArr.some((id) => !prevArr.includes(id))) {
        persistAccountPatch({ assignedClassIds: nextArr, linkedStaffId: activeStaff.id });
      }
    }

    setClassFormState({ open: false, existing: null });
    if (!existingId) {
      setClassesDiv(draft.division);
      openClassDetail(clsId);
      showToast(`Đã tạo lớp ${draft.name}!`);
    } else {
      showToast(`Đã cập nhật lớp ${draft.name}!`);
    }
  };

  const handleDeleteClass = (cid: string, transferToClassId: string | null) => {
    const cls = classes.find((c) => c.id === cid);
    if (!cls) return;
    const targetCls = transferToClassId ? classes.find((c) => c.id === transferToClassId) : null;

    setPeople((prev) =>
      prev.map((p) => {
        if (!PERSON_TYPES[p.personType].isStaff && p.classId === cid) {
          return targetCls
            ? { ...p, classId: targetCls.id, division: targetCls.division }
            : { ...p, classId: null };
        }
        if (PERSON_TYPES[p.personType].isStaff && Array.isArray(p.assignedClasses)) {
          return { ...p, assignedClasses: p.assignedClasses.filter((id) => id !== cid) };
        }
        return p;
      }),
    );
    const activeProfile = userAccount ?? localAccount;
    if ((activeProfile.assignedClassIds || []).includes(cid)) {
      persistAccountPatch({
        assignedClassIds: (activeProfile.assignedClassIds || []).filter((id) => id !== cid),
      });
    }
    setClasses((prev) => prev.filter((c) => c.id !== cid));
    setClassFormState({ open: false, existing: null });
    popSubView();
    showToast(`Đã xóa lớp ${cls.name}.`);
  };

  // CRUD: Schedule Sessions (supports single or weekly recurring generation)
  const handleSaveSession = (
    draft: Omit<ClassScheduleSession, 'id'>,
    existingId: string | null,
    repeat?: { enabled: boolean; weeks: number },
  ) => {
    if (existingId) {
      setSchedules((prev) => prev.map((s) => (s.id === existingId ? { ...draft, id: existingId } : s)));
      showToast('Đã cập nhật buổi học!');
    } else if (repeat?.enabled && repeat.weeks > 1) {
      const [y, m, d] = draft.date.split('-').map(Number);
      const startDt = new Date(y, (m || 1) - 1, d || 1);
      const groupId = `rec-${Date.now()}`;
      const batch: ClassScheduleSession[] = [];
      let skipped = 0;

      for (let i = 0; i < repeat.weeks; i++) {
        const dt = new Date(startDt);
        dt.setDate(startDt.getDate() + i * 7);
        const iso = toIsoDate(dt);
        const duplicate = schedules.some(
          (s) =>
            s.date === iso &&
            s.sessionType === draft.sessionType &&
            s.title.trim().toLowerCase() === draft.title.trim().toLowerCase(),
        );
        if (duplicate) {
          skipped++;
          continue;
        }
        batch.push({
          ...draft,
          date: iso,
          id: `sch-${Date.now()}-${i}`,
          recurrenceGroupId: groupId,
        });
      }

      if (batch.length > 0) {
        setSchedules((prev) => [...prev, ...batch]);
      }
      showToast(
        batch.length > 0
          ? `Đã tạo nhanh ${batch.length} buổi lặp hàng tuần${skipped ? ` (bỏ qua ${skipped} buổi trùng)` : ''}!`
          : 'Các buổi học trong chuỗi lặp này đã tồn tại sẵn.',
      );
    } else {
      const created: ClassScheduleSession = { ...draft, id: `sch-${Date.now()}` };
      setSchedules((prev) => [...prev, created]);
      showToast('Đã thêm buổi học mới!');
    }
    setSessionFormState({ open: false, existing: null });
  };

  const openMarkSessionAsHoliday = (
    session: ClassScheduleSession,
    fromSessionSheet = false,
  ) => {
    setSessionFormState({ open: false, existing: null });
    setHolidayEventFormState({
      open: true,
      existing: null,
      preset: {
        date: session.date,
        scope: session.scope,
        classIds: session.classIds,
        title: `Nghỉ lễ / Nghỉ học (${session.title})`,
      },
      returnToSession: fromSessionSheet ? session : null,
    });
  };

  const openMarkDateAsHoliday = (isoDate: string) => {
    setHolidayEventFormState({
      open: true,
      existing: null,
      preset: { date: isoDate, scope: 'ALL', classIds: [] },
    });
  };

  const handleDeleteSession = (id: string) => {
    setSchedules((prev) => prev.filter((s) => s.id !== id));
    setSessionFormState({ open: false, existing: null });
    showToast('Đã xóa buổi học.');
  };

  const handleQuickGenerateSundays = () => {
    const now = new Date();
    const base = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const diff = base.getDay() === 0 ? 0 : 7 - base.getDay();
    const firstSun = new Date(base);
    firstSun.setDate(base.getDate() + diff);

    const newSessions: ClassScheduleSession[] = [];
    for (let i = 0; i < 4; i++) {
      const d = new Date(firstSun);
      d.setDate(firstSun.getDate() + i * 7);
      const iso = toIsoDate(d);
      const massId = `sch-sun-mass-${iso}`;
      const catId = `sch-sun-cat-${iso}`;
      if (!schedules.some((s) => s.id === massId || (s.date === iso && s.sessionType === 'SUNDAY_MASS'))) {
        newSessions.push({
          id: massId,
          title: 'Thánh lễ Thiếu Nhi Chúa Nhật',
          date: iso,
          startTime: '07:30',
          endTime: '08:30',
          sessionType: 'SUNDAY_MASS',
          scope: 'ALL',
          classIds: [],
          note: 'Tập trung sân nhà thờ lúc 07:15 · Đồng phục khăn TNTT',
        });
      }
      if (!schedules.some((s) => s.id === catId || (s.date === iso && s.sessionType === 'CATECHISM'))) {
        newSessions.push({
          id: catId,
          title: 'Giáo lý Chúa Nhật',
          date: iso,
          startTime: '08:45',
          endTime: '10:00',
          sessionType: 'CATECHISM',
          scope: 'ALL',
          classIds: [],
          note: 'Học giáo lý tại các phòng Nhà Mục Vụ',
        });
      }
    }
    if (newSessions.length === 0) {
      showToast('Lịch 4 Chúa Nhật sắp tới đã có đầy đủ.');
      return;
    }
    setSchedules((prev) => [...prev, ...newSessions]);
    showToast(`Đã tạo nhanh ${newSessions.length} buổi Lễ & Giáo lý cho 4 Chúa Nhật tới!`);
  };

  // CRUD: Holiday Types
  const handleSaveHolidayType = (draft: Omit<HolidayType, 'id'>, existingId: string | null) => {
    if (existingId) {
      setHolidayTypes((prev) =>
        prev.map((t) => (t.id === existingId ? { ...draft, id: existingId } : t)),
      );
      showToast('Đã cập nhật loại ngày nghỉ!');
    } else {
      setHolidayTypes((prev) => [...prev, { ...draft, id: `ht-${Date.now()}` }]);
      showToast('Đã tạo loại ngày nghỉ mới!');
    }
    setHolidayTypeFormState({ open: false, existing: null });
  };

  const handleDeleteHolidayType = (id: string) => {
    setHolidayTypes((prev) => prev.filter((t) => t.id !== id));
    setHolidayTypeFormState({ open: false, existing: null });
    showToast('Đã xóa loại ngày nghỉ.');
  };

  // CRUD: Holiday Events
  const handleSaveHolidayEvent = (draft: Omit<HolidayEvent, 'id'>, existingId: string | null) => {
    const affectedCount = schedules.filter((s) => {
      if (s.date < draft.startDate || s.date > draft.endDate) return false;
      if (draft.scope === 'ALL' || s.scope === 'ALL') return true;
      return s.classIds.some((cid) => draft.classIds.includes(cid));
    }).length;

    if (existingId) {
      setHolidays((prev) =>
        prev.map((h) => (h.id === existingId ? { ...draft, id: existingId } : h)),
      );
      showToast(
        affectedCount > 0 && draft.skipAttendance
          ? `Đã cập nhật ngày nghỉ — ${affectedCount} buổi học trùng ngày được miễn điểm danh.`
          : 'Đã cập nhật ngày nghỉ!',
      );
    } else {
      setHolidays((prev) => [...prev, { ...draft, id: `hol-${Date.now()}` }]);
      showToast(
        affectedCount > 0 && draft.skipAttendance
          ? `Đã lưu ngày nghỉ — ${affectedCount} buổi học trùng ngày tự động chuyển sang Miễn điểm danh!`
          : 'Đã thêm ngày nghỉ — các buổi học trùng ngày sẽ tự động miễn điểm danh!',
      );
    }
    setHolidayEventFormState({ open: false, existing: null, preset: null });
  };

  const handleDeleteHolidayEvent = (id: string) => {
    setHolidays((prev) => prev.filter((h) => h.id !== id));
    setHolidayEventFormState({ open: false, existing: null, preset: null });
    showToast('Đã xóa ngày nghỉ.');
  };

  // Add existing students to class
  const handleConfirmAddStudents = (cid: string, studentIds: string[]) => {
    const cls = classes.find((c) => c.id === cid);
    if (!cls || !studentIds.length) return;
    const idSet = new Set(studentIds);
    setPeople((prev) =>
      prev.map((p) => {
        if (!idSet.has(p.id)) return p;
        const oldCls = classes.find((c) => c.id === p.classId);
        return {
          ...p,
          previousClass: oldCls && !p.previousClass ? oldCls.name : p.previousClass,
          classId: cls.id,
          division: cls.division,
        };
      }),
    );
    setAddStudentsClassId(null);
    showToast(`Đã thêm ${studentIds.length} thiếu nhi vào lớp ${cls.name}!`);
  };

  // Year-End Promotion / Retention
  const handleYearEndSubmit = (payload: {
    selectedIds: string[];
    outcome: YearEndOutcome;
    nextClassId: string;
    reason: string;
    applyMoveNow: boolean;
  }) => {
    const { selectedIds, outcome, nextClassId, reason, applyMoveNow } = payload;
    const nextClsObj =
      nextClassId === 'GRADUATED' ? null : classes.find((c) => c.id === nextClassId) ?? null;
    const nextClassName =
      nextClassId === 'GRADUATED' ? 'Hoàn tất Hiệp Sĩ / Dự Trưởng' : nextClsObj?.name || '—';
    const todayStr = new Date().toLocaleDateString('vi-VN');
    const idSet = new Set(selectedIds);

    setPeople((prev) =>
      prev.map((p) => {
        if (!idSet.has(p.id)) return p;
        const oldCls = classes.find((c) => c.id === p.classId);
        const decision = {
          year: '2026–2027',
          outcome,
          nextClassId,
          nextClassName,
          reason,
          decidedAt: todayStr,
        };
        if (!applyMoveNow) {
          return { ...p, yearEndDecision: decision };
        }
        const historyEntry = {
          year: '2026–2027',
          className: oldCls?.name || '—',
          outcome,
          reason,
          nextClassName,
        };
        return {
          ...p,
          yearEndDecision: decision,
          classHistory: [historyEntry, ...(p.classHistory || [])],
          previousClass: oldCls ? oldCls.name : p.previousClass,
          classId: nextClsObj ? nextClsObj.id : p.classId,
          division: nextClsObj ? nextClsObj.division : p.division,
          status: nextClsObj
            ? outcome === 'PROMOTED'
              ? 'Đã lên lớp'
              : 'Học lại'
            : nextClassId === 'GRADUATED'
              ? 'Hoàn tất Hiệp Sĩ'
              : p.status,
        };
      }),
    );

    setYearEndState({ open: false, classId: null, singlePersonId: null });
    const label =
      outcome === 'PROMOTED' ? `Lên lớp → ${nextClassName}` : `Ở lại (${nextClassName})`;
    showToast(`Đã ghi nhận "${label}" cho ${selectedIds.length} thiếu nhi!`);
  };

  // Shared single-class import reducer (used by both single and multi-sheet batch import)
  const applySingleImportToState = (
    baseClasses: ParishClass[],
    basePeople: Person[],
    data: EnrichedImportData,
    config: {
      targetClassId: string;
      className: string;
      division: StudentDivisionCode;
      gradeId: string;
      short: string;
      room: string;
      academicYear?: string;
    },
    batchSuffix = '',
  ): {
    nextClasses: ParishClass[];
    nextPeople: Person[];
    resolvedClass: ParishClass | null;
    added: number;
    updated: number;
  } => {
    const nowIso = new Date().toISOString();
    const importYear = (config.academicYear || '2025-2026').trim();
    let targetCls: ParishClass | undefined;
    let nextClasses = [...baseClasses];

    if (config.targetClassId === 'NEW') {
      const targetNameNorm = (config.className.trim() || data.className).toLowerCase();
      const existingByName = nextClasses.find((c) => c.name.toLowerCase() === targetNameNorm);
      if (existingByName) {
        targetCls = { ...existingByName, academicYear: importYear };
        nextClasses = nextClasses.map((c) => (c.id === existingByName.id ? targetCls! : c));
      } else {
        targetCls = {
          id: `cls-${Date.now()}${batchSuffix}`,
          gradeId: config.gradeId,
          division: config.division,
          name: config.className.trim() || data.className,
          short: (config.short.trim() || data.short || 'NEW').toUpperCase(),
          room: config.room.trim() || 'Nhà Mục Vụ',
          academicYear: importYear,
        };
        nextClasses = [...nextClasses, targetCls];
      }
    } else {
      const found = nextClasses.find((c) => c.id === config.targetClassId);
      if (found) {
        targetCls = { ...found, academicYear: importYear };
        nextClasses = nextClasses.map((c) => (c.id === found.id ? targetCls! : c));
      }
    }
    if (!targetCls) {
      return { nextClasses, nextPeople: basePeople, resolvedClass: null, added: 0, updated: 0 };
    }
    const resolvedClass = targetCls;
    const nextPeople: Person[] = basePeople.map((p) => ({ ...p }));

    data.staffPreview.forEach((st) => {
      const fullNorm = `${st.lastMiddleName} ${st.firstName}`.trim().toLowerCase();
      const existing =
        (st.matchedUserId ? nextPeople.find((p) => p.userId === st.matchedUserId) : null) ||
        nextPeople.find(
          (p) =>
            PERSON_TYPES[p.personType].isStaff &&
            `${p.lastMiddleName} ${p.firstName}`.trim().toLowerCase() === fullNorm,
        );
      if (existing) {
        const list = existing.assignedClasses ? [...existing.assignedClasses] : [];
        if (!list.includes(resolvedClass.id) && !list.includes('ALL')) list.push(resolvedClass.id);
        existing.assignedClasses = list;
        existing.academicYear = importYear;
        existing.updatedAt = nowIso;
        if (!existing.createdAt) existing.createdAt = nowIso;
        existing.importSource = data.sourceFile;
      } else {
        const uid = generateNextUserId(st.personType, nextPeople);
        const isClergy = ['PRIEST', 'RELIGIOUS_SISTER', 'SEMINARIAN'].includes(st.personType);
        nextPeople.push({
          id: uid,
          userId: uid,
          memberCode: uid,
          personType: st.personType,
          division: isClergy ? 'CLERGY' : 'HUYNH_TRUONG',
          classId: null,
          saintName: st.saintName,
          lastMiddleName: st.lastMiddleName,
          firstName: st.firstName,
          gender: st.personType === 'RELIGIOUS_SISTER' || /^ch[ịi]/i.test(st.raw) ? 'Nữ' : 'Nam',
          dob: '',
          birthPlace: '',
          phone: '',
          email: '',
          address: '',
          roleTitle: `GLV Phụ trách lớp ${resolvedClass.name}`,
          assignedClasses: [resolvedClass.id],
          activeFrom: importYear.split('-')[0] || '2025',
          activeTo: '',
          isCurrentActive: true,
          status: 'Đang phục vụ',
          academicYear: importYear,
          createdAt: nowIso,
          updatedAt: nowIso,
          importSource: data.sourceFile,
          sacraments: {
            baptism: { date: '', parish: '' },
            firstCommunion: { date: '', parish: '' },
            confirmation: { date: '', parish: '' },
          },
          notes: `Tự động nhập từ ${data.sourceFile}.`,
        });
      }
    });

    let added = 0;
    let updated = 0;
    data.studentPreview.forEach((s) => {
      const existing = s.matchedUserId
        ? nextPeople.find((p) => p.userId === s.matchedUserId)
        : null;
      if (existing) {
        existing.classId = resolvedClass.id;
        existing.division = resolvedClass.division;
        existing.academicYear = importYear;
        existing.updatedAt = nowIso;
        if (!existing.createdAt) existing.createdAt = nowIso;
        existing.importSource = data.sourceFile;
        if (s.saintName && !existing.saintName) existing.saintName = s.saintName;
        if (s.dob && !existing.dob) existing.dob = s.dob;
        if (s.birthPlace && !existing.birthPlace) existing.birthPlace = s.birthPlace;
        if (s.address && !existing.address) existing.address = s.address;
        if (s.previousClass && !existing.previousClass) existing.previousClass = s.previousClass;
        if (s.guardians) {
          const g = existing.guardians
            ? { ...existing.guardians }
            : { father: '', mother: '', phones: [] };
          if (s.guardians.father && !g.father) g.father = s.guardians.father;
          if (s.guardians.mother && !g.mother) g.mother = s.guardians.mother;
          if (s.guardians.phones?.length && !g.phones?.length) g.phones = s.guardians.phones;
          existing.guardians = g;
        }
        if (s.sacraments) {
          existing.sacraments = {
            baptism: existing.sacraments.baptism.date
              ? existing.sacraments.baptism
              : s.sacraments.baptism,
            firstCommunion: existing.sacraments.firstCommunion.date
              ? existing.sacraments.firstCommunion
              : s.sacraments.firstCommunion,
            confirmation: existing.sacraments.confirmation.date
              ? existing.sacraments.confirmation
              : s.sacraments.confirmation,
          };
        }
        updated++;
      } else {
        const uid = generateNextUserId('STUDENT', nextPeople);
        nextPeople.push({
          id: uid,
          userId: uid,
          memberCode: uid,
          personType: 'STUDENT',
          division: resolvedClass.division,
          classId: resolvedClass.id,
          previousClass: s.previousClass || '',
          saintName: s.saintName || '',
          lastMiddleName: s.lastMiddleName || '',
          firstName: s.firstName || '',
          gender: s.gender || 'Nam',
          dob: s.dob || '',
          birthPlace: s.birthPlace || '',
          sacraments: s.sacraments || {
            baptism: { date: '', parish: '' },
            firstCommunion: { date: '', parish: '' },
            confirmation: { date: '', parish: '' },
          },
          guardians: s.guardians || { father: '', mother: '', phones: [] },
          address: s.address || '',
          status: 'Đang sinh hoạt',
          notes: '',
          academicYear: importYear,
          createdAt: nowIso,
          updatedAt: nowIso,
          importSource: data.sourceFile,
        });
        added++;
      }
    });

    return { nextClasses, nextPeople, resolvedClass, added, updated };
  };

  // PDF / CSV / Excel / URL Import Confirm (single class)
  const handleConfirmImport = (
    data: EnrichedImportData,
    config: {
      targetClassId: string;
      className: string;
      division: StudentDivisionCode;
      gradeId: string;
      short: string;
      room: string;
      academicYear?: string;
    },
  ) => {
    const res = applySingleImportToState(classes, people, data, config);
    if (!res.resolvedClass) return;
    setClasses(res.nextClasses);
    setPeople(res.nextPeople);
    setImportOpen(false);
    setClassesDiv(res.resolvedClass.division);
    openClassDetail(res.resolvedClass.id);
    showToast(
      `Đã nhập lớp ${res.resolvedClass.name} (${config.academicYear || '2025-2026'}): +${res.added} mới${res.updated ? `, ${res.updated} cập nhật` : ''}!`,
    );
  };

  // Multi-sheet Excel Batch Import Confirm (all selected classes)
  const handleConfirmBatchImport = (
    items: Array<{
      data: EnrichedImportData;
      config: {
        targetClassId: string;
        className: string;
        division: StudentDivisionCode;
        gradeId: string;
        short: string;
        room: string;
        academicYear?: string;
      };
    }>,
  ) => {
    let curClasses = [...classes];
    let curPeople = [...people];
    let totalAdded = 0;
    let totalUpdated = 0;
    let importedClasses = 0;

    items.forEach((item, idx) => {
      const res = applySingleImportToState(
        curClasses,
        curPeople,
        item.data,
        item.config,
        `-${idx}`,
      );
      if (res.resolvedClass) {
        curClasses = res.nextClasses;
        curPeople = res.nextPeople;
        totalAdded += res.added;
        totalUpdated += res.updated;
        importedClasses++;
      }
    });

    setClasses(curClasses);
    setPeople(curPeople);
    setImportOpen(false);
    selectMainTab('classes');
    showToast(
      `Đã nhập ${importedClasses} lớp: +${totalAdded} thiếu nhi mới${totalUpdated ? `, ${totalUpdated} cập nhật` : ''}!`,
    );
  };

  const openAccount = () => selectMainTab('account');
  const openStudents = () => pushSubView({ type: 'students' });
  const openGuide = () => pushSubView({ type: 'guide' });
  const openAccessControl = () => pushSubView({ type: 'accessControl' });
  const showTopHeader = currentSubView === null;
  const showMainNav = currentSubView === null;

  const canOpenAccessControl =
    access.isSuperAdmin || access.can('manageMembers') || access.can('managePermissionMatrix');

  const openStudentsMoreMenu = () => {
    const items: MoreActionItem[] = [
      {
        label: 'Lọc & Sắp xếp',
        icon: <SlidersHorizontal size={20} />,
        onClick: () => setFilterOpen(true),
      },
    ];
    if (access.can('exportDataAndQr')) {
      items.push({
        label: 'Tải thẻ QR theo lớp',
        icon: <QrCode size={20} />,
        onClick: () => setQrBatchClassId('ALL'),
      });
    }
    if (access.can('bulkImport')) {
      items.push({
        label: 'Nhập danh sách (File / Link)',
        icon: <UploadSimple size={20} />,
        onClick: () => setImportOpen(true),
      });
    }
    items.push(
      {
        label: `Ban Giáo Lý (${staffCount})`,
        icon: <IdentificationBadge size={20} />,
        onClick: openStaff,
      },
      {
        label: 'Cài đặt',
        icon: <GearSix size={20} />,
        onClick: openSettings,
      },
    );
    if (viewStack.length >= 2) {
      items.push({
        label: 'Về trang chủ',
        icon: <House size={20} />,
        onClick: () => selectMainTab('home'),
      });
    }
    setMoreMenuState({
      open: true,
      title: 'Tùy chọn Thiếu nhi',
      items,
    });
  };

  // Concise "More (...)" Menus (short self-explanatory titles, gated by RBAC permissions)
  const openTopTabMoreMenu = () => {
    if (activeTab === 'home') {
      const items: MoreActionItem[] = [];
      if (canOpenAccessControl) {
        items.push({
          label:
            pendingMemberCount > 0
              ? `Phân quyền & Vai trò (${pendingMemberCount} chờ duyệt)`
              : 'Phân quyền & Ma trận vai trò',
          icon: <ShieldCheck size={20} />,
          onClick: openAccessControl,
        });
      }
      items.push(
        {
          label: 'Hướng dẫn sử dụng',
          icon: <BookOpenText size={20} />,
          onClick: openGuide,
        },
        {
          label: `Ban Giáo Lý (${staffCount})`,
          icon: <IdentificationBadge size={20} />,
          onClick: openStaff,
        },
      );
      if (access.can('manageHolidays')) {
        items.push({
          label: 'Cấu hình ngày nghỉ',
          icon: <CalendarSlash size={20} />,
          onClick: openHolidays,
        });
      }
      items.push(
        {
          label: dark ? 'Chuyển giao diện Sáng' : 'Chuyển giao diện Tối',
          icon: dark ? <Sun size={20} /> : <Moon size={20} />,
          onClick: () => setDark((d) => !d),
        },
        {
          label: 'Cài đặt',
          icon: <GearSix size={20} />,
          onClick: openSettings,
        },
        {
          label: 'Giới thiệu Xứ Đoàn',
          icon: <Info size={20} />,
          onClick: () => setInfoKey('about'),
        },
      );
      setMoreMenuState({ open: true, title: 'Tùy chọn', items });
    } else if (activeTab === 'classes') {
      const items: MoreActionItem[] = [];
      if (access.can('bulkImport')) {
        items.push({
          label: 'Nhập danh sách (File / Link)',
          icon: <UploadSimple size={20} />,
          onClick: () => setImportOpen(true),
        });
      }
      if (access.can('exportDataAndQr')) {
        items.push({
          label: 'Tải thẻ QR theo lớp',
          icon: <QrCode size={20} />,
          onClick: () => setQrBatchClassId('ALL'),
        });
      }
      if (access.can('createEditClass')) {
        items.push({
          label: 'Tạo lớp học mới',
          icon: <Plus size={20} weight="bold" />,
          onClick: () =>
            setClassFormState({
              open: true,
              existing: null,
              defaultDivision:
                activeTab === 'classes' && classesDiv !== 'ALL'
                  ? (classesDiv as StudentDivisionCode)
                  : null,
            }),
        });
      }
      items.push(
        {
          label: `Ban Giáo Lý (${staffCount})`,
          icon: <IdentificationBadge size={20} />,
          onClick: openStaff,
        },
        {
          label: 'Cài đặt',
          icon: <GearSix size={20} />,
          onClick: openSettings,
        },
      );
      setMoreMenuState({ open: true, title: 'Tùy chọn Lớp học', items });
    } else if (activeTab === 'schedule') {
      const items: MoreActionItem[] = [];
      if (access.can('manageSchedules')) {
        items.push(
          {
            label: 'Tạo nhanh 4 Chúa Nhật tới',
            icon: <Sparkle size={20} />,
            onClick: handleQuickGenerateSundays,
          },
          {
            label: 'Thêm buổi học / Thánh lễ',
            icon: <Plus size={20} weight="bold" />,
            onClick: () => setSessionFormState({ open: true, existing: null }),
          },
        );
      }
      items.push({
        label: 'Cài đặt',
        icon: <GearSix size={20} />,
        onClick: openSettings,
      });
      setMoreMenuState({ open: true, title: 'Tùy chọn Lịch học', items });
    } else if (activeTab === 'account') {
      const items: MoreActionItem[] = [];
      if (canOpenAccessControl) {
        items.push({
          label: 'Phân quyền & Ma trận vai trò',
          icon: <ShieldCheck size={20} />,
          onClick: openAccessControl,
        });
      }
      items.push(
        {
          label: 'Hướng dẫn sử dụng',
          icon: <BookOpenText size={20} />,
          onClick: openGuide,
        },
        {
          label: dark ? 'Chuyển giao diện Sáng' : 'Chuyển giao diện Tối',
          icon: dark ? <Sun size={20} /> : <Moon size={20} />,
          onClick: () => setDark((d) => !d),
        },
      );
      if (access.can('manageHolidays')) {
        items.push({
          label: 'Cấu hình ngày nghỉ',
          icon: <CalendarSlash size={20} />,
          onClick: openHolidays,
        });
      }
      items.push({
        label: 'Giới thiệu Xứ Đoàn',
        icon: <Info size={20} />,
        onClick: () => setInfoKey('about'),
      });
      setMoreMenuState({ open: true, title: 'Tùy chọn Tài khoản', items });
    }
  };

  const openClassDetailMoreMenu = (cls: ParishClass) => {
    const items: MoreActionItem[] = [];
    if (access.can('yearEndPromotion')) {
      items.push({
        label: 'Xét lên lớp cuối năm',
        icon: <GraduationCap size={20} />,
        onClick: () =>
          setYearEndState({ open: true, classId: cls.id, singlePersonId: null }),
      });
    }
    if (access.can('exportDataAndQr')) {
      items.push(
        {
          label: 'Tải thẻ QR cả lớp',
          icon: <QrCode size={20} />,
          onClick: () => setQrBatchClassId(cls.id),
        },
        {
          label: 'Chia sẻ danh sách lớp',
          icon: <ShareNetwork size={20} />,
          onClick: () => setShareClassId(cls.id),
        },
      );
    }
    if (access.can('bulkImport')) {
      items.push({
        label: 'Nhập thêm từ File / Link',
        icon: <UploadSimple size={20} />,
        onClick: () => setImportOpen(true),
      });
    }
    if (access.can('createEditClass')) {
      items.push({
        label: access.can('deleteClass') ? 'Sửa / Xóa lớp học' : 'Sửa thông tin lớp học',
        icon: <PencilSimple size={20} />,
        onClick: () => setClassFormState({ open: true, existing: cls }),
      });
    }
    if (viewStack.length >= 2) {
      items.push({
        label: 'Về trang chủ',
        icon: <House size={20} />,
        onClick: () => selectMainTab('home'),
      });
    }
    if (items.length === 0) {
      items.push({
        label: 'Về trang chủ',
        icon: <House size={20} />,
        onClick: () => selectMainTab('home'),
      });
    }
    setMoreMenuState({
      open: true,
      title: cls.name,
      items,
    });
  };

  const openProfileMoreMenu = (person: Person) => {
    const isStaff = PERSON_TYPES[person.personType].isStaff;
    const personCls = classes.find((c) => c.id === person.classId);
    const items: MoreActionItem[] = [];

    if (access.can('exportDataAndQr')) {
      items.push({
        label: 'Tải thẻ QR (.png)',
        icon: <DownloadSimple size={20} />,
        onClick: async () => {
          const ok = await downloadSingleQrCardPng(person, personCls);
          showToast(
            ok
              ? `Đã tải thẻ QR của ${getFullName(person)}!`
              : 'Mở thẻ QR để lưu trực tiếp trên điện thoại.',
          );
        },
      });
    }

    if (!isStaff && access.can('yearEndPromotion')) {
      items.push({
        label: 'Xét lên lớp cuối năm',
        icon: <GraduationCap size={20} />,
        onClick: () =>
          setYearEndState({ open: true, classId: person.classId, singlePersonId: person.id }),
      });
    }

    if (viewStack.length >= 2) {
      items.push({
        label: 'Về trang chủ',
        icon: <House size={20} />,
        onClick: () => selectMainTab('home'),
      });
    }

    const canDeleteThisPerson = isStaff
      ? access.can('manageStaff') && access.can('deleteStudent')
      : access.can('deleteStudent');
    if (canDeleteThisPerson) {
      items.push({
        label: 'Xóa hồ sơ',
        icon: <Trash size={20} />,
        destructive: true,
        onClick: () =>
          setDangerConfirm({
            open: true,
            title: `Xóa hồ sơ ${getFullName(person)}?`,
            description:
              'Hành động này sẽ xóa vĩnh viễn hồ sơ khỏi danh sách và không thể hoàn tác. Dữ liệu điểm danh liên quan sẽ không còn hiển thị.',
            confirmLabel: 'Xóa hồ sơ',
            onConfirm: () => {
              setDangerConfirm((d) => ({ ...d, open: false }));
              handleDeletePerson(person.id);
            },
          }),
      });
    }

    if (items.length === 0) {
      items.push({
        label: 'Về trang chủ',
        icon: <House size={20} />,
        onClick: () => selectMainTab('home'),
      });
    }

    setMoreMenuState({
      open: true,
      title: getFullName(person),
      items,
    });
  };

  const openAttendanceSessionMoreMenu = (
    session: ClassScheduleSession,
    _activeClassId: string | null,
    list: Person[],
    isFuture = false,
  ) => {
    const items: MoreActionItem[] = [];
    if (!isFuture && access.can('takeAttendance')) {
      items.push({
        label: `Đánh dấu tất cả Có mặt (${list.length})`,
        icon: <Sparkle size={20} />,
        onClick: () => handleMarkAllPresent(session.id, list),
      });
    }
    if (access.can('manageHolidays')) {
      items.push({
        label: 'Đánh dấu ngày này là ngày nghỉ / lễ',
        icon: <CalendarSlash size={20} />,
        onClick: () => openMarkSessionAsHoliday(session),
      });
    }
    if (access.can('manageSchedules')) {
      items.push({
        label: 'Sửa thông tin buổi học',
        icon: <PencilSimple size={20} />,
        onClick: () => setSessionFormState({ open: true, existing: session }),
      });
    }
    if (viewStack.length >= 2) {
      items.push({
        label: 'Về trang chủ',
        icon: <House size={20} />,
        onClick: () => selectMainTab('home'),
      });
    }
    if (access.can('takeAttendance')) {
      items.push({
        label: 'Đặt lại điểm danh buổi này',
        icon: <Trash size={20} />,
        destructive: true,
        onClick: () =>
          setDangerConfirm({
            open: true,
            title: 'Đặt lại điểm danh buổi này?',
            description: `Toàn bộ trạng thái điểm danh của ${list.length} em trong buổi "${session.title}" sẽ bị xóa về chưa điểm danh.`,
            confirmLabel: 'Đặt lại điểm danh',
            onConfirm: () => {
              setDangerConfirm((d) => ({ ...d, open: false }));
              handleClearSessionAttendance(session.id, list);
            },
          }),
      });
    }
    if (items.length === 0) {
      items.push({
        label: 'Về trang chủ',
        icon: <House size={20} />,
        onClick: () => selectMainTab('home'),
      });
    }
    setMoreMenuState({
      open: true,
      title: session.title,
      items,
    });
  };

  const allStudentList = scopedPeople.filter((p) => !PERSON_TYPES[p.personType].isStaff);
  const exportCls = exportClassId ? scopedClasses.find((c) => c.id === exportClassId) ?? null : null;
  const qrBatchCls =
    qrBatchClassId && qrBatchClassId !== 'ALL'
      ? scopedClasses.find((c) => c.id === qrBatchClassId) ?? null
      : null;
  const shareCls = shareClassId ? scopedClasses.find((c) => c.id === shareClassId) ?? null : null;
  const addStudentsCls = addStudentsClassId
    ? scopedClasses.find((c) => c.id === addStudentsClassId) ?? null
    : null;
  const qrPerson = qrPersonId ? scopedPeople.find((p) => p.id === qrPersonId) ?? null : null;
  const qrPersonCls = qrPerson ? scopedClasses.find((c) => c.id === qrPerson.classId) : undefined;
  const assignedClassIds =
    userAccount?.assignedClassIds ?? localAccount.assignedClassIds ?? [];
  const activeAccountProfile = userAccount ?? localAccount;
  const currentUserStaff = useMemo(
    () => findLinkedStaff(people, activeAccountProfile),
    [people, activeAccountProfile],
  );
  const currentUserStaffId = currentUserStaff?.id;
  const isRosterSynced = useMemo(() => {
    const validIds = assignedClassIds.filter((id) => classes.some((c) => c.id === id));
    if (validIds.length === 0) return true;
    if (!currentUserStaff) return false;
    const assigned = currentUserStaff.assignedClasses || [];
    return validIds.every((id) => assigned.includes(id));
  }, [assignedClassIds, classes, currentUserStaff]);

  const handlePrimaryAdd = () => {
    if (activeTab === 'classes') {
      if (!access.can('createEditClass')) {
        showToast('Vai trò hiện tại không có quyền tạo lớp học mới.');
        return;
      }
      setClassFormState({
        open: true,
        existing: null,
        defaultDivision: classesDiv !== 'ALL' ? (classesDiv as StudentDivisionCode) : null,
      });
    } else if (activeTab === 'schedule') {
      if (!access.can('manageSchedules')) {
        showToast('Vai trò hiện tại không có quyền tạo buổi học / Thánh lễ.');
        return;
      }
      setSessionFormState({ open: true, existing: null });
    } else {
      if (!access.can('createEditStudent')) {
        showToast('Vai trò hiện tại không có quyền thêm hồ sơ thiếu nhi.');
        return;
      }
      setPersonFormState({
        open: true,
        existing: null,
        defaultIsStaff: false,
        presetClassId: studentClass !== 'ALL' ? studentClass : null,
      });
    }
  };

  // Build readable navigation history entries for Long-Press Back BottomSheet (newest first)
  const navHistoryEntries: NavHistoryEntry[] = (() => {
    const out: NavHistoryEntry[] = [];
    const describeSubView = (v: ActiveSubView): { label: string; subtitle?: string } => {
      if (v.type === 'students') return { label: 'Danh sách Thiếu nhi' };
      if (v.type === 'profile') {
        const person = scopedPeople.find((p) => p.id === v.personId);
        return {
          label: person ? getFullName(person) : 'Chi tiết hồ sơ',
          subtitle: 'Hồ sơ 360',
        };
      }
      if (v.type === 'classDetail') {
        const cls = scopedClasses.find((c) => c.id === v.classId);
        return { label: cls ? `Lớp ${cls.name}` : 'Chi tiết lớp học', subtitle: 'Lớp học' };
      }
      if (v.type === 'attendanceSession') {
        const sch = scopedSchedules.find((s) => s.id === v.sessionId);
        return { label: sch ? sch.title : 'Chi tiết điểm danh', subtitle: 'Điểm danh' };
      }
      if (v.type === 'staff') return { label: 'Ban Giáo Lý' };
      if (v.type === 'holidays') return { label: 'Cấu hình ngày nghỉ' };
      if (v.type === 'settings') return { label: 'Cài đặt' };
      if (v.type === 'guide') return { label: 'Hướng dẫn sử dụng' };
      if (v.type === 'accessControl') return { label: 'Phân quyền & Vai trò' };
      if (v.type === 'accountProfile') return { label: 'Thông tin tài khoản' };
      return { label: 'Lớp đang phụ trách' };
    };

    for (let i = viewStack.length - 2; i >= 0; i--) {
      const info = describeSubView(viewStack[i]);
      out.push({
        key: `stack-${i}`,
        label: info.label,
        subtitle: info.subtitle,
        depth: i + 1,
      });
    }

    if (activeTab !== 'home') {
      const rootLabel =
        activeTab === 'classes'
          ? 'Danh sách Lớp học'
          : activeTab === 'schedule'
            ? 'Lịch học & Điểm danh'
            : 'Tài khoản';
      out.push({ key: 'root-tab', label: rootLabel, subtitle: 'Màn hình gốc hiện tại', depth: 0 });
    }
    return out;
  })();

  const notifications = useParishNotifications({
    classes: scopedClasses,
    people: scopedPeople,
    schedules: scopedSchedules,
    holidays: scopedHolidays,
    holidayTypes,
    attendance,
    saintFeasts,
    pendingMemberCount: access.can('manageMembers') ? pendingMemberCount : 0,
    userAccount,
    onOpenSession: (sid) => openAttendanceSession(sid, null),
    onOpenClassAttendance: (cid) =>
      pushSubView({ type: 'classDetail', classId: cid, initialTab: 'attendance' }),
    onOpenProfile: (pid) => openProfile(pid),
    onOpenHolidays: openHolidays,
    onOpenStudents: openStudents,
    onOpenAccount: openAccount,
    onOpenAccessControl: openAccessControl,
  });

  const renderMainTabPage = () => {
    if (activeTab === 'home') {
      const myAssignedClasses =
        access.scopeType === 'CLASSES'
          ? scopedClasses
          : scopedClasses.filter(
              (c) =>
                assignedClassIds.includes(c.id) ||
                Boolean(currentUserStaff && (currentUserStaff.assignedClasses || []).includes(c.id)),
            );
      return (
        <HomePage
          classes={scopedClasses}
          people={scopedPeople}
          assignedClasses={myAssignedClasses}
          assignedClassCount={myAssignedClasses.length}
          parishName={activeParish.name}
          parishDiocese={activeParish.diocese}
          parishLogoUrl={activeParish.logoUrl}
          academicYear={currentAcademicYear}
          access={access}
          onLoadDemo={handleLoadDemo}
          onOpenImport={() => setImportOpen(true)}
          onOpenCreateClass={() => setClassFormState({ open: true, existing: null })}
          onOpenCreatePerson={() =>
            setPersonFormState({
              open: true,
              existing: null,
              defaultIsStaff: false,
              presetClassId: null,
            })
          }
          onGoClasses={(div) => {
            setClassesDiv(div);
            selectMainTab('classes');
          }}
          onOpenClassDetail={openClassDetail}
          onGoStudents={openStudents}
          onGoStaff={openStaff}
          onOpenHolidays={openHolidays}
          onOpenQrBatch={() => setQrBatchClassId('ALL')}
          onOpenMyClasses={() => pushSubView({ type: 'accountClasses' })}
          onOpenYearEnd={() =>
            setYearEndState({ open: true, classId: null, singlePersonId: null })
          }
          onOpenGuide={openGuide}
        />
      );
    }
    if (activeTab === 'classes') {
      return (
        <ClassesPage
          classes={scopedClasses}
          people={scopedPeople}
          currentUserStaffId={currentUserStaffId}
          academicYear={currentAcademicYear}
          visibleDivisions={visibleDivisions}
          canLoadDemo={access.can('manageSystemData')}
          canBulkImport={access.can('bulkImport')}
          selectedDiv={classesDiv}
          search={classesSearch}
          onSelectDiv={setClassesDiv}
          onSearchChange={setClassesSearch}
          onOpenClassDetail={openClassDetail}
          onOpenImport={() => setImportOpen(true)}
          onLoadDemo={handleLoadDemo}
        />
      );
    }
    if (activeTab === 'schedule') {
      return (
        <SchedulePage
          classes={scopedClasses}
          schedules={scopedSchedules}
          holidayTypes={holidayTypes}
          holidays={scopedHolidays}
          attendance={attendance}
          selectedDate={scheduleSelectedDate}
          weekAnchor={scheduleWeekAnchor}
          canManageSchedules={access.can('manageSchedules')}
          canManageHolidays={access.can('manageHolidays')}
          canTakeAttendance={access.can('takeAttendance')}
          onSelectDate={setScheduleSelectedDate}
          onChangeWeek={setScheduleWeekAnchor}
          onOpenHolidays={openHolidays}
          onAddSession={() => setSessionFormState({ open: true, existing: null })}
          onEditSession={(s) => setSessionFormState({ open: true, existing: s })}
          onMarkDateAsHoliday={openMarkDateAsHoliday}
          onOpenAttendanceSession={(sid) => openAttendanceSession(sid, null)}
          onOpenScannerForSession={(sid) => openScannerForSession(sid, null)}
          onQuickGenerateSundays={handleQuickGenerateSundays}
        />
      );
    }
    return (
      <AccountPage
        userAccount={userAccount}
        activeParish={activeParish}
        access={access}
        pendingMemberCount={pendingMemberCount}
        rolePreview={rolePreview}
        incomingInvite={incomingInvite}
        assignedClassIds={assignedClassIds}
        authLoading={authLoading}
        authNotice={authNotice}
        classes={access.isSuperAdmin ? classes : scopedClasses}
        people={scopedPeople}
        onSignInGoogle={handleSignInGoogle}
        onPhoneSignInSuccess={(label) => showToast(`Đã xác thực SĐT ${label}!`)}
        onSignOut={handleSignOut}
        onDismissIncomingInvite={() => {
          setIncomingInvite(null);
          clearInviteParamsFromUrl();
        }}
        onOpenAccountProfile={() => pushSubView({ type: 'accountProfile' })}
        onOpenAccountClasses={() => pushSubView({ type: 'accountClasses' })}
        onOpenAccessControl={openAccessControl}
        onUpdateRolePreview={setRolePreview}
        onOpenStaff={openStaff}
        onOpenHolidays={openHolidays}
        onOpenSettings={openSettings}
      />
    );
  };

  const renderSubViewPage = (view: ActiveSubView, _depth: number) => {
    const openNavHistory = () => setNavHistoryOpen(true);

    const renderMissingTarget = (title: string) => (
      <div className="min-h-dvh flex items-center justify-center px-5">
        <div className="p-surface rounded-[24px] p-6 p-shadow max-w-sm w-full text-center space-y-3">
          {cloudSyncing ? (
            <>
              <div className="text-base font-bold">Đang đồng bộ dữ liệu...</div>
              <p className="text-sm p-muted">Vui lòng đợi giây lát để tải {title.toLowerCase()}.</p>
            </>
          ) : (
            <>
              <div className="text-base font-bold">Không tìm thấy {title.toLowerCase()}</div>
              <p className="text-sm p-muted">
                Dữ liệu có thể đã bị xóa hoặc bạn chưa có quyền truy cập mục này.
              </p>
              <div className="grid grid-cols-2 gap-2 pt-2">
                <button
                  type="button"
                  onClick={popSubView}
                  className="btn-secondary w-full py-2.5 text-sm font-semibold cursor-pointer"
                >
                  Quay lại
                </button>
                <button
                  type="button"
                  onClick={() => selectMainTab('home')}
                  className="btn-primary w-full py-2.5 text-sm font-semibold cursor-pointer"
                >
                  Về trang chủ
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    );

    if (view.type === 'profile') {
      const targetProfile = scopedPeople.find((p) => p.id === view.personId) ?? null;
      if (!targetProfile) return renderMissingTarget('Hồ sơ');
      const isTargetStaff = PERSON_TYPES[targetProfile.personType].isStaff;
      const profileClass = targetProfile.classId
        ? scopedClasses.find((c) => c.id === targetProfile.classId) ?? null
        : null;
      const profileScoreSheet = profileClass
        ? (scores.find(
            (s) => s.id === makeScoreSheetId(profileClass.id, profileClass.academicYear || '2025-2026'),
          ) ??
            scores.find((s) => s.classId === profileClass.id) ??
            null)
        : null;
      return (
        <ProfilePage
          person={targetProfile}
          activeTab={view.initialTab || 'overview'}
          onTabChange={(tab) => updateTopSubView({ initialTab: tab })}
          classes={scopedClasses}
          people={scopedPeople}
          schedules={scopedSchedules}
          holidays={scopedHolidays}
          holidayTypes={holidayTypes}
          attendance={attendance}
          scoreSheet={profileScoreSheet}
          saintFeasts={saintFeasts}
          canEdit={isTargetStaff ? access.can('manageStaff') : access.can('createEditStudent')}
          canViewUnmaskedPhone={access.can('viewUnmaskedPhone')}
          canViewScores={access.can('viewScores')}
          canExport={access.can('exportDataAndQr')}
          canYearEnd={access.can('yearEndPromotion')}
          onBack={popSubView}
          onLongPressBack={openNavHistory}
          onSwitchPerson={handleSwitchProfilePerson}
          onEdit={() =>
            setPersonFormState({
              open: true,
              existing: targetProfile,
              defaultIsStaff: isTargetStaff,
              presetClassId: targetProfile.classId,
            })
          }
          onOpenQr={() => setQrPersonId(targetProfile.id)}
          onOpenMoreMenu={() => openProfileMoreMenu(targetProfile)}
          onOpenYearEnd={() =>
            setYearEndState({
              open: true,
              classId: targetProfile.classId,
              singlePersonId: targetProfile.id,
            })
          }
          onOpenClassDetail={openClassDetail}
          onOpenAttendanceSession={openAttendanceSession}
          onOpenProfile={openProfile}
          onOpenInfo={setInfoKey}
          onCopy={handleCopy}
        />
      );
    }

    if (view.type === 'attendanceSession') {
      const targetSession = scopedSchedules.find((s) => s.id === view.sessionId) ?? null;
      if (!targetSession) return renderMissingTarget('Buổi điểm danh');
      return (
        <AttendanceSessionPage
          key={`${targetSession.id}-${view.classId || 'ALL'}`}
          session={targetSession}
          lockedClassId={view.classId}
          classes={scopedClasses}
          people={scopedPeople}
          holidays={scopedHolidays}
          holidayTypes={holidayTypes}
          attendance={attendance}
          canTakeAttendance={access.can('takeAttendance')}
          canExport={access.can('exportDataAndQr')}
          onBack={popSubView}
          onLongPressBack={openNavHistory}
          onOpenScanner={(cid) => openScannerForSession(targetSession.id, cid)}
          onSetStatus={handleSetAttendanceStatus}
          onOpenMoreMenu={(cid, list, isFuture) =>
            openAttendanceSessionMoreMenu(targetSession, cid, list, isFuture)
          }
          onOpenProfile={openProfile}
          onToast={showToast}
        />
      );
    }

    if (view.type === 'classDetail') {
      const targetClass = scopedClasses.find((c) => c.id === view.classId) ?? null;
      if (!targetClass) return renderMissingTarget('Lớp học');
      const classScoreSheet =
        scores.find(
          (s) => s.id === makeScoreSheetId(targetClass.id, targetClass.academicYear || '2025-2026'),
        ) ??
        scores.find((s) => s.classId === targetClass.id) ??
        createDefaultClassScoreSheet(targetClass);
      return (
        <ClassDetailPage
          key={targetClass.id}
          cls={targetClass}
          activeTab={view.initialTab || 'students'}
          selectedDate={
            view.selectedDate === undefined
              ? toIsoDate(new Date())
              : view.selectedDate === 'ALL'
                ? null
                : view.selectedDate
          }
          onTabChange={(tab) => updateTopSubView({ initialTab: tab })}
          onSelectedDateChange={(d) => updateTopSubView({ selectedDate: d ?? 'ALL' })}
          people={scopedPeople}
          currentUserStaffId={currentUserStaffId}
          schedules={scopedSchedules}
          holidays={scopedHolidays}
          holidayTypes={holidayTypes}
          attendance={attendance}
          scoreSheet={classScoreSheet}
          search={classSearch}
          canAddStudent={access.can('createEditStudent')}
          canManageSchedules={access.can('manageSchedules')}
          canTakeAttendance={access.can('takeAttendance')}
          canViewScores={access.can('viewScores')}
          canManageScores={access.can('manageScores')}
          canExport={access.can('exportDataAndQr')}
          onSearchChange={setClassSearch}
          onBack={popSubView}
          onLongPressBack={openNavHistory}
          onAddStudent={() => setAddStudentsClassId(targetClass.id)}
          onAddSession={() => setSessionFormState({ open: true, existing: null })}
          onExportClass={() => setExportClassId(targetClass.id)}
          onOpenAttendanceSession={(sid, cid) => openAttendanceSession(sid, cid)}
          onOpenScannerForSession={(sid, cid) => openScannerForSession(sid, cid)}
          onSaveScoreSheet={handleSaveScoreSheet}
          onOpenMoreMenu={() => openClassDetailMoreMenu(targetClass)}
          onOpenProfile={openProfile}
          onCopy={handleCopy}
          onToast={showToast}
        />
      );
    }

    if (view.type === 'staff') {
      return (
        <StaffPage
          isEmpty={isEmpty}
          people={scopedPeople}
          selectedTab={staffTab}
          search={staffSearch}
          canManageStaff={access.can('manageStaff')}
          onBack={popSubView}
          onLongPressBack={openNavHistory}
          onSelectTab={setStaffTab}
          onSearchChange={setStaffSearch}
          onOpenProfile={openProfile}
          onLoadDemo={handleLoadDemo}
          onOpenCreatePerson={() =>
            setPersonFormState({
              open: true,
              existing: null,
              defaultIsStaff: true,
              presetClassId: null,
            })
          }
        />
      );
    }

    if (view.type === 'holidays') {
      return (
        <HolidayConfigPage
          classes={scopedClasses}
          holidayTypes={holidayTypes}
          holidays={scopedHolidays}
          onBack={popSubView}
          onLongPressBack={openNavHistory}
          onAddHolidayEvent={() =>
            setHolidayEventFormState({ open: true, existing: null, preset: null })
          }
          onEditHolidayEvent={(ev) =>
            setHolidayEventFormState({ open: true, existing: ev, preset: null })
          }
          onAddHolidayType={() => setHolidayTypeFormState({ open: true, existing: null })}
          onEditHolidayType={(ht) => setHolidayTypeFormState({ open: true, existing: ht })}
        />
      );
    }

    if (view.type === 'saints') {
      return (
        <SaintsConfigPage
          saintFeasts={saintFeasts}
          canManage={
            access.can('manageSystemData') ||
            access.can('manageHolidays') ||
            access.can('createEditStudent')
          }
          onBack={popSubView}
          onLongPressBack={openNavHistory}
          onSaveSaintFeasts={setSaintFeasts}
          onToast={showToast}
        />
      );
    }

    if (view.type === 'settings') {
      return (
        <SettingsPage
          dark={dark}
          fontScale={fontScale}
          classCount={scopedClasses.length}
          studentCount={studentCount}
          staffCount={staffCount}
          scheduleCount={scopedSchedules.length}
          holidayCount={scopedHolidays.length}
          saintFeastCount={saintFeasts.length}
          userAccount={userAccount}
          cloudSyncing={cloudSyncing}
          lastSyncedLabel={lastSyncedLabel}
          canManageSystemData={access.can('manageSystemData')}
          canManageHolidays={access.can('manageHolidays')}
          canPushCloud={
            access.can('takeAttendance') ||
            access.can('createEditStudent') ||
            access.can('createEditClass') ||
            access.can('manageSchedules')
          }
          parishName={activeParish.name}
          parishLogoUrl={activeParish.logoUrl}
          onBack={popSubView}
          onLongPressBack={openNavHistory}
          onToggleTheme={() => setDark((d) => !d)}
          onChangeFontScale={setFontScale}
          onOpenHolidays={openHolidays}
          onOpenSaints={openSaints}
          onLoadDemo={handleLoadDemo}
          onClearAll={() =>
            setDangerConfirm({
              open: true,
              title: 'Xóa sạch toàn bộ dữ liệu?',
              description: userAccount
                ? 'Tất cả lớp học, hồ sơ thiếu nhi, lịch học, ngày nghỉ và dữ liệu điểm danh trên máy này và trên Google Cloud Firestore sẽ bị xóa hoàn toàn. Hành động này không thể hoàn tác.'
                : 'Tất cả lớp học, hồ sơ thiếu nhi, lịch học, ngày nghỉ và dữ liệu điểm danh trên thiết bị này sẽ bị xóa hoàn toàn. Hành động này không thể hoàn tác.',
              confirmLabel: 'Xóa sạch dữ liệu',
              onConfirm: () => {
                setDangerConfirm((d) => ({ ...d, open: false }));
                handleClearAll();
              },
            })
          }
          onSignInGoogle={handleSignInGoogle}
          onExportBackup={handleExportBackupJson}
          onRestoreBackup={handleRestoreBackupJson}
          onPushCloud={handleManualPushCloud}
          onPullCloud={handleManualPullCloud}
        />
      );
    }

    if (view.type === 'students') {
      return (
        <StudentsPage
          classes={scopedClasses}
          people={scopedPeople}
          visibleDivisions={visibleDivisions}
          canCreateStudent={access.can('createEditStudent')}
          canLoadDemo={access.can('manageSystemData')}
          canBulkImport={access.can('bulkImport')}
          selectedDiv={studentDiv}
          selectedGrade={studentGrade}
          selectedClass={studentClass}
          search={studentSearch}
          sort={studentSort}
          onBack={popSubView}
          onLongPressBack={openNavHistory}
          onSelectDiv={(div) => {
            setStudentDiv(div);
            setStudentGrade('ALL');
            setStudentClass('ALL');
          }}
          onSelectGrade={(g) => {
            setStudentGrade(g);
            setStudentClass('ALL');
          }}
          onSelectClass={setStudentClass}
          onSearchChange={setStudentSearch}
          onOpenFilterSheet={() => setFilterOpen(true)}
          onOpenCreateStudent={() =>
            setPersonFormState({
              open: true,
              existing: null,
              defaultIsStaff: false,
              presetClassId: studentClass !== 'ALL' ? studentClass : null,
            })
          }
          onOpenMoreMenu={openStudentsMoreMenu}
          onOpenClassDetail={openClassDetail}
          onOpenProfile={openProfile}
          onLoadDemo={handleLoadDemo}
          onOpenImport={() => setImportOpen(true)}
        />
      );
    }

    if (view.type === 'accountProfile') {
      return (
        <AccountProfileSubpage
          userAccount={userAccount}
          localProfile={localAccount}
          people={scopedPeople}
          onBack={popSubView}
          onLongPressBack={openNavHistory}
          onSignInGoogle={handleSignInGoogle}
          onSaveProfile={handleSaveAccountProfile}
        />
      );
    }

    if (view.type === 'guide') {
      return (
        <GuidePage
          onBack={popSubView}
          onLongPressBack={openNavHistory}
          onTryQrScanner={() => {
            if (!access.can('takeAttendance')) {
              showToast('Vai trò hiện tại không có quyền quét QR điểm danh.');
              return;
            }
            setScannerState({ open: true, sessionId: null, classId: null });
          }}
          onTryQrBatch={() => {
            if (!access.can('exportDataAndQr')) {
              showToast('Vai trò hiện tại không có quyền xuất / in thẻ QR.');
              return;
            }
            setQrBatchClassId('ALL');
          }}
          onTryImport={() => {
            if (!access.can('bulkImport')) {
              showToast('Vai trò hiện tại không có quyền nhập danh sách hàng loạt.');
              return;
            }
            setImportOpen(true);
          }}
          onTryYearEnd={() => {
            if (!access.can('yearEndPromotion')) {
              showToast('Vai trò hiện tại không có quyền xét lên lớp cuối năm.');
              return;
            }
            setYearEndState({ open: true, classId: null, singlePersonId: null });
          }}
          onTryHolidays={() => {
            if (!access.can('manageHolidays')) {
              showToast('Vai trò hiện tại không có quyền cấu hình ngày nghỉ.');
              return;
            }
            openHolidays();
          }}
          onTrySchedule={() => selectMainTab('schedule')}
          onTryAccount={() => selectMainTab('account')}
        />
      );
    }

    if (view.type === 'accessControl') {
      if (!canOpenAccessControl) return null;
      return (
        <AccessControlPage
          parishes={parishes}
          activeParish={activeParish}
          members={parishMembers}
          invites={parishInvites}
          classes={classes}
          people={people}
          currentUid={userAccount?.uid || 'local-demo-superadmin'}
          isSuperAdmin={access.isSuperAdmin}
          canManageMatrix={access.isSuperAdmin || access.can('managePermissionMatrix')}
          canManageMembers={access.isSuperAdmin || access.can('manageMembers')}
          onBack={popSubView}
          onLongPressBack={openNavHistory}
          onSaveMember={handleSaveMember}
          onDeleteMember={handleDeleteMember}
          onSaveInvite={handleSaveInvite}
          onSendInviteEmail={handleSendInviteEmail}
          onShareInvite={handleShareInvite}
          onDeleteInvite={handleDeleteInvite}
          onSaveRoleMatrix={handleSaveRoleMatrix}
          onSwitchParish={handleSwitchParish}
          onCreateParish={handleCreateParish}
        />
      );
    }

    if (view.type === 'accountClasses') {
      const canSelfAssign = access.can('createEditClass');
      return (
        <AccountClassesSubpage
          assignedClassIds={
            canSelfAssign
              ? assignedClassIds
              : access.scopeType === 'CLASSES'
                ? access.classIds
                : assignedClassIds
          }
          isRosterSynced={isRosterSynced}
          canSelfAssignClasses={canSelfAssign}
          classes={canSelfAssign ? classes : scopedClasses}
          people={scopedPeople}
          onBack={popSubView}
          onLongPressBack={openNavHistory}
          onSaveAssignedClasses={handleSaveAssignedClasses}
          onOpenClassDetail={openClassDetail}
        />
      );
    }

    return null;
  };

  // Strict authentication gate: require Google Sign-In before entering the app
  if (!userAccount) {
    return (
      <div
        id="app-shell"
        className={`flex flex-col ${dark ? 'theme-dark' : ''} ${
          !isPrivilegedAdmin ? 'content-protected' : ''
        }`}
      >
        <AuthGateScreen
          parish={activeParish}
          authLoading={authLoading}
          authInitializing={authInitializing}
          authNotice={authNotice}
          incomingInvite={incomingInvite}
          onSignInGoogle={handleSignInGoogle}
          onDismissIncomingInvite={() => {
            setIncomingInvite(null);
            clearInviteParamsFromUrl();
          }}
        />
        <Toast message={toastMsg} />
      </div>
    );
  }

  // Strict security gate: Pending or Suspended accounts cannot view any parish student PII or UI
  if (userAccount && (access.isPending || access.isSuspended)) {
    return (
      <div
        id="app-shell"
        className={`flex flex-col ${dark ? 'theme-dark' : ''} ${
          !isPrivilegedAdmin ? 'content-protected' : ''
        }`}
      >
        <PendingApprovalScreen
          member={ownMembership}
          parish={activeParish}
          isSuspended={access.isSuspended}
          email={userAccount.email}
          phone={userAccount.phone || ''}
          onSubmitRequest={handleSubmitPendingRequest}
          onSignOut={handleSignOut}
        />
        <Toast message={toastMsg} />
      </div>
    );
  }

  const currentRenderedSubView = currentSubView
    ? renderSubViewPage(currentSubView, viewStack.length)
    : null;
  const underlaySubView = viewStack.length >= 2 ? viewStack[viewStack.length - 2] : null;
  const underlayScrollY = underlaySubView
    ? underlaySubView.scrollY ?? 0
    : mainTabScrollRef.current[activeTab] ?? 0;

  return (
    <div
      id="app-shell"
      className={`flex flex-col ${dark ? 'theme-dark' : ''} ${
        suppressEnterAnim ? 'suppress-page-enter' : ''
      } ${!isPrivilegedAdmin ? 'content-protected' : ''}`}
    >
      {/* SuperAdmin Role Preview Indicator Banner */}
      {access.isPreviewing && (
        <div
          className="relative z-30 w-full px-3 py-2"
          style={{
            backgroundColor: '#1E293B',
            color: '#F8FAFC',
            borderBottom: '1px solid rgba(255,255,255,0.12)',
          }}
        >
          <div className="max-w-3xl mx-auto flex items-center justify-between gap-2 text-xs font-semibold">
            <div className="flex items-center gap-2 min-w-0">
              <Eye size={16} weight="bold" className="shrink-0 text-amber-300" />
              <span className="clamp-1">
                Đang xem thử: {ROLE_META[access.role].shortLabel}
                {access.scopeType === 'CLASSES'
                  ? ` (${access.classIds.length} lớp)`
                  : access.scopeType === 'DIVISIONS'
                    ? ` (${access.divisionIds.length} ngành)`
                    : ' (Toàn Xứ)'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setRolePreview((p) => ({ ...p, enabled: false }))}
              className="px-2.5 py-1 rounded-full text-xs font-bold shrink-0 cursor-pointer"
              style={{ backgroundColor: 'rgba(255,255,255,0.16)', color: '#FFFFFF' }}
            >
              Thoát
            </button>
          </div>
        </div>
      )}

      {/* Interactive iOS-Style Underlying Page Layer (Revealed smoothly during left-edge swipe-back) */}
      {swipe.active && currentSubView && (
        <div
          className="fixed inset-0 z-10 overflow-hidden pointer-events-none suppress-page-enter"
          style={{ backgroundColor: 'var(--p-canvas)' }}
          aria-hidden="true"
        >
          <div
            className="w-full max-w-3xl mx-auto min-h-[100dvh] flex flex-col"
            style={{
              transform: `translate3d(${(-12 * (1 - swipe.ratio)).toFixed(2)}%, 0, 0)`,
              transition: swipe.dragging
                ? 'none'
                : 'transform 230ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <div style={{ marginTop: -underlayScrollY }}>
              <Suspense fallback={null}>
                {underlaySubView ? (
                  renderSubViewPage(underlaySubView, viewStack.length - 1)
                ) : (
                  <>
                    <AppHeader
                      activeTab={activeTab}
                      userAccount={userAccount}
                      parishName={activeParish.name}
                      parishLogoUrl={activeParish.logoUrl}
                      notificationCount={notifications.length}
                      canCreateClass={access.can('createEditClass')}
                      canBulkImport={access.can('bulkImport')}
                      canManageSchedules={access.can('manageSchedules')}
                      canManageHolidays={access.can('manageHolidays')}
                      onGoHome={() => selectMainTab('home')}
                      onOpenNotifications={() => {}}
                      onOpenImport={() => {}}
                      onOpenHolidays={() => {}}
                      onOpenSettings={() => {}}
                      onPrimaryAdd={() => {}}
                      onOpenMoreMenu={() => {}}
                    />
                    <div className="flex-1 flex flex-col">{renderMainTabPage()}</div>
                  </>
                )}
              </Suspense>
            </div>
          </div>
          {/* Soft shadow veil over underlying page that clears smoothly as foreground slides right */}
          <div
            className="fixed inset-0 pointer-events-none"
            style={{
              backgroundColor: `rgba(0, 0, 0, ${(0.18 * (1 - swipe.ratio)).toFixed(3)})`,
              transition: swipe.dragging ? 'none' : 'background-color 230ms ease',
            }}
          />
        </div>
      )}

      {/* Foreground Active Page (Clipped to viewport width so iOS Safari NEVER zooms out on horizontal slide!) */}
      <div className="w-full flex-1 flex flex-col overflow-x-clip">
        <div
          className={`w-full flex-1 flex flex-col ${swipe.active ? 'relative z-20 min-h-[100dvh]' : ''}`}
          style={
            swipe.active
              ? {
                  backgroundColor: 'var(--p-canvas)',
                  transform: `translate3d(${swipe.dragX}px, 0, 0)`,
                  willChange: 'transform',
                  boxShadow: '-14px 0 34px rgba(0, 0, 0, 0.16)',
                  transition: swipe.dragging
                    ? 'none'
                    : 'transform 230ms cubic-bezier(0.22, 1, 0.36, 1)',
                }
              : undefined
          }
        >
          <div className="w-full max-w-3xl mx-auto flex-1 flex flex-col">
            {showTopHeader && (
              <AppHeader
                activeTab={activeTab}
                userAccount={userAccount}
                parishName={activeParish.name}
                parishLogoUrl={activeParish.logoUrl}
                notificationCount={notifications.length}
                search={classesSearch}
                canCreateClass={access.can('createEditClass')}
                canBulkImport={access.can('bulkImport')}
                canManageSchedules={access.can('manageSchedules')}
                canManageHolidays={access.can('manageHolidays')}
                onGoHome={() => selectMainTab('home')}
                onSearchChange={setClassesSearch}
                onOpenNotifications={() => setNotificationsOpen(true)}
                onOpenImport={() => setImportOpen(true)}
                onOpenHolidays={openHolidays}
                onOpenSettings={openSettings}
                onPrimaryAdd={handlePrimaryAdd}
                onOpenMoreMenu={openTopTabMoreMenu}
              />
            )}

            <main className="flex-1 flex flex-col">
              <Suspense
                fallback={
                  <div className="flex-1 flex items-center justify-center py-16 text-xs p-muted">
                    Đang tải...
                  </div>
                }
              >
                {currentRenderedSubView ?? (
                  <div
                    key={tabSlideDir !== 'none' ? `tab-${activeTab}-${tabSlideDir}` : `tab-${activeTab}`}
                    className={`flex-1 flex flex-col ${
                      tabSlideDir === 'next'
                        ? 'anim-slide-next suppress-page-enter'
                        : tabSlideDir === 'prev'
                          ? 'anim-slide-prev suppress-page-enter'
                          : ''
                    }`}
                  >
                    {renderMainTabPage()}
                  </div>
                )}
              </Suspense>
            </main>

            <footer
              className={`px-4 pt-3 text-center text-[11.5px] p-muted ${
                showMainNav ? 'pb-24' : 'pb-8'
              }`}
            >
              <div>
                © 2026 Bản quyền thuộc về Ban Giáo lý Giáo xứ Thuận Phát ·{' '}
                <span className="font-mono font-semibold">{APP_VERSION}</span>
              </div>
            </footer>
          </div>
        </div>
      </div>

      {/* Balanced 4-Tab Floating Navigation + Detached Circular QR Scan FAB (Hidden on Subpages) */}
      <FloatingNav
        visible={showMainNav}
        activeTab={activeTab}
        showQrFab={access.can('takeAttendance')}
        onSelectTab={selectMainTab}
        onQuickQrScan={() => setScannerState({ open: true, sessionId: null, classId: null })}
      />

      {/* Interactive Bottom Sheets (Lazy-loaded on demand) */}
      <Suspense fallback={null}>
        {scannerState.open && (
          <QrScannerSheet
            open={scannerState.open}
            onClose={() => setScannerState({ open: false, sessionId: null, classId: null })}
            initialSessionId={scannerState.sessionId}
            initialClassId={scannerState.classId}
            schedules={scopedSchedules}
            holidays={scopedHolidays}
            holidayTypes={holidayTypes}
            classes={scopedClasses}
            assignedClassIds={
              access.scopeType === 'CLASSES' ? access.classIds : assignedClassIds
            }
            people={scopedPeople}
            attendance={attendance}
            onRecordScan={handleRecordQrScan}
            onCommitScans={handleCommitQrScans}
            onUndoScan={(sid, person) => handleSetAttendanceStatus(sid, person, null)}
            onOpenProfile={(pid) => openProfile(pid)}
            onOpenClassDetail={openClassDetail}
            onOpenSessionDetail={(sid, cid) => openAttendanceSession(sid, cid)}
            onCreateSession={() => {
              if (!access.can('manageSchedules')) {
                showToast('Vai trò hiện tại không có quyền tạo buổi học mới.');
                return;
              }
              setSessionFormState({ open: true, existing: null });
            }}
          />
        )}

        {personFormState.open && (
          <PersonFormSheet
            open={personFormState.open}
            onClose={() => setPersonFormState((s) => ({ ...s, open: false }))}
            existing={personFormState.existing}
            defaultIsStaff={personFormState.defaultIsStaff}
            presetClassId={personFormState.presetClassId}
            classes={scopedClasses}
            saintFeasts={saintFeasts}
            onSave={handleSavePerson}
          />
        )}

        {classFormState.open && (
          <ClassFormSheet
            open={classFormState.open}
            onClose={() => setClassFormState({ open: false, existing: null, defaultDivision: null })}
            existing={classFormState.existing}
            defaultDivision={classFormState.defaultDivision}
            classes={scopedClasses}
            people={scopedPeople}
            canDelete={access.can('deleteClass')}
            onSave={handleSaveClass}
            onDelete={handleDeleteClass}
          />
        )}

        {sessionFormState.open && (
          <SessionFormSheet
            open={sessionFormState.open}
            onClose={() => setSessionFormState({ open: false, existing: null })}
            existing={sessionFormState.existing}
            classes={scopedClasses}
            onSave={handleSaveSession}
            onDelete={handleDeleteSession}
            onMarkAsHoliday={(s) => openMarkSessionAsHoliday(s, true)}
          />
        )}

        {holidayTypeFormState.open && (
          <HolidayTypeFormSheet
            open={holidayTypeFormState.open}
            onClose={() => setHolidayTypeFormState({ open: false, existing: null })}
            existing={holidayTypeFormState.existing}
            onSave={handleSaveHolidayType}
            onDelete={handleDeleteHolidayType}
          />
        )}

        {holidayEventFormState.open && (
          <HolidayEventFormSheet
            open={holidayEventFormState.open}
            onClose={() =>
              setHolidayEventFormState({
                open: false,
                existing: null,
                preset: null,
                returnToSession: null,
              })
            }
            onBack={
              holidayEventFormState.returnToSession
                ? () => {
                    const prevSession = holidayEventFormState.returnToSession!;
                    setHolidayEventFormState({
                      open: false,
                      existing: null,
                      preset: null,
                      returnToSession: null,
                    });
                    setSessionFormState({ open: true, existing: prevSession });
                  }
                : undefined
            }
            existing={holidayEventFormState.existing}
            preset={holidayEventFormState.preset}
            holidayTypes={holidayTypes}
            classes={scopedClasses}
            schedules={scopedSchedules}
            onSave={handleSaveHolidayEvent}
            onDelete={handleDeleteHolidayEvent}
          />
        )}

        {importOpen && (
          <ImportSheet
            open={importOpen}
            onClose={() => setImportOpen(false)}
            classes={scopedClasses}
            people={scopedPeople}
            onConfirmImport={handleConfirmImport}
            onConfirmBatchImport={handleConfirmBatchImport}
            onToast={showToast}
          />
        )}

        {yearEndState.open && (
          <YearEndSheet
            open={yearEndState.open}
            onClose={() => setYearEndState({ open: false, classId: null, singlePersonId: null })}
            classId={yearEndState.classId}
            singlePersonId={yearEndState.singlePersonId}
            classes={scopedClasses}
            people={scopedPeople}
            onSubmit={handleYearEndSubmit}
          />
        )}

        {Boolean(addStudentsCls) && (
          <AddStudentsToClassSheet
            open={Boolean(addStudentsCls)}
            onClose={() => setAddStudentsClassId(null)}
            cls={addStudentsCls}
            classes={scopedClasses}
            people={scopedPeople}
            onConfirmAdd={handleConfirmAddStudents}
            onCreateNewStudent={(cid) => {
              setAddStudentsClassId(null);
              setPersonFormState({
                open: true,
                existing: null,
                defaultIsStaff: false,
                presetClassId: cid,
              });
            }}
          />
        )}

        {Boolean(qrBatchClassId) && (
          <QrBatchExportSheet
            open={Boolean(qrBatchClassId)}
            onClose={() => setQrBatchClassId(null)}
            cls={qrBatchCls}
            allStudents={allStudentList}
            classes={scopedClasses}
            initialDivision={activeTab === 'classes' ? classesDiv : studentDiv}
            onToast={showToast}
          />
        )}
      </Suspense>

      <FilterSheet
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        selectedDiv={studentDiv}
        selectedGrade={studentGrade}
        selectedClass={studentClass}
        sort={studentSort}
        classes={scopedClasses}
        people={scopedPeople}
        onChangeSort={setStudentSort}
        onChangeGrade={(g) => {
          setStudentGrade(g);
          setStudentClass('ALL');
        }}
        onChangeClass={setStudentClass}
        onReset={() => {
          setStudentGrade('ALL');
          setStudentClass('ALL');
          setStudentSort('NAME_ASC');
        }}
      />

      <ExportClassSheet
        cls={exportCls}
        students={
          exportCls
            ? scopedPeople.filter(
                (p) => !PERSON_TYPES[p.personType].isStaff && p.classId === exportCls.id,
              )
            : []
        }
        onClose={() => setExportClassId(null)}
        onOpenBatchQr={() => exportCls && setQrBatchClassId(exportCls.id)}
        onToast={showToast}
      />

      <ShareClassSheet
        cls={shareCls}
        students={
          shareCls
            ? scopedPeople.filter((p) => !PERSON_TYPES[p.personType].isStaff && p.classId === shareCls.id)
            : []
        }
        staff={
          shareCls
            ? scopedPeople.filter(
                (p) =>
                  PERSON_TYPES[p.personType].isStaff &&
                  (p.assignedClasses || []).includes(shareCls.id),
              )
            : []
        }
        onClose={() => setShareClassId(null)}
        onCopy={handleCopy}
      />

      <QrSheet
        person={qrPerson}
        cls={qrPersonCls}
        onClose={() => setQrPersonId(null)}
        onCopy={handleCopy}
        onToast={showToast}
      />

      <ActionMenuSheet
        open={moreMenuState.open}
        title={moreMenuState.title}
        items={moreMenuState.items}
        onClose={() => setMoreMenuState((s) => ({ ...s, open: false }))}
      />

      <InfoSheet infoKey={infoKey} onClose={() => setInfoKey(null)} />

      <NotificationsSheet
        open={notificationsOpen}
        onClose={() => setNotificationsOpen(false)}
        items={notifications}
      />

      <NavHistorySheet
        open={navHistoryOpen}
        onClose={() => setNavHistoryOpen(false)}
        entries={navHistoryEntries}
        onJumpHome={() => selectMainTab('home')}
        onJumpToDepth={jumpToStackDepth}
      />

      <ConfirmSheet
        open={dangerConfirm.open}
        onClose={() => setDangerConfirm((d) => ({ ...d, open: false }))}
        title={dangerConfirm.title}
        description={dangerConfirm.description}
        variant="danger"
        confirmLabel={dangerConfirm.confirmLabel}
        onConfirm={dangerConfirm.onConfirm}
      />

      <BackToTopButton hasBottomNav={showMainNav} />

      <Toast message={toastMsg} />
    </div>
  );
}
export default App;
