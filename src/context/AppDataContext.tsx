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
  INITIAL_CRITERIA,
  INITIAL_THRESHOLDS,
  SUPER_ADMIN_USER,
} from '../data/initialData';
import {
  ApiError,
  apiAppendSystemLog,
  apiMarkNotificationsRead,
  fetchBootstrapState,
  fetchPublicOrgUnits,
  getAuthToken,
  getRememberLogin,
  IS_TAURI,
  setAuthToken,
  type BackendStatePayload,
} from '../utils/apiClient';
import { buildUrlForRoute, getRouteLabel, parseLocationToRoute, type NavigationEntry } from './appDataNavigation';
import type { AppDataContextValue } from './appDataTypes';
import { sanitizePersisted } from '../utils/sanitizeState';
import { loadPersisted, STORAGE_KEY, LEGACY_STORAGE_KEYS, type PersistedState } from './appDataPersistence';
import { createInitialAppDataState } from './appDataInitialState';
import { useThemePreference } from './useThemePreference';
import { useAppToast } from './useAppToast';
import { useCrudLoading } from './useCrudLoading';
import { useSessionMonitor } from './useSessionMonitor';
import { formatUserScopes, hasSystemWideScope, parseUserScopes } from '../utils/scopeUtils';
import { getInitials, getNowTimestamp } from './appDataFormatters';
import { buildSystemLogEntry } from './appDataSystemLogs';
import { useSubjectOperations } from './useSubjectOperations';
import { useCriterionOperations } from './useCriterionOperations';
import { useUserAccountOperations } from './useUserAccountOperations';
import { useScoringOperations } from './useScoringOperations';
import { useOrgUnitOperations } from './useOrgUnitOperations';
import { useAppNavigation } from './useAppNavigation';
import { useAppAuthentication } from './useAppAuthentication';
import type {
  AuditLogEntry,
  CriterionItem,
  NotificationItem,
  RoleType,
  RouteId,
  ScoreEntry,
  SubjectRecord,
  SystemLogCategory,
  SystemLogEntry,
  SystemUser,
  ThresholdAuditEntry,
  ThresholdConfig,
} from '../types/emulation';

// Bản Tauri: dữ liệu nghiệp vụ luôn lấy từ máy chủ API (SQLite nằm trên máy chủ).
// localStorage chỉ giữ phiên đăng nhập, không cache hồ sơ trên máy trạm.

const AppDataContext = createContext<AppDataContextValue | null>(null);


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

  const initialData = useMemo(() => createInitialAppDataState(persisted), [persisted]);
  const [subjects, setSubjects] = useState<SubjectRecord[]>(initialData.subjects);
  const [scores, setScores] = useState<ScoreEntry[]>(initialData.scores);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(initialData.auditLogs);
  const [criteria, setCriteria] = useState<CriterionItem[]>(initialData.criteria);
  const [orgUnits, setOrgUnits] = useState<string[]>(initialData.orgUnits);
  const [users, setUsers] = useState<SystemUser[]>(initialData.users);
  const [thresholds, setThresholds] = useState<ThresholdConfig>(initialData.thresholds);
  const [thresholdAudits, setThresholdAudits] = useState<ThresholdAuditEntry[]>(initialData.thresholdAudits);
  const [notifications, setNotifications] = useState<NotificationItem[]>(initialData.notifications);
  const [systemLogs, setSystemLogs] = useState<SystemLogEntry[]>(initialData.systemLogs);
  const [isAppBooting, setIsAppBooting] = useState<boolean>(true);
  const backendHydratedRef = useRef<boolean>(false);

  const canSyncApi = useCallback(
    () => backendHydratedRef.current && Boolean(getAuthToken()),
    [],
  );

  const { isCrudLoading, crudLoadingLabel, triggerCrudLoading } = useCrudLoading();
  const { theme, setTheme, toggleTheme } = useThemePreference();

  const applyBackendState = useCallback((data: BackendStatePayload) => {
    setSubjects(data.subjects);
    setScores(data.scores);
    setAuditLogs(data.auditLogs);
    const safeCriteria =
      sanitizePersisted({ criteria: data.criteria }).criteria ?? INITIAL_CRITERIA;
    setCriteria(safeCriteria);
    setUsers(data.users);
    setOrgUnits(data.orgUnits);
    setThresholds({ individual: data.thresholds.individual });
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

  const { toast, showToast, pauseToast, resumeToast, dismissToast } = useAppToast();

  const handleVersionConflict = useCallback((event: Event) => {
    const message = (event as CustomEvent<string>).detail || 'Dữ liệu đã thay đổi ở máy khác. Vui lòng tải lại trang.';
    showToast(message, 'error');
  }, [showToast]);

  const currentUser = useMemo(() => {
    const cleanLogged = loggedInUsername.trim().toLowerCase();
    return (
      users.find((u) => u.username.trim().toLowerCase() === cleanLogged) ?? users[0]
    );
  }, [users, loggedInUsername]);

  const currentUserName = useMemo(() => {
    if (currentUser) return currentUser.name;
    return 'Người chấm';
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
      const logEntry = buildSystemLogEntry(
        entry,
        `syslog-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        getNowTimestamp(),
        currentUserName,
        currentUserRoleLabel,
      );
      setSystemLogs((prev) => [logEntry, ...prev]);
      if (persistStandalone && canSyncApi()) {
        apiAppendSystemLog(logEntry).catch(() => {});
      }
      return logEntry;
    },
    [currentUserName, currentUserRoleLabel, canSyncApi],
  );

  const { login, logout, handleSessionInvalid } = useAppAuthentication({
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
  });

  useSessionMonitor(
    isAuthenticated && backendHydratedRef.current,
    handleSessionInvalid,
    handleVersionConflict,
  );

  const setRole = useCallback(
    (nextRole: RoleType) => {
      if (!isAccountAdmin) {
        showToast(
          'Chỉ Quản lý hệ thống mới được sử dụng chế độ hiển thị vai trò.',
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

  const { navigate, goBack } = useAppNavigation({
    role,
    canManageCriteria,
    currentRoute,
    selectedSubjectId,
    activeNavSection,
    historyStack,
    setHistoryStack,
    setSelectedSubjectId,
    setActiveNavSection,
    pendingScrollRestoreRef,
    routerNavigate,
    showToast,
  });

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    if (canSyncApi()) {
      apiMarkNotificationsRead().catch(() => {});
    }
  }, [canSyncApi]);

  const { computeFinalScore, classifyScore, saveScoreRecord, updateThresholdRule } = useScoringOperations({
    scores,
    setScores,
    subjects,
    setAuditLogs,
    setNotifications,
    thresholds,
    setThresholds,
    setThresholdAudits,
    role,
    currentUserName,
    isAccountAdmin,
    appendSystemLog,
    canSyncApi,
    showToast,
    triggerCrudLoading,
  });

  const { addSubject, updateSubject, transferSubject, archiveSubject, deleteSubject, deleteSubjects } = useSubjectOperations({
    subjects,
    setSubjects,
    setScores,
    setAuditLogs,
    isAdmin,
    appendSystemLog,
    canSyncApi,
    showToast,
    triggerCrudLoading,
    applyBackendState,
  });

  const { addCriterion, updateCriterion, toggleCriterion, deleteCriterion, resetDefaultCriteria } = useCriterionOperations({
    criteria,
    setCriteria,
    canManageCriteria,
    appendSystemLog,
    canSyncApi,
    triggerCrudLoading,
  });

  const { addUser, updateUser, toggleUserActive, updateCurrentProfile } = useUserAccountOperations({
    users,
    setUsers,
    orgUnits,
    role,
    setRoleState,
    currentUser,
    loggedInUsername,
    setLoggedInUsername,
    isSuperAdmin,
    appendSystemLog,
    canSyncApi,
    showToast,
    triggerCrudLoading,
  });

  const { addOrgUnit, updateOrgUnit, deleteOrgUnit } = useOrgUnitOperations({
    orgUnits,
    setOrgUnits,
    users,
    setUsers,
    subjects,
    setSubjects,
    role,
    appendSystemLog,
    canSyncApi,
    triggerCrudLoading,
  });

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

export { getRouteLabel };
