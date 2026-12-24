import type {
  AuditLogEntry,
  CriterionItem,
  NotificationItem,
  ScoreEntry,
  SubjectRecord,
  SystemLogEntry,
  SystemUser,
  ThresholdAuditEntry,
  ThresholdConfig,
} from '../types/emulation';
import { normalizeUsername } from './textFormat';

export interface BackendStatePayload {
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
}

const AUTH_TOKEN_KEY = 'td_auth_token';
const REMEMBER_LOGIN_KEY = 'td_remember_login';

export function getRememberLogin(): boolean {
  try {
    return localStorage.getItem(REMEMBER_LOGIN_KEY) === '1';
  } catch {
    return false;
  }
}

export function setRememberLogin(remember: boolean): void {
  try {
    if (remember) localStorage.setItem(REMEMBER_LOGIN_KEY, '1');
    else localStorage.removeItem(REMEMBER_LOGIN_KEY);
  } catch {
    // ignore storage errors
  }
}

export function getAuthToken(): string | null {
  try {
    // Without "remember me", keep the token only for this WebView session.
    if (getRememberLogin()) return localStorage.getItem(AUTH_TOKEN_KEY);
    const sessionToken = sessionStorage.getItem(AUTH_TOKEN_KEY);
    // Remove persistent tokens left by older builds when remember-me was not enabled.
    localStorage.removeItem(AUTH_TOKEN_KEY);
    return sessionToken;
  } catch {
    return null;
  }
}

export function setAuthToken(token: string | null): void {
  try {
    if (token) {
      if (getRememberLogin()) {
        localStorage.setItem(AUTH_TOKEN_KEY, token);
        sessionStorage.removeItem(AUTH_TOKEN_KEY);
      } else {
        sessionStorage.setItem(AUTH_TOKEN_KEY, token);
        localStorage.removeItem(AUTH_TOKEN_KEY);
      }
    } else {
      localStorage.removeItem(AUTH_TOKEN_KEY);
      sessionStorage.removeItem(AUTH_TOKEN_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

const API_BASE_KEY = 'td_api_base';

/** Bản Tauri không được phục vụ từ chính máy chủ API nên bắt buộc phải có địa chỉ máy chủ. */
export const IS_TAURI = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
const TAURI_BOOT_STARTED_AT = Date.now();

/**
 * Chuẩn hóa địa chỉ máy chủ người dùng nhập: "192.168.1.10:3001" → "http://192.168.1.10:3001".
 * Trả về chuỗi rỗng nếu không hợp lệ.
 */
export function normalizeApiBase(input: string): string {
  const raw = input.trim();
  if (!raw) return '';
  const withScheme = /^https?:\/\//i.test(raw) ? raw : `http://${raw}`;
  try {
    const url = new URL(withScheme);
    return url.origin;
  } catch {
    return '';
  }
}

/**
 * Địa chỉ gốc của API. Rỗng = dùng URL tương đối (bản web phục vụ từ chính máy chủ,
 * hoặc `npm run dev` qua proxy của Vite).
 */
export function getApiBase(): string {
  // Desktop Tauri runs its own loopback-only Express + SQLite process.
  // A build-time VITE_API_BASE can later opt into a LAN server without
  // changing the API contract or the rest of the application.
  if (IS_TAURI) {
    return normalizeApiBase(import.meta.env.VITE_API_BASE ?? '') || 'http://127.0.0.1:3001';
  }

  // Deployment-time VITE_API_BASE is authoritative for all browser clients.
  const configuredBase = normalizeApiBase(import.meta.env.VITE_API_BASE ?? '');
  if (configuredBase) return configuredBase;

  // Per-browser override is retained only when no environment value is configured.
  try {
    const saved = localStorage.getItem(API_BASE_KEY);
    if (saved) return normalizeApiBase(saved);
  } catch {
    // ignore storage errors
  }
  return '';
}

export function setApiBase(url: string | null): void {
  try {
    const normalized = url ? normalizeApiBase(url) : '';
    if (normalized) {
      localStorage.setItem(API_BASE_KEY, normalized);
    } else {
      localStorage.removeItem(API_BASE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

/** Tauri luôn có API loopback mặc định; VITE_API_BASE có thể thay bằng API LAN khi triển khai sau. */
export function isApiBaseMissing(): boolean {
  return IS_TAURI && !getApiBase();
}

/** Kiểm tra máy chủ có phản hồi đúng API hay không (dùng ở màn hình đăng nhập). */
export async function testApiConnection(base: string): Promise<boolean> {
  const normalized = normalizeApiBase(base);
  if (!normalized) return false;
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(`${normalized}/api/public/org-units`, { signal: controller.signal });
    if (!res.ok) return false;
    const data = (await res.json().catch(() => null)) as { ok?: boolean } | null;
    return Boolean(data && data.ok);
  } catch {
    return false;
  } finally {
    window.clearTimeout(timer);
  }
}

async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  if (isApiBaseMissing()) {
    throw new ApiError('Chưa cấu hình địa chỉ máy chủ.', 0);
  }
  const url = `${getApiBase()}${path}`;
  const token = getAuthToken();
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let res: Response | undefined;
  let lastNetworkError = false;
  // Tauri starts the local Express/SQLite process in parallel with the window.
  // Retry transient startup failures, but bound every request and the whole
  // startup retry window so the React splash/skeleton can never wait forever.
  const method = (options.method || 'GET').toUpperCase();
  const isSafeStartupRequest = method === 'GET' || path === '/api/auth/login';
  const startupDeadline = TAURI_BOOT_STARTED_AT + 20_000;
  const isStartupWindow = Date.now() < startupDeadline;
  const shouldRetryStartup = IS_TAURI && isSafeStartupRequest && isStartupWindow;
  const attempts = shouldRetryStartup ? 30 : 1;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    if (shouldRetryStartup && Date.now() >= startupDeadline) break;
    const controller = new AbortController();
    const timeoutMs = shouldRetryStartup ? 2_500 : 15_000;
    const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);
    const abortFromCaller = () => controller.abort(options.signal?.reason);
    if (options.signal?.aborted) abortFromCaller();
    else options.signal?.addEventListener('abort', abortFromCaller, { once: true });
    try {
      res = await fetch(url, { ...options, headers, signal: controller.signal });
      lastNetworkError = false;
      break;
    } catch {
      lastNetworkError = true;
      if (attempt + 1 < attempts && Date.now() < startupDeadline) {
        await new Promise((resolve) => window.setTimeout(resolve, Math.min(200 + attempt * 100, 500)));
      }
    } finally {
      window.clearTimeout(timeoutId);
      options.signal?.removeEventListener('abort', abortFromCaller);
    }
  }
  if (!res && lastNetworkError) {
    throw new ApiError(
      IS_TAURI
        ? 'Dịch vụ dữ liệu cục bộ chưa khởi động được. Hãy thử đóng và mở lại ứng dụng; nếu vẫn lỗi, kiểm tra data/backend-error.log.'
        : 'Không kết nối được tới máy chủ. Kiểm tra địa chỉ máy chủ và mạng LAN.',
      0,
    );
  }
  if (!res) {
    throw new ApiError('Không nhận được phản hồi từ máy chủ.', 0);
  }
  const data = (await res.json().catch(() => ({}))) as T & { ok?: boolean; error?: string };
  if (!res.ok) {
    if (res.status === 401 && path !== '/api/auth/login') {
      window.dispatchEvent(new CustomEvent('td:session-invalid', { detail: data.error || 'Phiên đăng nhập đã bị thay thế trên thiết bị khác.' }));
    }
    if (res.status === 409) {
      window.dispatchEvent(new CustomEvent('td:version-conflict', { detail: data.error || 'Dữ liệu vừa được cập nhật ở máy khác. Hãy tải lại trước khi sửa tiếp.' }));
    }
    throw new ApiError(data.error || `HTTP ${res.status}`, res.status);
  }
  return data;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function fetchPublicOrgUnits(): Promise<string[]> {
  const res = await apiFetch<{ ok: boolean; orgUnits: string[] }>('/api/public/org-units');
  return res.orgUnits;
}

export async function apiLogin(
  username: string,
  password: string,
  unit?: string,
): Promise<{ token: string; user: SystemUser }> {
  const res = await apiFetch<{ ok: boolean; token: string; user: SystemUser }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username: normalizeUsername(username), password, unit }),
  });
  setAuthToken(res.token);
  return { token: res.token, user: res.user };
}

export async function apiCheckSession(): Promise<void> {
  await apiFetch<{ ok: boolean; user: SystemUser }>('/api/auth/me');
}

export async function fetchBootstrapState(): Promise<BackendStatePayload> {
  const res = await apiFetch<{ ok: boolean; data: BackendStatePayload }>('/api/bootstrap');
  return res.data;
}

export async function apiUpsertScore(
  score: ScoreEntry,
  auditLog?: AuditLogEntry,
  systemLog?: SystemLogEntry,
  expectedVersion: number = score.version ?? 0,
): Promise<number> {
  const requestId = globalThis.crypto?.randomUUID?.()
    ?? `score-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const body = JSON.stringify({ score, auditLog, systemLog, expectedVersion, requestId });
  try {
    const res = await apiFetch<{ ok: boolean; version: number }>('/api/scores', {
      method: 'PUT',
      body,
    });
    return res.version;
  } catch (error) {
    // A LAN timeout may happen after the server committed. Retry once with the
    // same idempotency key so the score/audit rows are not written twice.
    if (error instanceof ApiError && error.status === 0) {
      const retry = await apiFetch<{ ok: boolean; version: number }>('/api/scores', {
        method: 'PUT',
        body,
      });
      return retry.version;
    }
    throw error;
  }
}

export async function apiCreateSubject(
  subject: Omit<SubjectRecord, 'id'>,
  systemLog?: SystemLogEntry,
): Promise<SubjectRecord> {
  const res = await apiFetch<{ ok: boolean; subject: SubjectRecord }>('/api/subjects', {
    method: 'POST',
    body: JSON.stringify({ subject, systemLog }),
  });
  return res.subject;
}

export async function apiUpdateSubject(
  subject: SubjectRecord,
  systemLog?: SystemLogEntry,
): Promise<void> {
  const res = await apiFetch<{ ok: boolean; version: number }>(`/api/subjects/${encodeURIComponent(subject.id)}`, { method: 'PUT', body: JSON.stringify({ subject, systemLog, expectedVersion: subject.version ?? 0 }) });
  subject.version = res.version;
}
export async function apiDeleteSubject(id: string, systemLog?: SystemLogEntry): Promise<void> {
  await apiFetch<{ ok: boolean }>(`/api/subjects/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    body: JSON.stringify({ systemLog }),
  });
}

export async function apiDeleteSubjects(ids: string[], systemLogs: SystemLogEntry[]): Promise<void> {
  await apiFetch<{ ok: boolean }>('/api/subjects/bulk-delete', {
    method: 'DELETE',
    body: JSON.stringify({ ids, systemLogs }),
  });
}

export async function apiCreateCriterion(
  criterion: CriterionItem,
  systemLog?: SystemLogEntry,
): Promise<void> {
  const res = await apiFetch<{ ok: boolean; version: number }>('/api/criteria', { method: 'POST', body: JSON.stringify({ criterion, systemLog, expectedVersion: criterion.version ?? 0 }) });
  criterion.version = res.version;
}

export async function apiUpdateCriterion(
  criterion: CriterionItem,
  systemLog?: SystemLogEntry,
): Promise<void> {
  const res = await apiFetch<{ ok: boolean; version: number }>(`/api/criteria/${encodeURIComponent(criterion.id)}`, { method: 'PUT', body: JSON.stringify({ criterion, systemLog, expectedVersion: criterion.version ?? 0 }) });
  criterion.version = res.version;
}

export async function apiDeleteCriterion(
  id: string,
  systemLog?: SystemLogEntry,
): Promise<void> {
  await apiFetch<{ ok: boolean }>(`/api/criteria/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    body: JSON.stringify({ systemLog }),
  });
}

export async function apiResetCriteria(
  criteria: CriterionItem[],
  systemLog?: SystemLogEntry,
): Promise<void> {
  await apiFetch<{ ok: boolean }>('/api/criteria/reset', {
    method: 'POST',
    body: JSON.stringify({ criteria, systemLog }),
  });
}

export async function apiCreateUser(
  user: SystemUser,
  systemLog?: SystemLogEntry,
): Promise<void> {
  const res = await apiFetch<{ ok: boolean; version: number }>('/api/users', { method: 'POST', body: JSON.stringify({ user, systemLog, expectedVersion: user.version ?? 0 }) });
  user.version = res.version;
}

export async function apiUpdateUser(
  user: SystemUser,
  systemLog?: SystemLogEntry,
): Promise<void> {
  const res = await apiFetch<{ ok: boolean; version: number }>(`/api/users/${encodeURIComponent(user.id)}`, { method: 'PUT', body: JSON.stringify({ user, systemLog, expectedVersion: user.version ?? 0 }) });
  user.version = res.version;
}

export async function apiGetOrgUnitHierarchy(): Promise<Array<{ name: string; parentName: string | null }>> {
  const res = await apiFetch<{ ok: boolean; orgUnits: string[]; hierarchy?: Array<{ name: string; parentName: string | null }> }>('/api/public/org-units');
  return res.hierarchy ?? res.orgUnits?.map((name: string) => ({ name, parentName: null })) ?? [];
}

export async function apiGetOrgUnitDescendants(name: string): Promise<string[]> {
  const res = await apiFetch<{ ok: boolean; units: string[] }>(`/api/org-units/${encodeURIComponent(name)}/descendants`);
  return res.units;
}

export async function apiCreateOrgUnit(
  name: string,
  systemLog?: SystemLogEntry,
  parentName: string | null = null,
): Promise<void> {
  await apiFetch<{ ok: boolean }>('/api/org-units', {
    method: 'POST',
    body: JSON.stringify({ name, parentName, systemLog }),
  });
}

export async function apiRenameOrgUnit(
  prevName: string,
  nextName: string,
  systemLog?: SystemLogEntry,
  parentName: string | null = null,
): Promise<void> {
  await apiFetch<{ ok: boolean }>('/api/org-units', {
    method: 'PUT',
    body: JSON.stringify({ prevName, nextName, parentName, systemLog }),
  });
}

export async function apiDeleteOrgUnit(
  name: string,
  systemLog?: SystemLogEntry,
): Promise<void> {
  await apiFetch<{ ok: boolean }>(`/api/org-units/${encodeURIComponent(name)}`, {
    method: 'DELETE',
    body: JSON.stringify({ systemLog }),
  });
}

export async function apiUpdateThresholds(
  thresholds: ThresholdConfig,
  audit?: ThresholdAuditEntry,
  systemLog?: SystemLogEntry,
): Promise<void> {
  await apiFetch<{ ok: boolean }>('/api/thresholds', {
    method: 'PUT',
    body: JSON.stringify({ thresholds, audit, systemLog }),
  });
}


export async function apiMarkNotificationsRead(): Promise<void> {
  await apiFetch<{ ok: boolean }>('/api/notifications/read-all', {
    method: 'POST',
  });
}

export async function apiAppendSystemLog(systemLog: SystemLogEntry): Promise<void> {
  await apiFetch<{ ok: boolean }>('/api/system-logs', {
    method: 'POST',
    body: JSON.stringify({ systemLog }),
  });
}


export interface LoginSettings {
  background: string;
}

export async function fetchPublicLoginSettings(): Promise<LoginSettings> {
  const res = await apiFetch<{ ok: boolean; background: string }>('/api/public/login-settings');
  return { background: res.background };
}

export async function apiSaveLoginSettings(settings: LoginSettings): Promise<LoginSettings> {
  const res = await apiFetch<{ ok: boolean; background: string }>('/api/login-settings', {
    method: 'PUT',
    body: JSON.stringify(settings),
  });
  return { background: res.background };
}
