import { invoke } from '@tauri-apps/api/core';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useLocation, useNavigate as useRouterNavigate } from 'react-router-dom';
import {
  AVAILABLE_MONTHS,
  CURRENT_MONTH_VALUE,
  INITIAL_AUDIT_LOGS,
  INITIAL_CRITERIA,
  INITIAL_NOTIFICATIONS,
  INITIAL_SCORES,
  INITIAL_SUBJECTS,
  INITIAL_SYSTEM_LOGS,
  INITIAL_THRESHOLD_AUDITS,
  INITIAL_THRESHOLDS,
  INITIAL_USERS,
  MAIN_ADMIN_SCOPE,
  ORG_UNITS,
  SUPER_ADMIN_USER,
  SYSTEM_ADMIN_SCOPE,
} from '../data/initialData';
import {
  ApiError,
  apiAppendSystemLog,
  apiCheckSession,
  apiCreateCriterion,
  apiCreateOrgUnit,
  apiCreateSubject,
  apiCreateUser,
  apiDeleteCriterion,
  apiDeleteOrgUnit,
  apiDeleteSubject,
  apiDeleteSubjects,
  apiLogin,
  apiMarkNotificationsRead,
  apiRenameOrgUnit,
  apiResetCriteria,
  apiUpdateCriterion,
  apiUpdateSubject,
  apiUpdateThresholds,
  apiUpdateUser,
  apiUpsertScore,
  fetchBootstrapState,
  fetchPublicOrgUnits,
  getAuthToken,
  getRememberLogin,
  IS_TAURI,
  setAuthToken,
  setRememberLogin,
  type BackendStatePayload,
} from '../utils/apiClient';
import { sanitizePersisted } from '../utils/sanitizeState';
import { formatUserScopes, hasSystemWideScope, parseUserScopes, userHasScope } from '../utils/scopeUtils';
import { capitalizePersonName, capitalizeSentence, normalizeUsername, validateFullName, validateUsername } from '../utils/textFormat';
import {
  buildRuleFromTiers,
  describeThresholdChanges,
  formatThresholdSummary,
  getNormalizedTiers,
  toneToClassificationKey,
} from '../utils/thresholdUtils';
import type {
  AuditLogEntry,
  ClassificationResult,
  CriteriaScoreBreakdown,
  CriterionItem,
  NotificationItem,
  RoleType,
  RouteId,
  ScoreEntry,
  ScoreEvent,
  SubjectRecord,
  SystemLogCategory,
  SystemLogEntry,
  SystemUser,
  ThresholdAuditEntry,
  ThresholdConfig,
  ThresholdRule,
} from '../types/emulation';

interface ToastAction {
  label: string;
  onClick: () => void;
}

interface ToastState {
  message: string;
  tone: 'info' | 'success' | 'error';
  id: number;
  action?: ToastAction;
}

interface NavigateOptions {
  subjectId?: string;
  scrollToId?: string;
  clearHistory?: boolean;
  navSection?: 'default' | 'settings' | 'thresholds';
}

interface NavigationEntry {
  route: RouteId;
  subjectId?: string;
  navSection?: 'default' | 'settings' | 'thresholds';
  scrollY?: number;
}

const ROUTE_LABELS: Record<RouteId, string> = {
  login: 'Đăng nhập',
  dashboard: 'Tổng quan',
  scoring: 'Chấm điểm thi đua',
  subjects: 'Danh sách quân nhân',
  'subject-detail': 'Chi tiết quân nhân',
  personnel: 'Danh sách quân nhân',
  'personnel-detail': 'Hồ sơ quân nhân',
  'personnel-form': 'Thông tin quân nhân',
  classification: 'Xếp loại nhiệm vụ',
  thresholds: 'Thiết lập ngưỡng',
  report: 'Báo cáo xếp loại',
  history: 'Lịch sử chấm điểm',
  criteria: 'Quản lý tiêu chí',
  'criterion-form': 'Thông tin tiêu chí',
  users: 'Quản lý tài khoản',
  'user-form': 'Thông tin tài khoản',
  profile: 'Hồ sơ cá nhân',
  settings: 'Cài đặt',
  'system-log': 'Nhật ký hệ thống',
};

const ROUTE_PATHS: Record<RouteId, string> = {
  login: '/dang-nhap',
  dashboard: '/tong-quan',
  scoring: '/cham-diem-thi-dua',
  subjects: '/doi-tuong-thi-dua',
  'subject-detail': '/doi-tuong-thi-dua',
  personnel: '/danh-sach-quan-nhan',
  'personnel-detail': '/danh-sach-quan-nhan',
  'personnel-form': '/danh-sach-quan-nhan',
  classification: '/xep-loai-nhiem-vu',
  thresholds: '/thiet-lap-nguong',
  report: '/bao-cao-xep-loai',
  history: '/lich-su-cham-diem',
  criteria: '/quan-ly-tieu-chi',
  'criterion-form': '/quan-ly-tieu-chi',
  users: '/quan-ly-tai-khoan',
  'user-form': '/quan-ly-tai-khoan',
  profile: '/ho-so-ca-nhan',
  settings: '/cai-dat',
  'system-log': '/nhat-ky-he-thong',
};

function buildUrlForRoute(
  route: RouteId,
  options?: { subjectId?: string; scrollToId?: string },
): string {
  const basePath = ROUTE_PATHS[route] || '/tong-quan';
  const subjectId = options?.subjectId?.trim();

  let path = basePath;
  if (
    subjectId &&
    (route === 'scoring' || route === 'subject-detail' || route === 'personnel-detail')
  ) {
    path = `${basePath}/${encodeURIComponent(subjectId)}`;
  } else if (route === 'user-form' || route === 'criterion-form' || route === 'personnel-form') {
    path = subjectId
      ? `${basePath}/chinh-sua/${encodeURIComponent(subjectId)}`
      : `${basePath}/tao-moi`;
  } else if (route === 'subject-detail') {
    path = '/doi-tuong-thi-dua/chi-tiet';
  } else if (route === 'personnel-detail') {
    path = '/danh-sach-quan-nhan/ho-so';
  }

  const hash = options?.scrollToId ? `#${options.scrollToId}` : '';

  return `${path}${hash}`;
}

function parseLocationToRoute(
  pathname: string,
  hash: string,
): {
  route: RouteId;
  subjectId: string;
  navSection: 'default' | 'settings' | 'thresholds';
  scrollToId?: string;
} {
  const cleanPath = (pathname || '/').replace(/\/+$/, '') || '/';
  const cleanHash = (hash || '').replace(/^#/, '');

  if (cleanPath === '/' || cleanPath === '/tong-quan') {
    return { route: 'dashboard', subjectId: '', navSection: 'default' };
  }
  if (cleanPath === '/dang-nhap') {
    return { route: 'login', subjectId: '', navSection: 'default' };
  }
  if (cleanPath === '/cham-diem-thi-dua' || cleanPath === '/cham-diem') {
    return { route: 'scoring', subjectId: '', navSection: 'default' };
  }
  if (cleanPath === '/lich-su-cham-diem' || cleanPath === '/cham-diem/lich-su') {
    return { route: 'history', subjectId: '', navSection: 'default' };
  }
  if (cleanPath.startsWith('/cham-diem-thi-dua/')) {
    const id = decodeURIComponent(cleanPath.slice('/cham-diem-thi-dua/'.length));
    return { route: 'scoring', subjectId: id, navSection: 'default' };
  }
  if (cleanPath.startsWith('/cham-diem/')) {
    const id = decodeURIComponent(cleanPath.slice('/cham-diem/'.length));
    return { route: 'scoring', subjectId: id, navSection: 'default' };
  }
  if (cleanPath === '/doi-tuong-thi-dua' || cleanPath === '/doi-tuong') {
    return { route: 'subjects', subjectId: '', navSection: 'default' };
  }
  if (cleanPath.startsWith('/doi-tuong-thi-dua/')) {
    const seg = decodeURIComponent(cleanPath.slice('/doi-tuong-thi-dua/'.length));
    return {
      route: 'subject-detail',
      subjectId: seg === 'chi-tiet' ? '' : seg,
      navSection: 'default',
    };
  }
  if (cleanPath.startsWith('/doi-tuong/')) {
    const seg = decodeURIComponent(cleanPath.slice('/doi-tuong/'.length));
    return {
      route: 'subject-detail',
      subjectId: seg === 'chi-tiet' ? '' : seg,
      navSection: 'default',
    };
  }
  if (cleanPath === '/danh-sach-quan-nhan/tao-moi') {
    return { route: 'personnel-form', subjectId: '', navSection: 'default' };
  }
  if (cleanPath.startsWith('/danh-sach-quan-nhan/chinh-sua/')) {
    const id = decodeURIComponent(cleanPath.slice('/danh-sach-quan-nhan/chinh-sua/'.length));
    return { route: 'personnel-form', subjectId: id, navSection: 'default' };
  }
  if (cleanPath === '/danh-sach-quan-nhan' || cleanPath === '/quan-ly-doi-tuong') {
    return { route: 'personnel', subjectId: '', navSection: 'default' };
  }
  if (cleanPath.startsWith('/danh-sach-quan-nhan/')) {
    const seg = decodeURIComponent(cleanPath.slice('/danh-sach-quan-nhan/'.length));
    return {
      route: 'personnel-detail',
      subjectId: seg === 'ho-so' ? '' : seg,
      navSection: 'default',
    };
  }
  if (cleanPath.startsWith('/quan-ly-doi-tuong/')) {
    const seg = decodeURIComponent(cleanPath.slice('/quan-ly-doi-tuong/'.length));
    return {
      route: 'personnel-detail',
      subjectId: seg === 'ho-so' ? '' : seg,
      navSection: 'default',
    };
  }
  if (cleanPath === '/xep-loai-nhiem-vu' || cleanPath === '/xep-loai') {
    return { route: 'classification', subjectId: '', navSection: 'default' };
  }
  if (cleanPath === '/thiet-lap-nguong') {
    return {
      route: 'thresholds',
      subjectId: '',
      navSection: 'thresholds',
      scrollToId: 'thiet-lap-nguong',
    };
  }
  if (cleanPath === '/bao-cao-xep-loai' || cleanPath === '/xep-loai/bao-cao') {
    return { route: 'report', subjectId: '', navSection: 'default' };
  }
  if (cleanPath === '/quan-ly-tieu-chi/tao-moi') {
    return { route: 'criterion-form', subjectId: '', navSection: 'default' };
  }
  if (cleanPath.startsWith('/quan-ly-tieu-chi/chinh-sua/')) {
    const id = decodeURIComponent(cleanPath.slice('/quan-ly-tieu-chi/chinh-sua/'.length));
    return { route: 'criterion-form', subjectId: id, navSection: 'default' };
  }
  if (cleanPath === '/quan-ly-tieu-chi' || cleanPath === '/tieu-chi') {
    return { route: 'criteria', subjectId: '', navSection: 'default' };
  }
  if (cleanPath === '/quan-ly-tai-khoan/tao-moi') {
    return { route: 'user-form', subjectId: '', navSection: 'default' };
  }
  if (cleanPath.startsWith('/quan-ly-tai-khoan/chinh-sua/')) {
    const id = decodeURIComponent(cleanPath.slice('/quan-ly-tai-khoan/chinh-sua/'.length));
    return { route: 'user-form', subjectId: id, navSection: 'default' };
  }
  if (cleanPath === '/quan-ly-tai-khoan' || cleanPath === '/tai-khoan') {
    return { route: 'users', subjectId: '', navSection: 'default' };
  }
  if (cleanPath === '/ho-so-ca-nhan' || cleanPath === '/ho-so') {
    return { route: 'profile', subjectId: '', navSection: 'default' };
  }
  if (cleanPath === '/cai-dat') {
    const isThresh = cleanHash === 'thiet-lap-nguong';
    return {
      route: 'settings',
      subjectId: '',
      navSection: isThresh ? 'thresholds' : 'default',
      scrollToId: cleanHash || undefined,
    };
  }
  if (cleanPath === '/nhat-ky-he-thong') {
    return { route: 'system-log', subjectId: '', navSection: 'default' };
  }

  return { route: 'dashboard', subjectId: '', navSection: 'default' };
}

export function getRouteLabel(route: RouteId): string {
  return ROUTE_LABELS[route] || 'Tổng quan';
}

interface AppDataContextValue {
  isAuthenticated: boolean;
  role: RoleType;
  isAdmin: boolean;
  isAccountAdmin: boolean;
  isSuperAdmin: boolean;
  currentUser: SystemUser | undefined;
  currentUserName: string;
  currentUserRoleLabel: string;
  currentUserInitials: string;
  currentRoute: RouteId;
  previousRoute: RouteId | null;
  activeNavSection: 'default' | 'settings' | 'thresholds';
  selectedSubjectId: string;
  selectedMonth: string;
  selectedMonthLabel: string;
  selectedMonthShort: string;
  globalSearch: string;
  subjects: SubjectRecord[];
  scores: ScoreEntry[];
  auditLogs: AuditLogEntry[];
  criteria: CriterionItem[];
  users: SystemUser[];
  orgUnits: string[];
  thresholds: ThresholdConfig;
  thresholdAudits: ThresholdAuditEntry[];
  notifications: NotificationItem[];
  systemLogs: SystemLogEntry[];
  toast: ToastState | null;
  isAppBooting: boolean;
  isNavigating: boolean;
  isCrudLoading: boolean;
  crudLoadingLabel: string;
  theme: 'light' | 'dark';

  setTheme: (theme: 'light' | 'dark') => void;
  toggleTheme: () => void;
  setRole: (role: RoleType) => void;
  setSelectedMonth: (month: string) => void;
  setGlobalSearch: (q: string) => void;
  navigate: (route: RouteId, options?: NavigateOptions) => void;
  goBack: (fallbackRoute?: RouteId) => void;
  login: (
    username: string,
    password: string,
    unit?: string,
    rememberMe?: boolean,
  ) => Promise<{ ok: boolean; error?: string }>;
  logout: () => void;
  showToast: (message: string, tone?: 'info' | 'success' | 'error', action?: ToastAction) => void;
  pauseToast: () => void;
  resumeToast: () => void;
  dismissToast: () => void;
  markAllNotificationsRead: () => void;

  saveScoreRecord: (payload: {
    subjectId: string;
    period: string;
    criteria: CriteriaScoreBreakdown;
    selfCriteria?: CriteriaScoreBreakdown;
    criterionNotes?: Record<string, string>;
    article14Violation?: boolean;
    article14Items?: string[];
    events: ScoreEvent[];
    reason: string;
    finalScore: number;
  }) => { ok: boolean; error?: string };

  addSubject: (record: Omit<SubjectRecord, 'id' | 'changes'>, options?: { suppressLoading?: boolean }) => Promise<{ ok: boolean; error?: string }>;
  updateSubject: (id: string, record: Partial<SubjectRecord>) => void;
  transferSubject: (id: string, dateVN: string, dest: string, reason: string) => void;
  archiveSubject: (id: string) => void;
  deleteSubject: (id: string) => Promise<{ ok: boolean; error?: string }>;
  deleteSubjects: (ids: string[]) => Promise<{ ok: boolean; error?: string }>;

  addCriterion: (item: Omit<CriterionItem, 'id'>) => void;
  updateCriterion: (id: string, updates: Partial<Omit<CriterionItem, 'id'>>) => void;
  deleteCriterion: (id: string) => void;
  toggleCriterion: (id: string) => void;
  resetDefaultCriteria: () => void;

  addUser: (user: Omit<SystemUser, 'id' | 'roleKey'>) => { ok: boolean; error?: string };
  updateUser: (
    id: string,
    updates: Partial<Omit<SystemUser, 'id' | 'roleKey'>>,
  ) => { ok: boolean; error?: string };
  toggleUserActive: (id: string) => void;
  updateCurrentProfile: (updates: {
    username: string;
    name: string;
    scope: string;
    avatarUrl?: string;
  }) => { ok: boolean; error?: string };

  addOrgUnit: (name: string, parentName?: string | null) => { ok: boolean; error?: string };
  updateOrgUnit: (prevName: string, nextName: string, parentName?: string | null) => { ok: boolean; error?: string };
  deleteOrgUnit: (name: string, descendants?: string[]) => { ok: boolean; error?: string };

  updateThresholdRule: (scope: 'individual' | 'collective', rule: ThresholdRule) => void;
  classifyScore: (
    score: number,
    subjectType: 'Cá nhân' | 'Tập thể',
    article14Violation?: boolean,
  ) => ClassificationResult;
  computeFinalScore: (
    criteriaSum: number,
    bonus: number,
    penalty: number,
  ) => number;
}

const STORAGE_KEY = 'td_app_state_v3';
const LEGACY_STORAGE_KEYS = ['td_app_state_v2', 'td_app_state_v1'] as const;
const THEME_STORAGE_KEY = 'td_theme';
// Bản Tauri: dữ liệu nghiệp vụ luôn lấy từ máy chủ API (SQLite nằm trên máy chủ).
// localStorage chỉ giữ phiên đăng nhập, không cache hồ sơ trên máy trạm.

const AppDataContext = createContext<AppDataContextValue | null>(null);

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

function getNowTimestamp(): string {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = now.getFullYear();
  const hh = String(now.getHours()).padStart(2, '0');
  const min = String(now.getMinutes()).padStart(2, '0');
  return `${dd}/${mm}/${yyyy} ${hh}:${min}`;
}

function getTodayVN(): string {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = now.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

interface PersistedState {
  isAuthenticated?: boolean;
  role?: RoleType;
  loggedInUsername?: string;
  subjects?: SubjectRecord[];
  scores?: ScoreEntry[];
  auditLogs?: AuditLogEntry[];
  criteria?: CriterionItem[];
  users?: SystemUser[];
  orgUnits?: string[];
  thresholds?: ThresholdConfig;
  thresholdAudits?: ThresholdAuditEntry[];
  notifications?: NotificationItem[];
  systemLogs?: SystemLogEntry[];
  usersSampleSeeded?: boolean;
  defaultEventsCleared?: boolean;
  thresholdSamplesCleared?: boolean;
  fiveTierThresholdApplied?: boolean;
  khtGrayApplied?: boolean;
  sampleDataRemoved?: boolean;
}

function loadPersistedRaw(): PersistedState {
  try {
    const raw = !IS_TAURI
      ? localStorage.getItem(STORAGE_KEY)
      : getRememberLogin()
        ? localStorage.getItem(STORAGE_KEY)
        : sessionStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as PersistedState;
    }
    const v2Raw = (!IS_TAURI || getRememberLogin()) ? localStorage.getItem(LEGACY_STORAGE_KEYS[0]) : null;
    if (v2Raw) {
      const legacy = JSON.parse(v2Raw) as PersistedState;
      return {
        isAuthenticated: legacy.isAuthenticated,
        role: legacy.role,
        loggedInUsername: legacy.loggedInUsername,
        criteria: legacy.criteria,
        thresholds: legacy.thresholds,
        thresholdAudits: legacy.thresholdAudits,
        users: legacy.users,
      };
    }
    const v1Raw = (!IS_TAURI || getRememberLogin()) ? localStorage.getItem(LEGACY_STORAGE_KEYS[1]) : null;
    if (v1Raw) {
      const legacy = JSON.parse(v1Raw) as PersistedState;
      return {
        isAuthenticated: legacy.isAuthenticated,
        role: legacy.role,
        loggedInUsername: legacy.loggedInUsername,
        users: legacy.users,
      };
    }
  } catch {
    // ignore storage errors
  }
  return {};
}

function loadPersisted(): PersistedState {
  const data = sanitizePersisted(loadPersistedRaw());
  // Chỉ dọn bộ dữ liệu demo cũ đã biết (100 tài khoản mã usr-N),
  // không đụng tới dữ liệu thực tế nếu người dùng đã tự nhập.
  const hasLegacyDemoUsers = Array.isArray(data.users) &&
    data.users.length >= 50 &&
    data.users.filter((u: SystemUser) => /^usr-\d+$/.test(u.id)).length >= 50;
  if (hasLegacyDemoUsers && !data.sampleDataRemoved) {
    data.orgUnits = [];
    data.subjects = [];
    data.scores = [];
    data.auditLogs = [];
    data.notifications = [];
    data.systemLogs = [];
    data.users = (data.users ?? []).filter((u: SystemUser) =>
      u.id === 'usr-admin' || u.id === 'usr-super-admin' ||
      u.username === 'admin' || u.username === 'taipro'
    );
    data.sampleDataRemoved = true;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch { /* ignore */ }
  }
  if (!IS_TAURI) return data;
  // Chỉ khôi phục trạng thái xác thực khi người dùng chủ động bật "Ghi nhớ đăng nhập".
  // Mọi dữ liệu nghiệp vụ vẫn không được khôi phục từ localStorage ở bản Tauri.
  return {
    ...(getRememberLogin() ? { isAuthenticated: data.isAuthenticated } : {}),
    role: data.role,
    loggedInUsername: data.loggedInUsername,
  };
}

export function AppDataProvider({ children }: { children: React.ReactNode }) {
  const routerNavigate = useRouterNavigate();
  const location = useLocation();
  const persisted = useMemo(() => loadPersisted(), []);

  const initialLocation = useMemo(() => {
    if (!persisted.isAuthenticated) {
      return {
        route: 'login' as RouteId,
        subjectId: '',
        navSection: 'default' as const,
      };
    }
    const parsed =
      typeof window !== 'undefined'
        ? parseLocationToRoute(window.location.pathname, window.location.hash)
        : { route: 'dashboard' as RouteId, subjectId: '', navSection: 'default' as const };
    const effectiveRole = persisted.role ?? 'reviewer';
    const isRestricted =
      parsed.route === 'system-log' ||
      parsed.route === 'settings' ||
      parsed.route === 'thresholds' ||
      parsed.route === 'user-form' ||
      parsed.route === 'criterion-form';
    if (parsed.route === 'login' || (isRestricted && effectiveRole !== 'reviewer')) {
      return {
        route: 'dashboard' as RouteId,
        subjectId: '',
        navSection: 'default' as const,
      };
    }
    return parsed;
  }, [persisted.isAuthenticated, persisted.role]);

  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(
    persisted.isAuthenticated ?? false,
  );
  const [role, setRoleState] = useState<RoleType>(persisted.role ?? 'reviewer');
  const [loggedInUsername, setLoggedInUsername] = useState<string>(
    persisted.loggedInUsername ?? 'hoang.nam',
  );
  // React Router location is the single source of truth for the active route.
  const currentRoute = parseLocationToRoute(location.pathname, location.hash).route;
  const [historyStack, setHistoryStack] = useState<NavigationEntry[]>([]);
  const pendingScrollRestoreRef = useRef<number | null>(null);
  const [activeNavSection, setActiveNavSection] = useState<'default' | 'settings' | 'thresholds'>(
    initialLocation.navSection,
  );

  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(initialLocation.subjectId);
  const [selectedMonth, setSelectedMonth] = useState<string>(CURRENT_MONTH_VALUE);
  const [globalSearch, setGlobalSearch] = useState<string>('');

  const [subjects, setSubjects] = useState<SubjectRecord[]>(
    persisted.subjects ?? (IS_TAURI ? [] : INITIAL_SUBJECTS),
  );
  const [scores, setScores] = useState<ScoreEntry[]>(() => {
    if (!persisted.scores) return IS_TAURI ? [] : INITIAL_SCORES;
    const normalizedScores = persisted.scores.map((sc) => ({ ...sc, status: 'Đã lưu' as const }));
    if (persisted.defaultEventsCleared) return normalizedScores;
    const seedEventIds = new Set([
      'ev-101',
      'ev-102',
      'ev-103',
      'ev-104',
      'ev-105',
      'ev-106',
      'ev-107',
      'ev-201',
    ]);
    return normalizedScores.map((sc) => {
      const hadSeed = sc.events.some((ev) => seedEventIds.has(ev.id));
      if (!hadSeed) return sc;
      const nextEvents = sc.events.filter((ev) => !seedEventIds.has(ev.id));
      const criteriaSum = Object.values(sc.criteria).reduce((acc, v) => acc + (v ?? 0), 0);
      const bonus = Math.min(
        5,
        nextEvents.filter((e) => e.points >= 0).reduce((acc, e) => acc + e.points, 0),
      );
      const penalty = nextEvents
        .filter((e) => e.points < 0)
        .reduce((acc, e) => acc + Math.abs(e.points), 0);
      const nextFinal = Math.max(
        0,
        Math.round((criteriaSum + bonus - penalty) * 10) / 10,
      );
      return {
        ...sc,
        events: nextEvents,
        finalScore: nextFinal,
      };
    });
  });
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(
    persisted.auditLogs ?? (IS_TAURI ? [] : INITIAL_AUDIT_LOGS),
  );
  const [criteria, setCriteria] = useState<CriterionItem[]>(
    persisted.criteria ?? (IS_TAURI ? [] : INITIAL_CRITERIA),
  );
  const [orgUnits, setOrgUnits] = useState<string[]>(() => {
    if (Array.isArray(persisted.orgUnits) && persisted.orgUnits.length > 0) {
      return persisted.orgUnits;
    }
    return [...ORG_UNITS];
  });
  const [users, setUsers] = useState<SystemUser[]>(() => {
    const activeOrgUnits =
      Array.isArray(persisted.orgUnits) && persisted.orgUnits.length > 0
        ? persisted.orgUnits
        : [...ORG_UNITS];
    const normalizeScope = (rawScope?: string): string => {
      const parts = parseUserScopes(rawScope);
      const matched: string[] = [];
      for (const part of parts) {
        const exact = activeOrgUnits.find((unit) => unit === part);
        if (exact) {
          matched.push(exact);
          continue;
        }
        const ci = activeOrgUnits.find((unit) => unit.toLowerCase() === part.toLowerCase());
        if (ci) {
          matched.push(ci);
          continue;
        }
        const matchedPrefix = activeOrgUnits.find((unit) =>
          part.toLowerCase().includes(unit.toLowerCase()),
        );
        if (matchedPrefix) {
          matched.push(matchedPrefix);
        }
      }
      return matched.length > 0 ? formatUserScopes(matched) : MAIN_ADMIN_SCOPE;
    };

    const baseUsers = (() => {
      if (!persisted.users) return IS_TAURI ? [] : INITIAL_USERS;
      const base = persisted.usersSampleSeeded
        ? persisted.users
        : (() => {
            const existingIds = new Set(persisted.users.map((u) => u.id));
            const existingUsernames = new Set(persisted.users.map((u) => u.username.toLowerCase()));
            const missingSamples = INITIAL_USERS.filter(
              (u) => !existingIds.has(u.id) && !existingUsernames.has(u.username.toLowerCase()),
            );
            return [...persisted.users, ...missingSamples];
          })();

      const hasSuperAdmin = base.some(
        (u) =>
          u.id === SUPER_ADMIN_USER.id ||
          u.isSuperAdmin ||
          u.username.toLowerCase() === SUPER_ADMIN_USER.username.toLowerCase(),
      );
      return hasSuperAdmin ? base : [SUPER_ADMIN_USER, ...base];
    })();

    return baseUsers.map((u) => {
      const isMainAdmin =
        u.id === 'usr-admin' || u.username.trim().toLowerCase() === 'admin';
      const isSuper =
        isMainAdmin ||
        u.id === SUPER_ADMIN_USER.id ||
        Boolean(u.isSuperAdmin) ||
        u.username.toLowerCase() === SUPER_ADMIN_USER.username.toLowerCase();
      if (isSuper) {
        return {
          ...u,
          role: 'Quản lý hệ thống' as const,
          roleKey: 'reviewer' as const,
          scope: isMainAdmin ? MAIN_ADMIN_SCOPE : SYSTEM_ADMIN_SCOPE,
          active: true,
          isSuperAdmin: true,
        };
      }
      const isAdminAccount = u.role === 'Quản lý hệ thống' || u.roleKey === 'reviewer';
      return {
        ...u,
        scope: isAdminAccount ? SYSTEM_ADMIN_SCOPE : normalizeScope(u.scope),
      };
    });
  });
  const [thresholds, setThresholds] = useState<ThresholdConfig>(() => {
    if (!persisted.thresholds || !persisted.fiveTierThresholdApplied) {
      return INITIAL_THRESHOLDS;
    }
    if (persisted.khtGrayApplied) {
      return {
        individual: persisted.thresholds.individual,
        collective: persisted.thresholds.individual,
      };
    }
    const migrateRule = (rule: ThresholdConfig['individual']): ThresholdConfig['individual'] => ({
      ...rule,
      tiers: rule.tiers?.map((tier) =>
        (tier.id === 'tier-kht' || tier.key === 'kht') && tier.tone === 'error'
          ? { ...tier, tone: 'neutral' }
          : tier,
      ),
    });
    return {
      individual: migrateRule(persisted.thresholds.individual),
      collective: migrateRule(persisted.thresholds.individual),
    };
  });
  const [thresholdAudits, setThresholdAudits] = useState<ThresholdAuditEntry[]>(() => {
    const base = persisted.thresholdAudits ?? INITIAL_THRESHOLD_AUDITS;
    if (persisted.thresholdSamplesCleared) return base;
    return base.filter((item) => item.id !== 'th-1');
  });
  const [notifications, setNotifications] = useState<NotificationItem[]>(
    persisted.notifications ?? (IS_TAURI ? [] : INITIAL_NOTIFICATIONS),
  );
  const [systemLogs, setSystemLogs] = useState<SystemLogEntry[]>(
    persisted.systemLogs ?? (IS_TAURI ? [] : INITIAL_SYSTEM_LOGS),
  );
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const [isAppBooting, setIsAppBooting] = useState<boolean>(true);
  const [isNavigating, setIsNavigating] = useState<boolean>(false);
  const [isCrudLoading, setIsCrudLoading] = useState<boolean>(false);
  const [crudLoadingLabel, setCrudLoadingLabel] = useState<string>('Đang lưu dữ liệu...');
  const navLoadingTimerRef = useRef<number | null>(null);
  const crudLoadingTimerRef = useRef<number | null>(null);
  const backendHydratedRef = useRef<boolean>(false);

  const canSyncApi = useCallback(
    () => backendHydratedRef.current && Boolean(getAuthToken()),
    [],
  );

  const triggerNavigationLoading = useCallback(() => {
    setIsNavigating(true);
    if (navLoadingTimerRef.current) {
      window.clearTimeout(navLoadingTimerRef.current);
    }
    navLoadingTimerRef.current = window.setTimeout(() => {
      setIsNavigating(false);
    }, 240);
  }, []);

  const triggerCrudLoading = useCallback((label = 'Đang lưu dữ liệu...') => {
    setCrudLoadingLabel(label);
    setIsCrudLoading(true);
    if (crudLoadingTimerRef.current) {
      window.clearTimeout(crudLoadingTimerRef.current);
    }
    crudLoadingTimerRef.current = window.setTimeout(() => {
      setIsCrudLoading(false);
    }, 360);
  }, []);
  const [theme, setThemeState] = useState<'light' | 'dark'>(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const setTheme = useCallback((next: 'light' | 'dark') => {
    setThemeState(next);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const applyBackendState = useCallback((data: BackendStatePayload) => {
    setSubjects(data.subjects);
    setScores(data.scores);
    setAuditLogs(data.auditLogs);
    const safeCriteria =
      sanitizePersisted({ criteria: data.criteria }).criteria ?? INITIAL_CRITERIA;
    setCriteria(safeCriteria);
    setUsers(data.users);
    setOrgUnits(data.orgUnits);
    const sharedRule = data.thresholds.individual ?? data.thresholds.collective;
    setThresholds({ individual: sharedRule, collective: sharedRule });
    setThresholdAudits(data.thresholdAudits);
    setNotifications(data.notifications);
    setSystemLogs(data.systemLogs);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const minSplashDelay = new Promise<void>((resolve) => {
      window.setTimeout(resolve, 480);
    });
    // Chỉ tự khôi phục phiên trên Tauri khi người dùng đã bật "Ghi nhớ đăng nhập".
    const token = getAuthToken();
    if (!token) {
      Promise.allSettled([fetchPublicOrgUnits(), minSplashDelay]).then(([unitsResult]) => {
        if (cancelled) return;
        if (unitsResult.status === 'fulfilled' && unitsResult.value.length > 0) {
          setOrgUnits(unitsResult.value);
        }
        if (IS_TAURI) {
          void invoke('report_startup_progress', {
            progress: 96,
            message: 'Đã tải cấu hình. Đang hoàn tất và chuẩn bị màn hình đăng nhập...',
          }).catch(() => undefined);
        }
        setIsAppBooting(false);
      });
      return () => {
        cancelled = true;
      };
    }

    Promise.allSettled([fetchBootstrapState(), minSplashDelay]).then(([bootResult]) => {
      if (cancelled) return;
      if (bootResult.status === 'fulfilled') {
        applyBackendState(bootResult.value);
        backendHydratedRef.current = true;
      } else if (bootResult.reason instanceof ApiError && bootResult.reason.status === 401) {
        if (currentUser?.scope) {
      const firstScope = currentUser.scope.split(',')[0].trim();
      if (firstScope) {
        try {
          localStorage.setItem('td_last_login_unit', firstScope);
        } catch {
          // ignore
        }
      }
    }
    setAuthToken(null);
        setIsAuthenticated(false);

        routerNavigate(buildUrlForRoute('login'), { replace: true });
      }
      if (IS_TAURI) {
        void invoke('report_startup_progress', {
          progress: 96,
          message: 'Đã kiểm tra phiên và dữ liệu. Đang hoàn tất...',
        }).catch(() => undefined);
      }
      setIsAppBooting(false);
    });

    return () => {
      cancelled = true;
    };
  }, [applyBackendState, routerNavigate]);

  useEffect(() => {
    try {
      if (IS_TAURI) {
        const session: PersistedState = { isAuthenticated, role, loggedInUsername };
        const serialized = JSON.stringify(session);
        if (getRememberLogin()) {
          localStorage.setItem(STORAGE_KEY, serialized);
          sessionStorage.removeItem(STORAGE_KEY);
        } else {
          sessionStorage.setItem(STORAGE_KEY, serialized);
          localStorage.removeItem(STORAGE_KEY);
        }
        // Dọn các bản lưu cũ (có thể chứa dữ liệu hỏng hoặc mật khẩu dạng chữ rõ).
        for (const legacyKey of LEGACY_STORAGE_KEYS) localStorage.removeItem(legacyKey);
        return;
      }
      const payload: PersistedState = {
        isAuthenticated,
        role,
        loggedInUsername,
        subjects,
        scores,
        auditLogs,
        criteria,
        users,
        orgUnits,
        thresholds,
        thresholdAudits,
        notifications,
        systemLogs,
        usersSampleSeeded: true,
        defaultEventsCleared: true,
        thresholdSamplesCleared: true,
        fiveTierThresholdApplied: true,
        khtGrayApplied: true,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage errors
    }
  }, [
    isAuthenticated,
    role,
    loggedInUsername,
    subjects,
    scores,
    auditLogs,
    criteria,
    users,
    orgUnits,
    thresholds,
    thresholdAudits,
    notifications,
    systemLogs,
  ]);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current !== null) { window.clearTimeout(toastTimerRef.current); toastTimerRef.current = null; }
    setToast(null);
  }, []);

  const scheduleToastDismiss = useCallback((id: number) => {
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
      toastTimerRef.current = null;
    }, 5000);
  }, []);

  const showToast = useCallback(
    (message: string, tone: 'info' | 'success' | 'error' = 'success', action?: ToastAction) => {
      const id = Date.now();
      setToast({ message, tone, id, action });
      scheduleToastDismiss(id);
    },
    [scheduleToastDismiss],
  );

  const pauseToast = useCallback(() => {
    if (toastTimerRef.current !== null) { window.clearTimeout(toastTimerRef.current); toastTimerRef.current = null; }
  }, []);

  const resumeToast = useCallback(() => {
    if (toast) scheduleToastDismiss(toast.id);
  }, [toast, scheduleToastDismiss]);

  useEffect(() => () => {
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
  }, []);

  useEffect(() => {
    if (!isAuthenticated || !backendHydratedRef.current) return;
    const forceLogout = (event: Event) => {
      const message = (event as CustomEvent<string>).detail || 'Phiên đăng nhập đã kết thúc.';
      setAuthToken(null);
      backendHydratedRef.current = false;
      setIsAuthenticated(false);
      setHistoryStack([]);
      setActiveNavSection('default');
      showToast(message, 'error');
      routerNavigate(buildUrlForRoute('login'), { replace: true });
    };
    const onVersionConflict = (event: Event) => {
      const message = (event as CustomEvent<string>).detail || 'Dữ liệu đã thay đổi ở máy khác. Vui lòng tải lại trang.';
      showToast(message, 'error');
    };
    window.addEventListener('td:session-invalid', forceLogout);
    window.addEventListener('td:version-conflict', onVersionConflict);
    const timer = window.setInterval(() => { apiCheckSession().catch(() => {}); }, 8000);
    return () => { window.removeEventListener('td:session-invalid', forceLogout); window.removeEventListener('td:version-conflict', onVersionConflict); window.clearInterval(timer); };
  }, [isAuthenticated, routerNavigate, showToast]);

  const currentUser = useMemo(() => {
    const cleanLogged = loggedInUsername.trim().toLowerCase();
    return (
      users.find((u) => u.username.trim().toLowerCase() === cleanLogged) ?? users[0]
    );
  }, [users, loggedInUsername]);

  const currentUserName = useMemo(() => {
    if (currentUser) return currentUser.name;
    return 'Người dùng';
  }, [currentUser, role]);

  const isSuperAdmin = Boolean(
    currentUser?.isSuperAdmin || currentUser?.id === SUPER_ADMIN_USER.id,
  );
  const isAccountAdmin =
    isSuperAdmin || currentUser?.roleKey === 'reviewer' || currentUser?.role === 'Quản lý hệ thống';
  const isAdmin = isAccountAdmin;
  const canManageCriteria = hasSystemWideScope(currentUser?.scope);
  const currentUserRoleLabel = isAdmin ? 'Quản lý hệ thống' : 'Người chấm';
  const currentUserInitials = useMemo(() => getInitials(currentUserName), [currentUserName]);

  useEffect(() => {
    // Chưa nạp xong dữ liệu từ backend thì chưa biết user thật, không hạ quyền vội.
    if (isAppBooting) return;
    if (!isAccountAdmin && role !== 'officer') {
      setRoleState('officer');
    }
  }, [isAccountAdmin, role, isAppBooting]);

  const selectedMonthMeta = useMemo(
    () => AVAILABLE_MONTHS.find((m) => m.value === selectedMonth) ?? AVAILABLE_MONTHS[0],
    [selectedMonth],
  );

  const appendSystemLog = useCallback(
    (
      entry: {
        category: SystemLogCategory;
        action: string;
        target: string;
        detail: string;
        actor?: string;
        actorRole?: string;
      },
      persistStandalone = false,
    ): SystemLogEntry => {
      const logEntry: SystemLogEntry = {
        id: `syslog-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        time: getNowTimestamp(),
        category: entry.category,
        action: entry.action,
        target: entry.target,
        detail: entry.detail,
        actor: entry.actor ?? currentUserName,
        actorRole: entry.actorRole ?? currentUserRoleLabel,
      };
      setSystemLogs((prev) => [logEntry, ...prev]);
      if (persistStandalone && canSyncApi()) {
        apiAppendSystemLog(logEntry).catch(() => {});
      }
      return logEntry;
    },
    [currentUserName, currentUserRoleLabel, canSyncApi],
  );

  const setRole = useCallback(
    (nextRole: RoleType) => {
      if (!isAccountAdmin) {
        showToast(
          'Chỉ tài khoản Quản lý hệ thống (Admin) mới được sử dụng chế độ hiển thị vai trò.',
          'error',
        );
        return;
      }
      const nextRoleLabel = nextRole === 'officer' ? 'Người chấm' : 'Quản lý hệ thống';
      setRoleState(nextRole);
      if (
        nextRole !== 'reviewer' &&
        (currentRoute === 'system-log' ||
          currentRoute === 'settings' ||
          currentRoute === 'thresholds')
      ) {

        routerNavigate(buildUrlForRoute('dashboard'), { replace: true });
      }
      appendSystemLog({
        category: 'Hệ thống',
        action: 'Chuyển chế độ vai trò',
        target: currentUser ? `${currentUser.name} (${currentUser.username})` : loggedInUsername,
        detail: `Chuyển chế độ hiển thị sang ${nextRoleLabel}`,
      });
    },
    [isAccountAdmin, currentUser, loggedInUsername, currentRoute, appendSystemLog, showToast, routerNavigate],
  );

  useEffect(() => {
    const initialUrl = buildUrlForRoute(initialLocation.route, {
      subjectId: initialLocation.subjectId || undefined,
      scrollToId: initialLocation.scrollToId,
    });
    if (`${location.pathname}${location.hash}` !== initialUrl) {
      routerNavigate(initialUrl, { replace: true });
    }
  }, [initialLocation, routerNavigate]);

  useEffect(() => {
    if (!isAuthenticated) {
      if (location.pathname !== '/dang-nhap') {
        routerNavigate(buildUrlForRoute('login'), { replace: true });
      }

      return;
    }

    const parsed = parseLocationToRoute(location.pathname, location.hash);
    const isRestricted =
      parsed.route === 'system-log' ||
      parsed.route === 'settings' ||
      parsed.route === 'thresholds' ||
      parsed.route === 'user-form' ||
      parsed.route === 'criterion-form';
    if (parsed.route === 'login' || (isRestricted && role !== 'reviewer')) {
      setActiveNavSection('default');
      setSelectedSubjectId('');

      routerNavigate(buildUrlForRoute('dashboard'), { replace: true });
      return;
    }

    setSelectedSubjectId(parsed.subjectId);
    setActiveNavSection(parsed.navSection);

    if (parsed.scrollToId) {
      window.setTimeout(() => {
        document.getElementById(parsed.scrollToId!)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
    }
  }, [isAuthenticated, role, location.pathname, location.hash, routerNavigate]);

  useEffect(() => {
    if (pendingScrollRestoreRef.current === null) return;
    const targetY = pendingScrollRestoreRef.current;
    pendingScrollRestoreRef.current = null;
    window.requestAnimationFrame(() => {
      window.scrollTo({ top: targetY, behavior: 'instant' as ScrollBehavior });
    });
  }, [currentRoute, selectedSubjectId]);

  const navigate = useCallback(
    (route: RouteId, options?: NavigateOptions) => {
      if (route === 'system-log' && role !== 'reviewer') {
        showToast('Chỉ Quản lý hệ thống (Admin) mới có quyền truy cập Nhật ký hệ thống.', 'error');
        return;
      }
      if ((route === 'settings' || route === 'thresholds') && role !== 'reviewer') {
        showToast('Chỉ Quản lý hệ thống (Admin) mới có quyền truy cập Cài đặt.', 'error');
        return;
      }
      if (route === 'criteria' && !canManageCriteria) {
        showToast('Chỉ tài khoản có phạm vi Toàn hệ thống hoặc Toàn đơn vị mới được xem Quản lý tiêu chí.', 'error');
        return;
      }
      if (route === 'criterion-form' && !canManageCriteria) {
        showToast('Chỉ tài khoản có phạm vi Toàn hệ thống hoặc Toàn đơn vị mới được thêm hoặc chỉnh sửa tiêu chí.', 'error');
        return;
      }
      if (route === 'user-form' && role !== 'reviewer') {
        showToast('Chỉ Quản lý hệ thống (Admin) mới có quyền thêm hoặc chỉnh sửa tài khoản.', 'error');
        return;
      }
      const nextNavSection = options?.navSection ?? 'default';

      // Clicking the already-active destination should be a no-op. In particular,
      // do not push the same URL again or show the navigation loading transition.
      const sameDestination =
        route === currentRoute &&
        (!options?.subjectId || options.subjectId === selectedSubjectId) &&
        nextNavSection === activeNavSection &&
        !options?.scrollToId;
      if (sameDestination) {
        if (options?.clearHistory) setHistoryStack([]);
        return;
      }

      const currentScrollY = window.scrollY || document.documentElement.scrollTop || 0;

      if (options?.clearHistory) {
        setHistoryStack([]);
      } else if (
        currentRoute !== 'login' &&
        (route !== currentRoute ||
          (options?.subjectId && options.subjectId !== selectedSubjectId))
      ) {
        setHistoryStack((prev) => {
          const last = prev[prev.length - 1];
          if (
            last &&
            last.route === currentRoute &&
            (last.subjectId ?? '') === selectedSubjectId
          ) {
            return prev;
          }
          return [
            ...prev.slice(-19),
            {
              route: currentRoute,
              subjectId: selectedSubjectId || undefined,
              navSection: activeNavSection,
              scrollY: currentScrollY,
            },
          ];
        });
      }

      if (options?.subjectId) {
        setSelectedSubjectId(options.subjectId);
      } else if (
        route === 'scoring' ||
        route === 'user-form' ||
        route === 'criterion-form' ||
        route === 'personnel-form'
      ) {
        setSelectedSubjectId('');
      }
      setActiveNavSection(nextNavSection);

      triggerNavigationLoading();

      const nextSubjectId =
        options?.subjectId ??
        (route === 'scoring' ||
        route === 'user-form' ||
        route === 'criterion-form' ||
        route === 'personnel-form'
          ? ''
          : route === 'subject-detail' || route === 'personnel-detail'
            ? selectedSubjectId
            : undefined);
      routerNavigate(
        buildUrlForRoute(route, { subjectId: nextSubjectId, scrollToId: options?.scrollToId }),
      );

      if (options?.scrollToId) {
        pendingScrollRestoreRef.current = null;
        window.setTimeout(() => {
          const el = document.getElementById(options.scrollToId!);
          el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 80);
      } else {
        pendingScrollRestoreRef.current = currentScrollY;
      }
    },
    [role, canManageCriteria, showToast, currentRoute, selectedSubjectId, activeNavSection, routerNavigate],
  );

  const goBack = useCallback(
    (fallbackRoute: RouteId = 'dashboard') => {
      const target = historyStack[historyStack.length - 1];
      const isAdminRestricted =
        target &&
        (target.route === 'system-log' ||
          target.route === 'settings' ||
          target.route === 'thresholds');
      const isCriteriaRestricted =
        target &&
        (target.route === 'criteria' || target.route === 'criterion-form') &&
        !canManageCriteria;
      if (target && !(isAdminRestricted && role !== 'reviewer') && !isCriteriaRestricted) {
        setHistoryStack((prev) => prev.slice(0, -1));
        setSelectedSubjectId(target.subjectId ?? '');
        setActiveNavSection(target.navSection ?? 'default');
        pendingScrollRestoreRef.current = target.scrollY ?? 0;

        routerNavigate(
          buildUrlForRoute(target.route, {
            subjectId: target.subjectId,
            scrollToId: target.navSection === 'thresholds' ? 'thiet-lap-nguong' : undefined,
          }),
        );
        return;
      }
      setHistoryStack([]);
      setActiveNavSection('default');
      if (fallbackRoute === 'scoring') {
        setSelectedSubjectId('');
      }
      const currentScrollY = window.scrollY || document.documentElement.scrollTop || 0;
      pendingScrollRestoreRef.current = currentScrollY;

      routerNavigate(buildUrlForRoute(fallbackRoute));
    },
    [historyStack, role, canManageCriteria, routerNavigate],
  );

  const login = useCallback(
    async (username: string, password: string, unit?: string, rememberMe = false) => {
      setRememberLogin(rememberMe);
      const cleanUser = normalizeUsername(username);
      const cleanUnit = unit?.trim() ?? '';
      if (!cleanUser || !password) {
        return { ok: false, error: 'Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.' };
      }

      try {
        const authRes = await apiLogin(cleanUser, password, cleanUnit || undefined);
        const data = await fetchBootstrapState();
        applyBackendState(data);
        backendHydratedRef.current = true;

        const matched = authRes.user;
        const isAdminAccount = Boolean(
          matched.isSuperAdmin ||
            matched.id === SUPER_ADMIN_USER.id ||
            matched.roleKey === 'reviewer' ||
            matched.role === 'Quản lý hệ thống',
        );

        setLoggedInUsername(matched.username);
        setRoleState(matched.roleKey);
        setIsAuthenticated(true);
        setHistoryStack([]);
        setActiveNavSection('default');

        routerNavigate(buildUrlForRoute('dashboard'));
        const logUnit = isAdminAccount ? cleanUnit || SYSTEM_ADMIN_SCOPE : cleanUnit;
        appendSystemLog(
          {
            category: 'Hệ thống',
            action: 'Đăng nhập hệ thống',
            target: `${matched.name} (${matched.username})`,
            detail: logUnit
              ? `Đơn vị: ${logUnit} · Đăng nhập với vai trò ${matched.role}`
              : `Đăng nhập với vai trò ${matched.role}`,
            actor: matched.name,
            actorRole: matched.role,
          },
          true,
        );
        return { ok: true };
      } catch (err) {
        if (err instanceof ApiError) {
          setAuthToken(null);
          backendHydratedRef.current = false;
          return { ok: false, error: err.message };
        }
        // Fallback to local auth when Express backend is not running
      }

      if (!import.meta.env.DEV || IS_TAURI) {
        // Tauri luôn xác thực qua SQLite cục bộ; không fallback sang state demo khi API lỗi.
        return {
          ok: false,
          error: IS_TAURI
            ? 'Không kết nối được dịch vụ dữ liệu cục bộ. Hãy đóng và mở lại ứng dụng.'
            : 'Không kết nối được máy chủ. Vui lòng thử lại sau.',
        };
      }

      const matched = users.find((u) => u.username.toLowerCase() === cleanUser.toLowerCase());
      // Chỉ dùng khi chạy dev mà chưa bật API: tài khoản phải có mật khẩu rõ ràng, không có mật khẩu mặc định.
      if (!matched || !matched.password || password !== matched.password) {
        return {
          ok: false,
          error: 'Đơn vị, tên đăng nhập hoặc mật khẩu không chính xác. Vui lòng thử lại.',
        };
      }
      const isAdminAccount = Boolean(
        matched.isSuperAdmin ||
          matched.id === SUPER_ADMIN_USER.id ||
          matched.roleKey === 'reviewer' ||
          matched.role === 'Quản lý hệ thống',
      );
      const requestedUnits = cleanUnit.split(',').map((value) => value.trim()).filter(Boolean);
      if (!isAdminAccount && requestedUnits.length === 0) {
        return { ok: false, error: 'Vui lòng chọn ít nhất một đơn vị.' };
      }
      if (!isAdminAccount && requestedUnits.some((requested) => !userHasScope(matched.scope, requested))) {
        return {
          ok: false,
          error:
            'Đơn vị, tên đăng nhập hoặc mật khẩu không khớp. Vui lòng kiểm tra lại đơn vị phụ trách của tài khoản.',
        };
      }
      if (
        isAdminAccount &&
        requestedUnits.some((requested) => requested !== SYSTEM_ADMIN_SCOPE && requested !== MAIN_ADMIN_SCOPE)
      ) {
        return {
          ok: false,
          error:
            'Đơn vị, tên đăng nhập hoặc mật khẩu không khớp. Tài khoản quản lý hệ thống thuộc phạm vi Toàn đơn vị / Toàn hệ thống.',
        };
      }
      if (!matched.active) {
        return {
          ok: false,
          error: 'Tài khoản này đang bị tạm khóa. Vui lòng liên hệ quản trị viên.',
        };
      }
      setLoggedInUsername(matched.username);
      setRoleState(matched.roleKey);
      setIsAuthenticated(true);
      setHistoryStack([]);
      setActiveNavSection('default');

      routerNavigate(buildUrlForRoute('dashboard'));
      const logUnit = isAdminAccount ? cleanUnit || SYSTEM_ADMIN_SCOPE : cleanUnit;
      appendSystemLog({
        category: 'Hệ thống',
        action: 'Đăng nhập hệ thống',
        target: `${matched.name} (${matched.username})`,
        detail: logUnit
          ? `Đơn vị: ${logUnit} · Đăng nhập với vai trò ${matched.role}`
          : `Đăng nhập với vai trò ${matched.role}`,
        actor: matched.name,
        actorRole: matched.role,
      });
      return { ok: true };
    },
    [users, appendSystemLog, applyBackendState, routerNavigate],
  );

  const logout = useCallback(() => {
    appendSystemLog(
      {
        category: 'Hệ thống',
        action: 'Đăng xuất hệ thống',
        target: `${currentUserName} (${loggedInUsername})`,
        detail: 'Kết thúc phiên làm việc',
      },
      true,
    );
    if (currentUser?.scope) {
      const firstScope = currentUser.scope.split(',')[0].trim();
      if (firstScope) {
        try {
          localStorage.setItem('td_last_login_unit', firstScope);
        } catch {
          // ignore
        }
      }
    }
    setAuthToken(null);
    backendHydratedRef.current = false;
    if (IS_TAURI) {
      setSubjects([]);
      setScores([]);
      setAuditLogs([]);
      setCriteria([]);
      setUsers([]);
      setThresholds(INITIAL_THRESHOLDS);
      setThresholdAudits([]);
      setNotifications([]);
      setSystemLogs([]);
    }
    setIsAuthenticated(false);
    setHistoryStack([]);
    setActiveNavSection('default');

    routerNavigate(buildUrlForRoute('login'));
  }, [appendSystemLog, currentUserName, loggedInUsername, routerNavigate]);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    if (canSyncApi()) {
      apiMarkNotificationsRead().catch(() => {});
    }
  }, [canSyncApi]);

  const computeFinalScore = useCallback(
    (criteriaSum: number, bonus: number, penalty: number): number => {
      const cappedBonus = Math.min(5, Math.max(0, bonus));
      const raw = Math.max(0, criteriaSum + cappedBonus - penalty);
      return Math.round(raw * 10) / 10;
    },
    [],
  );

  const classifyScore = useCallback(
    (
      score: number,
      _subjectType: 'Cá nhân' | 'Tập thể',
      article14Violation = false,
    ): ClassificationResult => {
      if (article14Violation) {
        return {
          key: 'kht',
          label: 'Không đạt (Vi phạm Điều 14)',
          tone: 'neutral',
        };
      }
      const tiersDesc = getNormalizedTiers(thresholds.individual);
      const matched =
        tiersDesc.find((tier) => score >= tier.minScore) ?? tiersDesc[tiersDesc.length - 1];
      return {
        key: matched.key ?? toneToClassificationKey(matched.tone),
        label: matched.label,
        tone: matched.tone,
        colorHex: matched.colorHex,
      };
    },
    [thresholds],
  );

  const saveScoreRecord = useCallback(
    (payload: {
      subjectId: string;
      period: string;
      criteria: CriteriaScoreBreakdown;
      criterionNotes?: Record<string, string>;
      article14Violation?: boolean;
      article14Items?: string[];
      events: ScoreEvent[];
      reason: string;
      finalScore: number;
      }) => {
      const existing = scores.find(
        (s) => s.subjectId === payload.subjectId && s.period === payload.period,
      );
      if (existing && !isAccountAdmin) {
        return {
          ok: false,
          error: 'Chỉ Quản lý toàn hệ thống hoặc Quản lý toàn đơn vị mới được chỉnh sửa kết quả đã lưu.',
        };
      }
      if (existing && !payload.reason.trim()) {
        return {
          ok: false,
          error: 'Vui lòng nhập lý do khi chỉnh sửa kết quả đã lưu.',
        };
      }

      const subject = subjects.find((s) => s.id === payload.subjectId);
      const todayVN = getTodayVN();
      const nowTime = getNowTimestamp();
      const monthMeta =
        AVAILABLE_MONTHS.find((m) => m.value === payload.period) ?? AVAILABLE_MONTHS[0];
      const formattedReason = capitalizeSentence(payload.reason);
      const formattedNotes = payload.criterionNotes
        ? Object.fromEntries(
            Object.entries(payload.criterionNotes).map(([k, v]) => [k, capitalizeSentence(v)]),
          )
        : undefined;
      const formattedEvents = payload.events.map((ev) => ({
        ...ev,
        title: capitalizeSentence(ev.title),
      }));

      const nextEntry: ScoreEntry = {
        subjectId: payload.subjectId,
        period: payload.period,
        criteria: payload.criteria,
        criterionNotes: formattedNotes,
        article14Violation: payload.article14Violation,
        article14Items: payload.article14Items,
        events: formattedEvents,
        reason: formattedReason,
        finalScore: payload.finalScore,
        status: 'Đã lưu',
        updated: todayVN,
        updatedBy: currentUserName,
        version: existing?.version ?? 0,
      };

      triggerCrudLoading('Đang lưu điểm...');
      setScores((prev) => {
        const idx = prev.findIndex(
          (s) => s.subjectId === payload.subjectId && s.period === payload.period,
        );
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = nextEntry;
          return copy;
        }
        return [nextEntry, ...prev];
      });

      let savedAuditLog: AuditLogEntry | undefined;
      if (subject) {
        const prevScore = existing ? existing.finalScore : 0;
        const logStatus: 'Đã lưu' | 'Đã cập nhật' =
          existing && existing.status === 'Đã lưu' ? 'Đã cập nhật' : 'Đã lưu';

        savedAuditLog = {
          id: `log-${Date.now()}`,
          time: nowTime,
          month: monthMeta.short,
          subjectId: subject.id,
          subjectName: subject.name,
          prev: prevScore,
          next: payload.finalScore,
          reason:
            formattedReason ||
            `Chốt điểm thi đua ${monthMeta.label.toLowerCase()}`,
          user: currentUserName,
          status: logStatus,
        };
        setAuditLogs((prev) => [savedAuditLog!, ...prev]);

        setNotifications((prev) => [
          {
            id: `notif-${Date.now()}`,
            message: `${currentUserName} đã ${logStatus === 'Đã cập nhật' ? 'cập nhật' : 'lưu'} điểm ${subject.name} (${payload.finalScore.toFixed(1)}).`,
            time: 'Vừa xong',
            read: false,
          },
          ...prev,
        ]);
      }

      let sysLog: SystemLogEntry | undefined;
      if (subject) {
        const prevScore = existing ? existing.finalScore : null;
        sysLog = appendSystemLog({
          category: 'Chấm điểm',
          action:
            existing
              ? 'Cập nhật kết quả chấm điểm'
              : 'Lưu kết quả chấm điểm',
          target: `${subject.name} (${monthMeta.short})`,
          detail:
            prevScore !== null && existing?.status === 'Đã lưu'
              ? `Điểm ${prevScore.toFixed(1)} → ${payload.finalScore.toFixed(1)}${formattedReason ? ` · ${formattedReason}` : ''}`
              : `Tổng điểm: ${payload.finalScore.toFixed(1)}${formattedReason ? ` · ${formattedReason}` : ''}`,
        });
      }

      if (canSyncApi()) {
        apiUpsertScore(nextEntry, savedAuditLog, sysLog, existing?.version ?? 0)
          .then((version) => {
            setScores((prev) => prev.map((item) =>
              item.subjectId === nextEntry.subjectId && item.period === nextEntry.period
                ? { ...item, version }
                : item,
            ));
          })
          .catch((error: unknown) => {
            const message = error instanceof Error ? error.message : 'Không thể lưu điểm lên máy chủ.';
            showToast(message, 'error');
            // Reconcile the optimistic UI with the server's committed state.
            fetchBootstrapState()
              .then((latest) => setScores(latest.scores))
              .catch(() => undefined);
          });
      }

      return { ok: true };
    },
    [scores, subjects, currentUserName, isAccountAdmin, appendSystemLog, canSyncApi, showToast],
  );

  const addSubject = useCallback(
    async (record: Omit<SubjectRecord, 'id' | 'changes'>, options?: { suppressLoading?: boolean }) => {
      const incomingDisplayCode = (record.militaryCode ?? '').trim();
      if (incomingDisplayCode && subjects.some((s) =>
        (s.militaryCode ?? '').trim().toLocaleLowerCase('vi') === incomingDisplayCode.toLocaleLowerCase('vi'),
      )) return { ok: false, error: 'Hồ sơ quân nhân đã tồn tại trong hệ thống.' };
      if (!canSyncApi()) return { ok: false, error: 'Chưa kết nối được cơ sở dữ liệu. Vui lòng thử lại.' };
      const formattedName = record.type === 'Cá nhân'
        ? capitalizePersonName(record.name)
        : capitalizeSentence(record.name);
      const formattedRecord: Omit<SubjectRecord, 'id' | 'changes'> = {
        ...record,
        name: formattedName,
        rank: capitalizeSentence(record.rank),
        position: record.position === '—' ? '—' : capitalizeSentence(record.position),
        collectiveLead: record.collectiveLead ? capitalizePersonName(record.collectiveLead) : '',
        group: capitalizeSentence(record.group),
        orgLevel: capitalizeSentence(record.orgLevel),
        note: capitalizeSentence(record.note),
      };
      const newRecord = {
        ...formattedRecord,
        changes: [`${formattedRecord.joined}: Thêm mới quân nhân (${formattedRecord.type}) vào ${formattedRecord.group}`],
      };
      if (!options?.suppressLoading) triggerCrudLoading('Đang lưu hồ sơ quân nhân...');
      try {
        const sysLog = appendSystemLog({
          category: 'Đối tượng',
          action: 'Thêm mới quân nhân',
          target: formattedRecord.name,
          detail: `${formattedRecord.type} · Đơn vị: ${formattedRecord.group} · Trạng thái: ${formattedRecord.status}`,
        });
        const createdSubject = await apiCreateSubject(newRecord, sysLog);
        setSubjects((prev) => [createdSubject, ...prev]);
        return { ok: true };
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Không thể lưu hồ sơ quân nhân vào cơ sở dữ liệu.';
        showToast(message, 'error');
        return { ok: false, error: message };
      }
    },
    [subjects, appendSystemLog, canSyncApi, showToast, triggerCrudLoading],
  );

  const updateSubject = useCallback(
    (id: string, partial: Partial<SubjectRecord>) => {
      const todayVN = getTodayVN();
      const target = subjects.find((s) => s.id === id);
      const targetType = partial.type ?? target?.type ?? 'Cá nhân';
      const formattedPartial: Partial<SubjectRecord> = {
        ...partial,
        ...(partial.name !== undefined
          ? {
              name:
                targetType === 'Cá nhân'
                  ? capitalizePersonName(partial.name)
                  : capitalizeSentence(partial.name),
            }
          : {}),
        ...(partial.rank !== undefined ? { rank: capitalizeSentence(partial.rank) } : {}),
        ...(partial.position !== undefined
          ? {
              position:
                partial.position === '—' ? '—' : capitalizeSentence(partial.position),
            }
          : {}),
        ...(partial.collectiveLead !== undefined
          ? {
              collectiveLead: partial.collectiveLead
                ? capitalizePersonName(partial.collectiveLead)
                : '',
            }
          : {}),
        ...(partial.group !== undefined ? { group: capitalizeSentence(partial.group) } : {}),
        ...(partial.orgLevel !== undefined
          ? { orgLevel: capitalizeSentence(partial.orgLevel) }
          : {}),
        ...(partial.note !== undefined ? { note: capitalizeSentence(partial.note) } : {}),
      };
      const updatedTarget: SubjectRecord | undefined = target
        ? {
            ...target,
            ...formattedPartial,
            changes: [
              `${todayVN}: Cập nhật thông tin (${target.group}, ${target.status}) → (${formattedPartial.group ?? target.group}, ${formattedPartial.status ?? target.status})`,
              ...(target.changes || []),
            ],
          }
        : undefined;
      triggerCrudLoading('Đang cập nhật hồ sơ quân nhân...');
      setSubjects((prev) =>
        prev.map((item) => (item.id === id && updatedTarget ? updatedTarget : item)),
      );
      if (target && updatedTarget) {
        const nextGroup = formattedPartial.group ?? target.group;
        const nextStatus = formattedPartial.status ?? target.status;
        const sysLog = appendSystemLog({
          category: 'Đối tượng',
          action: 'Cập nhật đối tượng',
          target: formattedPartial.name ?? target.name,
          detail: `(${target.group}, ${target.status}) → (${nextGroup}, ${nextStatus})`,
        });
        if (canSyncApi()) {
          apiUpdateSubject(updatedTarget, sysLog).catch(() => {});
        }
      }
    },
    [subjects, appendSystemLog, canSyncApi],
  );

  const transferSubject = useCallback(
    (id: string, dateVN: string, dest: string, reason: string) => {
      const target = subjects.find((s) => s.id === id);
      const cleanReason = capitalizeSentence(reason);
      const updatedTarget: SubjectRecord | undefined = target
        ? dest === '__EXTERNAL__'
          ? {
              ...target,
              status: 'Đã chuyển công tác',
              changes: [
                `${dateVN}: Chuyển công tác ra ngoài hệ thống (${cleanReason})`,
                ...(target.changes || []),
              ],
            }
          : {
              ...target,
              group: dest,
              status: 'Đang hoạt động',
              changes: [
                `${dateVN}: Điều chuyển từ ${target.group} → ${dest} (${cleanReason})`,
                ...(target.changes || []),
              ],
            }
        : undefined;

      triggerCrudLoading('Đang điều chuyển quân nhân...');
      setSubjects((prev) =>
        prev.map((item) => (item.id === id && updatedTarget ? updatedTarget : item)),
      );
      if (target && updatedTarget) {
        const sysLog = appendSystemLog({
          category: 'Đối tượng',
          action: 'Điều chuyển quân nhân',
          target: target.name,
          detail:
            dest === '__EXTERNAL__'
              ? `Chuyển công tác ra ngoài hệ thống (${cleanReason})`
              : `Điều chuyển ${target.group} → ${dest} (${cleanReason})`,
        });
        if (canSyncApi()) {
          apiUpdateSubject(updatedTarget, sysLog).catch(() => {});
        }
      }
    },
    [subjects, appendSystemLog, canSyncApi],
  );

  const archiveSubject = useCallback(
    (id: string) => {
      const todayVN = getTodayVN();
      const target = subjects.find((s) => s.id === id);
      const updatedTarget: SubjectRecord | undefined = target
        ? {
            ...target,
            status: 'Ngừng quản lý',
            changes: [
              `${todayVN}: Chuyển trạng thái Ngừng quản lý`,
              ...(target.changes || []),
            ],
          }
        : undefined;
      triggerCrudLoading('Đang cập nhật hồ sơ quân nhân...');
      setSubjects((prev) =>
        prev.map((item) => (item.id === id && updatedTarget ? updatedTarget : item)),
      );
      if (target && updatedTarget) {
        const sysLog = appendSystemLog({
          category: 'Đối tượng',
          action: 'Ngừng quản lý quân nhân',
          target: target.name,
          detail: `Chuyển trạng thái từ ${target.status} sang Ngừng quản lý`,
        });
        if (canSyncApi()) {
          apiUpdateSubject(updatedTarget, sysLog).catch(() => {});
        }
      }
    },
    [subjects, appendSystemLog, canSyncApi],
  );

  const deleteSubject = useCallback(
    async (id: string): Promise<{ ok: boolean; error?: string }> => {
      if (!isAdmin) return { ok: false, error: 'Chỉ Quản lý hệ thống mới có quyền xóa hồ sơ quân nhân.' };
      const target = subjects.find((subject) => subject.id === id);
      if (!target) return { ok: false, error: 'Không tìm thấy hồ sơ cần xóa.' };
      const sysLog = appendSystemLog({
        category: 'Đối tượng',
        action: 'Xóa hồ sơ quân nhân',
        target: target.name,
        detail: 'Đã xóa hồ sơ quân nhân cùng dữ liệu chấm điểm và lịch sử điểm liên quan.',
      });
      try {
        if (canSyncApi()) await apiDeleteSubject(id, sysLog);
        setSubjects((prev) => prev.filter((subject) => subject.id !== id));
        setScores((prev) => prev.filter((score) => score.subjectId !== id));
        setAuditLogs((prev) => prev.filter((entry) => entry.subjectId !== id));
        return { ok: true };
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Không thể xóa hồ sơ trên máy chủ.';
        showToast(message, 'error');
        if (canSyncApi()) fetchBootstrapState().then(applyBackendState).catch(() => undefined);
        return { ok: false, error: message };
      }
    },
    [isAdmin, subjects, appendSystemLog, canSyncApi, showToast, applyBackendState],
  );

  const deleteSubjects = useCallback(
    async (ids: string[]): Promise<{ ok: boolean; error?: string }> => {
      if (!isAdmin) return { ok: false, error: 'Chỉ Quản lý hệ thống mới có quyền xóa hồ sơ quân nhân.' };
      const uniqueIds = [...new Set(ids)];
      if (uniqueIds.length === 0) return { ok: false, error: 'Chưa chọn hồ sơ cần xóa.' };
      const targets = subjects.filter((subject) => uniqueIds.includes(subject.id));
      if (targets.length !== uniqueIds.length) return { ok: false, error: 'Một số hồ sơ không còn tồn tại. Vui lòng tải lại danh sách.' };
      const systemLogs = targets.map((target) => appendSystemLog({
        category: 'Đối tượng',
        action: 'Xóa hồ sơ quân nhân',
        target: target.name,
        detail: 'Đã xóa hồ sơ quân nhân cùng dữ liệu chấm điểm và lịch sử điểm liên quan trong thao tác xóa hàng loạt.',
      }));
      try {
        if (canSyncApi()) await apiDeleteSubjects(uniqueIds, systemLogs);
        const deleted = new Set(uniqueIds);
        setSubjects((prev) => prev.filter((subject) => !deleted.has(subject.id)));
        setScores((prev) => prev.filter((score) => !deleted.has(score.subjectId)));
        setAuditLogs((prev) => prev.filter((entry) => !deleted.has(entry.subjectId)));
        return { ok: true };
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Không thể xóa các hồ sơ trên máy chủ.';
        showToast(message, 'error');
        if (canSyncApi()) fetchBootstrapState().then(applyBackendState).catch(() => undefined);
        return { ok: false, error: message };
      }
    },
    [isAdmin, subjects, appendSystemLog, canSyncApi, showToast, applyBackendState],
  );

  const addCriterion = useCallback(
    (item: Omit<CriterionItem, 'id'>) => {
      if (!canManageCriteria) return;
      const formattedItem: Omit<CriterionItem, 'id'> = {
        ...item,
        name: capitalizeSentence(item.name),
        desc: capitalizeSentence(item.desc),
        levels: capitalizeSentence(item.levels),
        rangeLabel: item.rangeLabel ? capitalizeSentence(item.rangeLabel) : undefined,
      };
      const createdCriterion: CriterionItem = { ...formattedItem, id: `crit-${Date.now()}` };
      triggerCrudLoading('Đang thêm tiêu chí...');
      setCriteria((prev) => [...prev, createdCriterion]);
      const sysLog = appendSystemLog({
        category: 'Tiêu chí',
        action: 'Thêm tiêu chí mới',
        target: `${formattedItem.code} – ${formattedItem.name}`,
        detail: `Nhóm: ${formattedItem.cat} · Điểm tối đa: ${formattedItem.max}`,
      });
      if (canSyncApi()) {
        apiCreateCriterion(createdCriterion, sysLog).catch(() => {});
      }
    },
    [canManageCriteria, appendSystemLog, canSyncApi],
  );

  const updateCriterion = useCallback(
    (id: string, updates: Partial<Omit<CriterionItem, 'id'>>) => {
      if (!canManageCriteria) return;
      const target = criteria.find((c) => c.id === id);
      const formattedUpdates: Partial<Omit<CriterionItem, 'id'>> = {
        ...updates,
        ...(updates.name !== undefined ? { name: capitalizeSentence(updates.name) } : {}),
        ...(updates.desc !== undefined ? { desc: capitalizeSentence(updates.desc) } : {}),
        ...(updates.levels !== undefined
          ? { levels: capitalizeSentence(updates.levels) }
          : {}),
        ...(updates.rangeLabel !== undefined
          ? {
              rangeLabel: updates.rangeLabel
                ? capitalizeSentence(updates.rangeLabel)
                : undefined,
            }
          : {}),
      };
      triggerCrudLoading('Đang cập nhật tiêu chí...');
      const updatedMain = target ? { ...target, ...formattedUpdates } : undefined;
      const oldCode = target?.code;
      const nextCode = formattedUpdates.code;
      const isMainCodeChanged =
        target?.cat === 'Tiêu chí chính' && oldCode && nextCode && oldCode !== nextCode;
      const affectedChildren: CriterionItem[] = isMainCodeChanged
        ? criteria
            .filter((c) => c.cat === 'Tiêu chí phụ' && c.parentCode === oldCode)
            .map((c) => ({ ...c, parentCode: nextCode }))
        : [];

      setCriteria((prev) =>
        prev.map((c) => {
          if (c.id === id) {
            return { ...c, ...formattedUpdates };
          }
          if (isMainCodeChanged && c.cat === 'Tiêu chí phụ' && c.parentCode === oldCode) {
            return { ...c, parentCode: nextCode };
          }
          return c;
        }),
      );
      if (target && updatedMain) {
        const sysLog = appendSystemLog({
          category: 'Tiêu chí',
          action: 'Cập nhật tiêu chí',
          target: `${formattedUpdates.code ?? target.code} – ${formattedUpdates.name ?? target.name}`,
          detail: `Điểm tối đa: ${formattedUpdates.max ?? target.max} · Nhóm: ${formattedUpdates.cat ?? target.cat}`,
        });
        if (canSyncApi()) {
          apiUpdateCriterion(updatedMain, sysLog).catch(() => {});
          for (const child of affectedChildren) {
            apiUpdateCriterion(child).catch(() => {});
          }
        }
      }
    },
    [canManageCriteria, criteria, appendSystemLog, canSyncApi],
  );

  const toggleCriterion = useCallback(
    (id: string) => {
      if (!canManageCriteria) return;
      const target = criteria.find((c) => c.id === id);
      const toggledTarget = target ? { ...target, active: !target.active } : undefined;
      triggerCrudLoading('Đang cập nhật tiêu chí...');
      setCriteria((prev) =>
        prev.map((c) => (c.id === id ? { ...c, active: !c.active } : c)),
      );
      if (target && toggledTarget) {
        const sysLog = appendSystemLog({
          category: 'Tiêu chí',
          action: target.active ? 'Ẩn tiêu chí' : 'Hiện tiêu chí',
          target: `${target.code} – ${target.name}`,
          detail: `Chuyển trạng thái sang ${target.active ? 'Đang ẩn' : 'Đang hiện'}`,
        });
        if (canSyncApi()) {
          apiUpdateCriterion(toggledTarget, sysLog).catch(() => {});
        }
      }
    },
    [canManageCriteria, criteria, appendSystemLog, canSyncApi],
  );

  const deleteCriterion = useCallback(
    (id: string) => {
      if (!canManageCriteria) return;
      const target = criteria.find((c) => c.id === id);
      triggerCrudLoading('Đang xóa tiêu chí...');
      setCriteria((prev) => prev.filter((c) => c.id !== id));
      if (target) {
        const sysLog = appendSystemLog({
          category: 'Tiêu chí',
          action: 'Xóa tiêu chí',
          target: `${target.code} – ${target.name}`,
          detail: `Nhóm: ${target.cat} · Điểm tối đa: ${target.max}`,
        });
        if (canSyncApi()) {
          apiDeleteCriterion(id, sysLog).catch(() => {});
        }
      } else if (canSyncApi()) {
        apiDeleteCriterion(id).catch(() => {});
      }
    },
    [canManageCriteria, criteria, appendSystemLog, canSyncApi],
  );

  const resetDefaultCriteria = useCallback(() => {
    if (!canManageCriteria) return;
    triggerCrudLoading('Đang khôi phục tiêu chí...');
    setCriteria(INITIAL_CRITERIA);
    const sysLog = appendSystemLog({
      category: 'Tiêu chí',
      action: 'Khôi phục tiêu chí mặc định',
      target: 'Bộ tiêu chí chấm điểm',
      detail: `Đưa toàn bộ danh mục (${INITIAL_CRITERIA.length} tiêu chí) về cấu hình mặc định`,
    });
    if (canSyncApi()) {
      apiResetCriteria(INITIAL_CRITERIA, sysLog).catch(() => {});
    }
  }, [role, appendSystemLog, canSyncApi]);

  const addUser = useCallback(
    (user: Omit<SystemUser, 'id' | 'roleKey'>) => {
      if (role !== 'reviewer') {
        return { ok: false, error: 'Chỉ Admin (Quản lý hệ thống) mới có quyền thực hiện thao tác này.' };
      }
      const usernameError = validateUsername(user.username);
      const cleanUsername = normalizeUsername(user.username);
      if (usernameError) return { ok: false, error: usernameError };
      const nameError = validateFullName(user.name);
      if (nameError) return { ok: false, error: nameError };
      if (!user.password || user.password.length < 6) {
        return { ok: false, error: 'Mật khẩu phải có ít nhất 6 ký tự.' };
      }
      if (users.some((u) => u.username.toLowerCase() === cleanUsername.toLowerCase())) {
        return { ok: false, error: `Tên đăng nhập ${cleanUsername} đã tồn tại.` };
      }
      const cleanName = capitalizePersonName(user.name);
      const roleKey: RoleType = user.role === 'Quản lý hệ thống' ? 'reviewer' : 'officer';
      const parsedUnits = parseUserScopes(user.scope)
        .map(
          (part) =>
            orgUnits.find((unit) => unit === part) ??
            orgUnits.find((unit) => unit.toLowerCase() === part.toLowerCase()),
        )
        .filter((u): u is string => Boolean(u));
      const cleanScope =
        roleKey === 'reviewer'
          ? SYSTEM_ADMIN_SCOPE
          : parsedUnits.length > 0
            ? formatUserScopes(parsedUnits)
            : (orgUnits[0] ?? MAIN_ADMIN_SCOPE);
      const createdUser: SystemUser = {
        ...user,
        name: cleanName,
        scope: cleanScope,
        username: cleanUsername,
        password: user.password,
        id: `usr-${Date.now()}`,
        roleKey,
      };
      triggerCrudLoading('Đang tạo tài khoản...');
      setUsers((prev) => [createdUser, ...prev]);
      const sysLog = appendSystemLog({
        category: 'Tài khoản',
        action: 'Tạo tài khoản mới',
        target: `${cleanName} (${cleanUsername})`,
        detail: `Vai trò: ${user.role} · Đơn vị: ${cleanScope}`,
      });
      if (canSyncApi()) {
        apiCreateUser(createdUser, sysLog).catch(() => {});
      }
      return { ok: true };
    },
    [role, users, orgUnits, appendSystemLog, canSyncApi],
  );

  const updateUser = useCallback(
    (id: string, updates: Partial<Omit<SystemUser, 'id' | 'roleKey'>>) => {
      if (role !== 'reviewer') {
        return { ok: false, error: 'Chỉ Admin (Quản lý hệ thống) mới có quyền thực hiện thao tác này.' };
      }
      const target = users.find((u) => u.id === id);
      if (!target) {
        return { ok: false, error: 'Không tìm thấy tài khoản cần cập nhật.' };
      }

      const targetIsMainAdmin = Boolean(
        target.id === 'usr-admin' ||
          target.username.trim().toLowerCase() === 'admin' ||
          target.scope === MAIN_ADMIN_SCOPE,
      );
      const isSelfAccount = Boolean(
        (currentUser && target.id === currentUser.id) ||
          target.username.trim().toLowerCase() === loggedInUsername.trim().toLowerCase(),
      );
      if (targetIsMainAdmin && !isSelfAccount) {
        return {
          ok: false,
          error: 'Tài khoản Toàn hệ thống chỉ cho phép chính chủ chỉnh sửa.',
        };
      }

      const targetIsSuperAdmin = Boolean(target.isSuperAdmin || target.id === SUPER_ADMIN_USER.id);
      if (targetIsSuperAdmin && !isSuperAdmin) {
        return {
          ok: false,
          error: 'Chỉ tài khoản Quản lý hệ thống mới có quyền chỉnh sửa tài khoản này.',
        };
      }

      const usernameError = validateUsername(
        updates.username !== undefined ? updates.username : target.username,
      );
      const cleanUsername =
        updates.username !== undefined ? normalizeUsername(updates.username) : target.username;
      if (usernameError) return { ok: false, error: usernameError };
      if (
        users.some(
          (u) => u.id !== id && u.username.toLowerCase() === cleanUsername.toLowerCase(),
        )
      ) {
        return { ok: false, error: `Tên đăng nhập ${cleanUsername} đã tồn tại.` };
      }

      if (updates.password !== undefined && updates.password.length < 6) {
        return { ok: false, error: 'Mật khẩu mới phải có ít nhất 6 ký tự.' };
      }

      const rawUpdateName = updates.name?.trim();
      const cleanName =
        updates.name !== undefined
          ? targetIsSuperAdmin && rawUpdateName?.toLowerCase() === 'quản trị'
            ? 'Quản trị'
            : capitalizePersonName(updates.name)
          : target.name;
      const nameError = validateFullName(cleanName);
      if (nameError) return { ok: false, error: nameError };
      const nextRole: SystemUser['role'] = targetIsSuperAdmin
        ? 'Quản lý hệ thống'
        : (updates.role ?? target.role);
      const nextRoleKey: RoleType =
        nextRole === 'Quản lý hệ thống' ? 'reviewer' : 'officer';
      const rawScope = updates.scope !== undefined ? updates.scope : target.scope;
      const parsedScopes = parseUserScopes(rawScope)
        .map(
          (part) =>
            orgUnits.find((unit) => unit === part) ??
            orgUnits.find((unit) => unit.toLowerCase() === part.toLowerCase()),
        )
        .filter((u): u is string => Boolean(u));
      const existingScopes = parseUserScopes(target.scope).filter((u) => orgUnits.includes(u));
      const isTargetMainAdmin =
        target.id === 'usr-admin' || target.username.trim().toLowerCase() === 'admin';
      const cleanScope = isTargetMainAdmin
        ? MAIN_ADMIN_SCOPE
        : targetIsSuperAdmin || nextRoleKey === 'reviewer'
          ? SYSTEM_ADMIN_SCOPE
          : parsedScopes.length > 0
            ? formatUserScopes(parsedScopes)
            : existingScopes.length > 0
              ? formatUserScopes(existingScopes)
              : (orgUnits[0] ?? MAIN_ADMIN_SCOPE);

      if (targetIsSuperAdmin && updates.active === false) {
        return { ok: false, error: 'Không thể vô hiệu hóa tài khoản Quản lý hệ thống.' };
      }

      if (
        updates.active === false &&
        ((currentUser && id === currentUser.id) || target.username === loggedInUsername)
      ) {
        return { ok: false, error: 'Không thể tự vô hiệu hóa tài khoản đang đăng nhập.' };
      }

      const updatedUserRecord: SystemUser = {
        ...target,
        ...updates,
        username: cleanUsername,
        name: cleanName,
        scope: cleanScope || target.scope,
        role: nextRole,
        roleKey: nextRoleKey,
        active: targetIsSuperAdmin ? true : (updates.active ?? target.active),
        isSuperAdmin: targetIsSuperAdmin ? true : target.isSuperAdmin,
        password: updates.password !== undefined ? updates.password : target.password,
      };

      triggerCrudLoading('Đang cập nhật tài khoản...');
      setUsers((prev) => prev.map((u) => (u.id === id ? updatedUserRecord : u)));

      const isEditingSelf = Boolean(
        (currentUser && id === currentUser.id) ||
          target.username.toLowerCase() === loggedInUsername.toLowerCase(),
      );
      if (isEditingSelf) {
        if (cleanUsername !== loggedInUsername) {
          setLoggedInUsername(cleanUsername);
        }
        if (nextRoleKey !== role) {
          setRoleState(nextRoleKey);
        }
      }

      const sysLog = appendSystemLog({
        category: 'Tài khoản',
        action: 'Cập nhật tài khoản',
        target: `${cleanName} (${cleanUsername})`,
        detail: `Vai trò: ${nextRole} · Đơn vị: ${cleanScope || target.scope}${
          updates.password !== undefined ? ' · Đã cập nhật mật khẩu' : ''
        }`,
      });
      if (canSyncApi()) {
        apiUpdateUser(updatedUserRecord, sysLog).catch(() => {});
      }

      return { ok: true };
    },
    [role, isSuperAdmin, users, orgUnits, currentUser, loggedInUsername, appendSystemLog, canSyncApi],
  );

  const toggleUserActive = useCallback(
    (id: string) => {
      if (role !== 'reviewer') return;
      const target = users.find((u) => u.id === id);
      if (!target) return;
      if (target.isSuperAdmin || target.id === SUPER_ADMIN_USER.id) {
        showToast('Không thể vô hiệu hóa tài khoản Quản lý hệ thống.', 'error');
        return;
      }
      if (
        target.active &&
        ((currentUser && target.id === currentUser.id) || target.username === loggedInUsername)
      ) {
        showToast('Không thể tự vô hiệu hóa tài khoản đang đăng nhập.', 'error');
        return;
      }
      const toggledUserRecord: SystemUser = { ...target, active: !target.active };
      triggerCrudLoading('Đang cập nhật trạng thái tài khoản...');
      setUsers((prev) =>
        prev.map((u) => (u.id === id ? toggledUserRecord : u)),
      );
      const sysLog = appendSystemLog({
        category: 'Tài khoản',
        action: target.active ? 'Khóa tài khoản' : 'Kích hoạt tài khoản',
        target: `${target.name} (${target.username})`,
        detail: `Chuyển trạng thái sang ${target.active ? 'Tạm khóa' : 'Hoạt động'}`,
      });
      if (canSyncApi()) {
        apiUpdateUser(toggledUserRecord, sysLog).catch(() => {});
      }
    },
    [role, users, currentUser, loggedInUsername, appendSystemLog, showToast, canSyncApi],
  );

  const updateCurrentProfile = useCallback(
    (updates: { username: string; name: string; scope: string; avatarUrl?: string }) => {
      if (!currentUser) {
        return { ok: false, error: 'Không tìm thấy hồ sơ người dùng hiện tại.' };
      }
      const isCurrentSuper = Boolean(
        currentUser.isSuperAdmin || currentUser.id === SUPER_ADMIN_USER.id,
      );
      const cleanName =
        isCurrentSuper && updates.name.trim().toLowerCase() === 'quản trị'
          ? 'Quản trị'
          : capitalizePersonName(updates.name);
      const lockedUsername = currentUser.username;
      const isMainAdmin =
        currentUser.id === 'usr-admin' || currentUser.username.trim().toLowerCase() === 'admin';
      const isAdminAccount =
        isCurrentSuper ||
        currentUser.roleKey === 'reviewer' ||
        currentUser.role === 'Quản lý hệ thống';
      const lockedScope = isMainAdmin
        ? MAIN_ADMIN_SCOPE
        : isAdminAccount
          ? SYSTEM_ADMIN_SCOPE
          : currentUser.scope;

      if (!cleanName) {
        return { ok: false, error: 'Vui lòng nhập họ và tên.' };
      }

      const updatedProfileUser: SystemUser = {
        ...currentUser,
        name: cleanName,
        username: lockedUsername,
        scope: lockedScope,
        avatarUrl:
          updates.avatarUrl !== undefined
            ? updates.avatarUrl || undefined
            : currentUser.avatarUrl,
      };
      triggerCrudLoading('Đang lưu hồ sơ...');
      setUsers((prev) =>
        prev.map((u) => (u.id === currentUser.id ? updatedProfileUser : u)),
      );
      const avatarChanged =
        updates.avatarUrl !== undefined &&
        (updates.avatarUrl || undefined) !== currentUser.avatarUrl;
      const sysLog = appendSystemLog({
        category: 'Hồ sơ cá nhân',
        action: 'Cập nhật hồ sơ cá nhân',
        target: `${cleanName} (${lockedUsername})`,
        detail: `Đơn vị: ${lockedScope}${avatarChanged ? (updates.avatarUrl ? ' · Đã cập nhật ảnh đại diện' : ' · Đã xóa ảnh đại diện') : ''}`,
      });
      if (canSyncApi()) {
        apiUpdateUser(updatedProfileUser, sysLog).catch(() => {});
      }
      return { ok: true };
    },
    [currentUser, appendSystemLog, canSyncApi],
  );

  const updateThresholdRule = useCallback(
    (rule: ThresholdRule) => {
      if (role !== 'reviewer') return;
      const prevRule = thresholds.individual;
      const normalizedRule = rule.tiers ? buildRuleFromTiers(rule.tiers) : rule;
      const summary = formatThresholdSummary(normalizedRule);
      const changeDetails = describeThresholdChanges(prevRule, normalizedRule);
      const tiersDesc = getNormalizedTiers(normalizedRule);
      const detailText = tiersDesc
        .map((t) => `${t.label}: ≥${t.minScore}`)
        .join(' · ');

      const nextThresholds: ThresholdConfig = {
        individual: normalizedRule,
        collective: normalizedRule,
      };
      const auditEntry: ThresholdAuditEntry = {
        id: `th-${Date.now()}`,
        time: getNowTimestamp(),
        target: 'Tất cả quân nhân',
        thresholds: summary,
        changeDetails,
        user: currentUserName,
      };
      setThresholds(nextThresholds);
      setThresholdAudits((prev) => [auditEntry, ...prev]);
      const sysLog = appendSystemLog({
        category: 'Ngưỡng & Công thức',
        action: 'Cập nhật ngưỡng xếp loại',
        target: 'Tất cả quân nhân',
        detail: changeDetails.length > 0 ? changeDetails.join(' | ') : detailText,
      });
      if (canSyncApi()) {
        apiUpdateThresholds(nextThresholds, auditEntry, sysLog).catch(() => {});
      }
    },
    [role, thresholds, currentUserName, appendSystemLog, canSyncApi],
  );

  const addOrgUnit = useCallback(
    (name: string, parentName: string | null = null) => {
      if (role !== 'reviewer') {
        return { ok: false, error: 'Chỉ Admin (Quản lý hệ thống) mới có quyền thêm đơn vị.' };
      }
      const normalized = name.trim().replace(/\s+/g, ' ');
      if (!normalized) {
        return { ok: false, error: 'Vui lòng nhập tên đơn vị hoặc phạm vi phụ trách.' };
      }
      const cleanName = normalized.charAt(0).toUpperCase() + normalized.slice(1);
      if (orgUnits.some((u) => u.toLowerCase() === cleanName.toLowerCase())) {
        return { ok: false, error: `Đơn vị "${cleanName}" đã tồn tại trong danh sách.` };
      }
      triggerCrudLoading('Đang thêm đơn vị...');
      setOrgUnits((prev) => [...prev, cleanName]);
      const sysLog = appendSystemLog({
        category: 'Hệ thống',
        action: 'Thêm đơn vị / phạm vi phụ trách',
        target: cleanName,
        detail: 'Đồng bộ với danh mục tài khoản và bộ lọc đơn vị',
      });
      if (canSyncApi()) {
        apiCreateOrgUnit(cleanName, sysLog, parentName).catch(() => {});
      }
      return { ok: true };
    },
    [role, orgUnits, appendSystemLog, canSyncApi],
  );

  const updateOrgUnit = useCallback(
    (prevName: string, nextName: string, parentName: string | null = null) => {
      if (role !== 'reviewer') {
        return { ok: false, error: 'Chỉ Admin (Quản lý hệ thống) mới có quyền sửa đơn vị.' };
      }
      const normalized = nextName.trim().replace(/\s+/g, ' ');
      if (!normalized) {
        return { ok: false, error: 'Tên đơn vị không được để trống.' };
      }
      const cleanNext = normalized.charAt(0).toUpperCase() + normalized.slice(1);
      if (
        orgUnits.some(
          (u) => u !== prevName && u.toLowerCase() === cleanNext.toLowerCase(),
        )
      ) {
        return { ok: false, error: `Đơn vị "${cleanNext}" đã tồn tại trong danh sách.` };
      }
      setOrgUnits((prev) => prev.map((u) => (u === prevName ? cleanNext : u)));
      setUsers((prev) =>
        prev.map((u) => {
          const scopes = parseUserScopes(u.scope);
          if (!scopes.includes(prevName)) return u;
          return {
            ...u,
            scope: formatUserScopes(scopes.map((s) => (s === prevName ? cleanNext : s))),
          };
        }),
      );
      setSubjects((prev) =>
        prev.map((s) => (s.group === prevName ? { ...s, group: cleanNext } : s)),
      );
      const sysLog = appendSystemLog({
        category: 'Hệ thống',
        action: 'Cập nhật đơn vị / phạm vi phụ trách',
        target: cleanNext,
        detail: `${prevName} → ${cleanNext}`,
      });
      if (canSyncApi()) {
        apiRenameOrgUnit(prevName, cleanNext, sysLog, parentName).catch(() => {});
      }
      return { ok: true };
    },
    [role, orgUnits, appendSystemLog, canSyncApi],
  );

  const deleteOrgUnit = useCallback(
    (name: string, descendants: string[] = [name]) => {
      if (role !== 'reviewer') {
        return { ok: false, error: 'Chỉ Admin (Quản lý hệ thống) mới có quyền xóa đơn vị.' };
      }
      triggerCrudLoading('Đang xóa đơn vị...');
      setOrgUnits((prev) => prev.filter((u) => !descendants.includes(u)));
      setSubjects((prev) => prev.filter((subject) => !descendants.includes(subject.group)));
      setUsers((prev) => prev.map((user) => ({ ...user, scope: formatUserScopes(parseUserScopes(user.scope).filter((scope) => !descendants.includes(scope))) })) );
      const sysLog = appendSystemLog({
        category: 'Hệ thống',
        action: 'Xóa đơn vị / phạm vi phụ trách',
        target: name,
        detail: `Xóa toàn bộ nhánh: ${descendants.join(' → ')}`,
      });
      if (canSyncApi()) {
        apiDeleteOrgUnit(name, sysLog).catch(() => {});
      }
      return { ok: true };
    },
    [role, orgUnits, appendSystemLog, canSyncApi],
  );

  const value: AppDataContextValue = {
    isAuthenticated,
    role,
    isAdmin,
    isAccountAdmin,
    isSuperAdmin,
    currentUser,
    currentUserName,
    currentUserRoleLabel,
    currentUserInitials,
    currentRoute,
    previousRoute:
      historyStack.length > 0 ? historyStack[historyStack.length - 1].route : null,
    activeNavSection,
    selectedSubjectId,
    selectedMonth,
    selectedMonthLabel: selectedMonthMeta.label,
    selectedMonthShort: selectedMonthMeta.short,
    globalSearch,
    subjects,
    scores,
    auditLogs,
    criteria,
    users,
    orgUnits,
    thresholds,
    thresholdAudits,
    notifications,
    systemLogs,
    toast,
    isAppBooting,
    isNavigating,
    isCrudLoading,
    crudLoadingLabel,
    theme,
    setTheme,
    toggleTheme,
    setRole,
    setSelectedMonth,
    setGlobalSearch,
    navigate,
    goBack,
    login,
    logout,
    showToast,
    pauseToast,
    resumeToast,
    dismissToast,
    markAllNotificationsRead,
    saveScoreRecord,
    addSubject,
    updateSubject,
    transferSubject,
    archiveSubject,
    deleteSubject,
    deleteSubjects,
    addCriterion,
    updateCriterion,
    deleteCriterion,
    toggleCriterion,
    resetDefaultCriteria,
    addUser,
    updateUser,
    toggleUserActive,
    updateCurrentProfile,
    addOrgUnit,
    updateOrgUnit,
    deleteOrgUnit,
    updateThresholdRule,
    classifyScore,
    computeFinalScore,
  };

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData() {
  const ctx = useContext(AppDataContext);
  if (!ctx) {
    throw new Error('useAppData must be used inside AppDataProvider');
  }
  return ctx;
}
