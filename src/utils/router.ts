import type {
  AppTab,
  ClassDetailTabKey,
  ParishClass,
  Person,
  ProfileTabKey,
  SubView,
} from '../types/parish';
import { getDisplayWithSaint } from './formatters';

export type ActiveSubView = Exclude<SubView, null>;

export interface AppRouteState {
  activeTab: AppTab;
  viewStack: ActiveSubView[];
}

export interface HistoryNavState extends AppRouteState {
  __tnttNav: true;
  navIdx: number;
}

const INVITE_QUERY_KEYS = ['invite', 'parish', 'email', 'phone', 'role', 'name'] as const;
const VALID_CLASS_TABS: ClassDetailTabKey[] = ['students', 'attendance', 'info'];
const VALID_PROFILE_TABS: ProfileTabKey[] = ['overview', 'attendance', 'sacraments'];

export function isHistoryNavState(state: unknown): state is HistoryNavState {
  if (!state || typeof state !== 'object') return false;
  const s = state as Record<string, unknown>;
  return s.__tnttNav === true && typeof s.activeTab === 'string' && Array.isArray(s.viewStack);
}

/**
 * Convert current activeTab + top subview into a clean browser pathname + query string.
 * Preserves incoming invite query parameters if present in currentSearch.
 */
export function buildRouteUrl(
  activeTab: AppTab,
  topSubView: ActiveSubView | null,
  currentSearch = '',
): string {
  let pathname = '/';
  const params = new URLSearchParams();

  if (!topSubView) {
    switch (activeTab) {
      case 'home':
        pathname = '/';
        break;
      case 'classes':
        pathname = '/lop-hoc';
        break;
      case 'schedule':
        pathname = '/lich-hoc';
        break;
      case 'account':
        pathname = '/tai-khoan';
        break;
    }
  } else {
    switch (topSubView.type) {
      case 'students':
        pathname = '/thieu-nhi';
        break;
      case 'classDetail':
        pathname = `/lop-hoc/${encodeURIComponent(topSubView.classId)}`;
        if (topSubView.initialTab && topSubView.initialTab !== 'students') {
          params.set('tab', topSubView.initialTab);
        }
        if (topSubView.selectedDate) {
          params.set('date', topSubView.selectedDate);
        }
        break;
      case 'profile':
        pathname = `/ho-so/${encodeURIComponent(topSubView.personId)}`;
        if (topSubView.initialTab && topSubView.initialTab !== 'overview') {
          params.set('tab', topSubView.initialTab);
        }
        break;
      case 'attendanceSession':
        pathname = `/diem-danh/${encodeURIComponent(topSubView.sessionId)}`;
        if (topSubView.classId) {
          params.set('classId', topSubView.classId);
        }
        break;
      case 'staff':
        pathname = '/ban-giao-ly';
        break;
      case 'holidays':
        pathname = '/ngay-nghi';
        break;
      case 'saints':
        pathname = '/ten-thanh';
        break;
      case 'settings':
        pathname = '/cai-dat';
        break;
      case 'guide':
        pathname = '/huong-dan';
        break;
      case 'accountProfile':
        pathname = '/tai-khoan/ho-so';
        break;
      case 'accountClasses':
        pathname = '/tai-khoan/lop-phu-trach';
        break;
      case 'accessControl':
        pathname = '/phan-quyen';
        break;
    }
  }

  // Keep invite query params untouched until clearInviteParamsFromUrl removes them
  if (currentSearch) {
    const existing = new URLSearchParams(currentSearch);
    if (existing.get('invite') === '1') {
      INVITE_QUERY_KEYS.forEach((k) => {
        const v = existing.get(k);
        if (v !== null && !params.has(k)) params.set(k, v);
      });
    }
  }

  const qs = params.toString();
  return qs ? `${pathname}?${qs}` : pathname;
}

/**
 * Parse browser pathname + search into initial activeTab and viewStack.
 */
export function parseRouteFromLocation(
  pathname: string,
  search = '',
  hasIncomingInvite = false,
): AppRouteState {
  const normalized = pathname.replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(search);

  if (normalized === '/' || normalized === '/trang-chu') {
    return { activeTab: hasIncomingInvite ? 'account' : 'home', viewStack: [] };
  }
  if (normalized === '/lop-hoc') {
    return { activeTab: 'classes', viewStack: [] };
  }
  if (normalized === '/lich-hoc') {
    return { activeTab: 'schedule', viewStack: [] };
  }
  if (normalized === '/tai-khoan') {
    return { activeTab: 'account', viewStack: [] };
  }
  if (normalized === '/thieu-nhi') {
    return { activeTab: 'home', viewStack: [{ type: 'students' }] };
  }
  if (normalized === '/ban-giao-ly') {
    return { activeTab: 'home', viewStack: [{ type: 'staff' }] };
  }
  if (normalized === '/ngay-nghi') {
    return { activeTab: 'schedule', viewStack: [{ type: 'holidays' }] };
  }
  if (normalized === '/ten-thanh') {
    return { activeTab: 'account', viewStack: [{ type: 'saints' }] };
  }
  if (normalized === '/cai-dat') {
    return { activeTab: 'account', viewStack: [{ type: 'settings' }] };
  }
  if (normalized === '/huong-dan') {
    return { activeTab: 'home', viewStack: [{ type: 'guide' }] };
  }
  if (normalized === '/tai-khoan/ho-so') {
    return { activeTab: 'account', viewStack: [{ type: 'accountProfile' }] };
  }
  if (normalized === '/tai-khoan/lop-phu-trach') {
    return { activeTab: 'account', viewStack: [{ type: 'accountClasses' }] };
  }
  if (normalized === '/phan-quyen') {
    return { activeTab: 'account', viewStack: [{ type: 'accessControl' }] };
  }

  // Dynamic routes
  if (normalized.startsWith('/lop-hoc/')) {
    const rawId = normalized.slice('/lop-hoc/'.length);
    if (rawId) {
      const classId = decodeURIComponent(rawId);
      const rawTab = params.get('tab') as ClassDetailTabKey | null;
      const initialTab = rawTab && VALID_CLASS_TABS.includes(rawTab) ? rawTab : undefined;
      const selectedDate = params.get('date') || undefined;
      return {
        activeTab: 'classes',
        viewStack: [
          {
            type: 'classDetail',
            classId,
            ...(initialTab ? { initialTab } : {}),
            ...(selectedDate ? { selectedDate } : {}),
          },
        ],
      };
    }
  }

  if (normalized.startsWith('/ho-so/')) {
    const rawId = normalized.slice('/ho-so/'.length);
    if (rawId) {
      const personId = decodeURIComponent(rawId);
      const rawTab = params.get('tab') as ProfileTabKey | null;
      const initialTab = rawTab && VALID_PROFILE_TABS.includes(rawTab) ? rawTab : undefined;
      return {
        activeTab: 'home',
        viewStack: [
          {
            type: 'profile',
            personId,
            ...(initialTab ? { initialTab } : {}),
          },
        ],
      };
    }
  }

  if (normalized.startsWith('/diem-danh/')) {
    const rawId = normalized.slice('/diem-danh/'.length);
    if (rawId) {
      const sessionId = decodeURIComponent(rawId);
      const classId = params.get('classId') || null;
      return {
        activeTab: 'schedule',
        viewStack: [{ type: 'attendanceSession', sessionId, classId }],
      };
    }
  }

  return { activeTab: hasIncomingInvite ? 'account' : 'home', viewStack: [] };
}

export function getDocumentTitleForRoute(
  activeTab: AppTab,
  topSubView: ActiveSubView | null,
  classes: ParishClass[],
  people: Person[],
): string {
  const brand = 'Đoàn TNTT Thuận Phát';
  if (!topSubView) {
    switch (activeTab) {
      case 'home':
        return `${brand} · Quản Lý Thiếu Nhi & Giáo Lý`;
      case 'classes':
        return `Lớp học · ${brand}`;
      case 'schedule':
        return `Lịch học & Điểm danh · ${brand}`;
      case 'account':
        return `Tài khoản · ${brand}`;
    }
  }
  switch (topSubView.type) {
    case 'students':
      return `Thiếu nhi · ${brand}`;
    case 'classDetail': {
      const cls = classes.find((c) => c.id === topSubView.classId);
      return `${cls ? cls.name : 'Chi tiết lớp học'} · ${brand}`;
    }
    case 'profile': {
      const p = people.find((x) => x.id === topSubView.personId);
      return `${p ? getDisplayWithSaint(p) : 'Chi tiết hồ sơ'} · ${brand}`;
    }
    case 'attendanceSession':
      return `Điểm danh buổi học · ${brand}`;
    case 'staff':
      return `Ban Giáo Lý · ${brand}`;
    case 'holidays':
      return `Ngày nghỉ lễ · ${brand}`;
    case 'saints':
      return `Tên Thánh & Bổn mạng · ${brand}`;
    case 'settings':
      return `Cài đặt · ${brand}`;
    case 'guide':
      return `Hướng dẫn sử dụng · ${brand}`;
    case 'accountProfile':
      return `Hồ sơ tài khoản · ${brand}`;
    case 'accountClasses':
      return `Lớp đang phụ trách · ${brand}`;
    case 'accessControl':
      return `Phân quyền & Thành viên · ${brand}`;
  }
}
