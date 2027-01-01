import { getRememberLogin, IS_TAURI } from '../../utils/apiClient';
import { sanitizePersisted } from '../../utils/sanitizeState';
import type {
  AuditLogEntry,
  CriterionItem,
  NotificationItem,
  RoleType,
  ScoreEntry,
  SubjectRecord,
  SystemLogEntry,
  SystemUser,
  ThresholdAuditEntry,
  ThresholdConfig,
} from '../../types/emulation';

export const STORAGE_KEY = 'td_app_state_v3';
export const LEGACY_STORAGE_KEYS = ['td_app_state_v2', 'td_app_state_v1'] as const;

export interface PersistedState {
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
    const v2Raw =
      !IS_TAURI || getRememberLogin() ? localStorage.getItem(LEGACY_STORAGE_KEYS[0]) : null;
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
    const v1Raw =
      !IS_TAURI || getRememberLogin() ? localStorage.getItem(LEGACY_STORAGE_KEYS[1]) : null;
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

export function loadPersisted(): PersistedState {
  const data = sanitizePersisted(loadPersistedRaw());
  // Chỉ dọn bộ dữ liệu demo cũ đã biết (100 tài khoản mã usr-N),
  // không đụng tới dữ liệu thực tế nếu người dùng đã tự nhập.
  const hasLegacyDemoUsers =
    Array.isArray(data.users) &&
    data.users.length >= 50 &&
    data.users.filter((u: SystemUser) => /^usr-\d+$/.test(u.id)).length >= 50;
  if (hasLegacyDemoUsers && !data.sampleDataRemoved) {
    data.orgUnits = [];
    data.subjects = [];
    data.scores = [];
    data.auditLogs = [];
    data.notifications = [];
    data.systemLogs = [];
    data.users = (data.users ?? []).filter(
      (u: SystemUser) =>
        u.id === 'usr-admin' ||
        u.id === 'usr-super-admin' ||
        u.username === 'admin' ||
        u.username === 'taipro'
    );
    data.sampleDataRemoved = true;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      /* ignore */
    }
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
