import { useEffect } from 'react';
import type { Dispatch, MutableRefObject, SetStateAction } from 'react';
import type { NavigateFunction } from 'react-router-dom';
import { invoke } from '@tauri-apps/api/core';
import {
  ApiError,
  fetchBootstrapState,
  fetchPublicOrgUnits,
  getAuthToken,
  getRememberLogin,
  IS_TAURI,
  setAuthToken,
  type BackendStatePayload,
} from '../../utils/apiClient';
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
import { LEGACY_STORAGE_KEYS, STORAGE_KEY, type PersistedState } from './appDataPersistence';
import { buildUrlForRoute } from '../navigation/appDataNavigation';

interface UseAppDataLifecycleInput {
  isAuthenticated: boolean;
  role: RoleType;
  loggedInUsername: string;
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
  currentUser: SystemUser | undefined;
  setOrgUnits: Dispatch<SetStateAction<string[]>>;
  setIsAuthenticated: Dispatch<SetStateAction<boolean>>;
  setIsAppBooting: Dispatch<SetStateAction<boolean>>;
  backendHydratedRef: MutableRefObject<boolean>;
  applyBackendState: (data: BackendStatePayload) => void;
  routerNavigate: NavigateFunction;
}

/** Owns startup hydration and persistence for the provider's shared application state. */
export function useAppDataLifecycle({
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
  currentUser,
  setOrgUnits,
  setIsAuthenticated,
  setIsAppBooting,
  backendHydratedRef,
  applyBackendState,
  routerNavigate,
}: UseAppDataLifecycleInput) {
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
      } else if (IS_TAURI) {
        // A workstation must never continue with cached business data when its LAN server is unavailable.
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
}
