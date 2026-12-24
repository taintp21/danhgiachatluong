import { useCallback } from 'react';
import type { Dispatch, MutableRefObject, SetStateAction } from 'react';
import type { NavigateFunction } from 'react-router-dom';
import {
  INITIAL_CRITERIA,
  INITIAL_THRESHOLDS,
  SYSTEM_ADMIN_SCOPE,
} from '../../data/initialData';
import {
  ApiError,
  apiLogin,
  fetchBootstrapState,
  IS_TAURI,
  setAuthToken,
  setRememberLogin,
  type BackendStatePayload,
} from '../../utils/apiClient';
import type {
  AuditLogEntry,
  CriterionItem,
  NotificationItem,
  RoleType,
  ScoreEntry,
  SubjectRecord,
  SystemLogCategory,
  SystemLogEntry,
  SystemUser,
  ThresholdAuditEntry,
  ThresholdConfig,
} from '../../types/emulation';
import { buildLocalLoginPlan, isAdminAccountUser } from './appDataAuthentication';
import { buildUrlForRoute, type NavigationEntry } from '../navigation/appDataNavigation';
import { normalizeUsername } from '../../utils/textFormat';

type AppendAuthLog = (
  entry: {
    category: SystemLogCategory;
    action: string;
    target: string;
    detail: string;
    actor?: string;
    actorRole?: string;
  },
  persistStandalone?: boolean,
) => SystemLogEntry;

interface UseAppAuthenticationInput {
  users: SystemUser[];
  currentUser: SystemUser | undefined;
  currentUserName: string;
  loggedInUsername: string;
  setLoggedInUsername: Dispatch<SetStateAction<string>>;
  setRoleState: Dispatch<SetStateAction<RoleType>>;
  setIsAuthenticated: Dispatch<SetStateAction<boolean>>;
  setHistoryStack: Dispatch<SetStateAction<NavigationEntry[]>>;
  setActiveNavSection: Dispatch<SetStateAction<'default' | 'settings' | 'thresholds'>>;
  setSubjects: Dispatch<SetStateAction<SubjectRecord[]>>;
  setScores: Dispatch<SetStateAction<ScoreEntry[]>>;
  setAuditLogs: Dispatch<SetStateAction<AuditLogEntry[]>>;
  setCriteria: Dispatch<SetStateAction<CriterionItem[]>>;
  setUsers: Dispatch<SetStateAction<SystemUser[]>>;
  setThresholds: Dispatch<SetStateAction<ThresholdConfig>>;
  setThresholdAudits: Dispatch<SetStateAction<ThresholdAuditEntry[]>>;
  setNotifications: Dispatch<SetStateAction<NotificationItem[]>>;
  setSystemLogs: Dispatch<SetStateAction<SystemLogEntry[]>>;
  backendHydratedRef: MutableRefObject<boolean>;
  applyBackendState: (data: BackendStatePayload) => void;
  appendSystemLog: AppendAuthLog;
  routerNavigate: NavigateFunction;
  showToast: (message: string, tone?: 'info' | 'success' | 'error') => void;
}

export function useAppAuthentication({
  users,
  currentUser,
  currentUserName,
  loggedInUsername,
  setLoggedInUsername,
  setRoleState,
  setIsAuthenticated,
  setHistoryStack,
  setActiveNavSection,
  setSubjects,
  setScores,
  setAuditLogs,
  setCriteria,
  setUsers,
  setThresholds,
  setThresholdAudits,
  setNotifications,
  setSystemLogs,
  backendHydratedRef,
  applyBackendState,
  appendSystemLog,
  routerNavigate,
  showToast,
}: UseAppAuthenticationInput) {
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
        const isAdminAccount = isAdminAccountUser(matched);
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
              ? `Đơn vị: ${logUnit} · Đăng nhập với vai trò ${isAdminAccount ? 'Quản lý hệ thống' : 'Người chấm'}`
              : `Đăng nhập với vai trò ${isAdminAccount ? 'Quản lý hệ thống' : 'Người chấm'}`,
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
      }

      if (!import.meta.env.DEV || IS_TAURI) {
        return {
          ok: false,
          error: IS_TAURI
            ? 'Không kết nối được dịch vụ dữ liệu cục bộ. Hãy đóng và mở lại ứng dụng.'
            : 'Không kết nối được máy chủ. Vui lòng thử lại sau.',
        };
      }

      const matched = users.find((u) => u.username.toLowerCase() === cleanUser.toLowerCase());
      const plan = buildLocalLoginPlan(matched, password, cleanUnit);
      if (!plan.ok) return { ok: false, error: plan.error };
      const { user: localUser, isAdminAccount, logUnit } = plan;
      setLoggedInUsername(localUser.username);
      setRoleState(localUser.roleKey);
      setIsAuthenticated(true);
      setHistoryStack([]);
      setActiveNavSection('default');

      routerNavigate(buildUrlForRoute('dashboard'));
      appendSystemLog({
        category: 'Hệ thống',
        action: 'Đăng nhập hệ thống',
        target: `${localUser.name} (${localUser.username})`,
        detail: logUnit
          ? `Đơn vị: ${logUnit} · Đăng nhập với vai trò ${localUser.role}`
          : `Đăng nhập với vai trò ${localUser.role}`,
        actor: localUser.name,
        actorRole: localUser.role,
      });
      return { ok: true };
    },
    [
      users, appendSystemLog, applyBackendState, routerNavigate,
      setLoggedInUsername, setRoleState, setIsAuthenticated,
      setHistoryStack, setActiveNavSection, backendHydratedRef,
    ],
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
  }, [
    appendSystemLog, currentUser, currentUserName, loggedInUsername,
    routerNavigate, backendHydratedRef, setSubjects, setScores, setAuditLogs,
    setCriteria, setUsers, setThresholds, setThresholdAudits,
    setNotifications, setSystemLogs, setIsAuthenticated, setHistoryStack,
    setActiveNavSection,
  ]);

  const handleSessionInvalid = useCallback((event: Event) => {
    const message = (event as CustomEvent<string>).detail || 'Phiên đăng nhập đã kết thúc.';
    setAuthToken(null);
    backendHydratedRef.current = false;
    setIsAuthenticated(false);
    setHistoryStack([]);
    setActiveNavSection('default');
    // Session invalidation is surfaced through the login flow; route immediately.
    showToast(message, 'error');
    routerNavigate(buildUrlForRoute('login'), { replace: true });
  }, [
    routerNavigate, backendHydratedRef, setIsAuthenticated,
    setHistoryStack, setActiveNavSection, showToast,
  ]);

  return { login, logout, handleSessionInvalid };
}
