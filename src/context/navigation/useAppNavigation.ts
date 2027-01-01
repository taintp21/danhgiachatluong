import { useCallback, useEffect, useRef } from 'react';
import type { Dispatch, MutableRefObject, SetStateAction } from 'react';
import type { NavigateFunction } from 'react-router-dom';
import type { NavigationEntry, NavigateOptions } from './appDataNavigation';
import { buildUrlForRoute, parseLocationToRoute } from './appDataNavigation';
import type { RouteId, RoleType } from '../../types/emulation';

interface UseAppNavigationInput {
  role: RoleType;
  isAuthenticated: boolean;
  isAppBooting: boolean;
  initialLocation: ReturnType<typeof parseLocationToRoute>;
  locationPathname: string;
  locationHash: string;
  canManageCriteria: boolean;
  currentRoute: RouteId;
  selectedSubjectId: string;
  activeNavSection: 'default' | 'settings' | 'thresholds';
  historyStack: NavigationEntry[];
  setHistoryStack: Dispatch<SetStateAction<NavigationEntry[]>>;
  setSelectedSubjectId: Dispatch<SetStateAction<string>>;
  setActiveNavSection: Dispatch<SetStateAction<'default' | 'settings' | 'thresholds'>>;
  pendingScrollRestoreRef: MutableRefObject<number | null>;
  routerNavigate: NavigateFunction;
  showToast: (message: string, tone?: 'info' | 'success' | 'error') => void;
}

/** Owns route transitions and in-app back-stack behavior. */
export function useAppNavigation({
  role,
  isAuthenticated,
  isAppBooting,
  initialLocation,
  locationPathname,
  locationHash,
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
}: UseAppNavigationInput) {
  const initialRouteSyncedRef = useRef(false);

  useEffect(() => {
    if (isAppBooting || initialRouteSyncedRef.current) return;
    initialRouteSyncedRef.current = true;
    const initialUrl = buildUrlForRoute(initialLocation.route, {
      subjectId: initialLocation.subjectId || undefined,
      scrollToId: initialLocation.scrollToId,
    });
    if (`${locationPathname}${locationHash}` !== initialUrl) {
      routerNavigate(initialUrl, { replace: true });
    }
  }, [isAppBooting, initialLocation, locationPathname, locationHash, routerNavigate]);

  useEffect(() => {
    if (isAppBooting) return;
    if (!isAuthenticated) {
      if (locationPathname !== '/dang-nhap') {
        routerNavigate(buildUrlForRoute('login'), { replace: true });
      }
      return;
    }

    const parsed = parseLocationToRoute(locationPathname, locationHash);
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
        document
          .getElementById(parsed.scrollToId!)
          ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
    }
  }, [
    isAppBooting,
    isAuthenticated,
    role,
    locationPathname,
    locationHash,
    routerNavigate,
    setActiveNavSection,
    setSelectedSubjectId,
  ]);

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
        showToast('Chỉ Quản lý hệ thống mới có quyền truy cập Nhật ký hệ thống.', 'error');
        return;
      }
      if ((route === 'settings' || route === 'thresholds') && role !== 'reviewer') {
        showToast('Chỉ Quản lý hệ thống mới có quyền truy cập Cài đặt.', 'error');
        return;
      }
      if (route === 'criteria' && !canManageCriteria) {
        showToast(
          'Chỉ tài khoản có phạm vi Toàn hệ thống hoặc Chỉ huy Trung đoàn mới được xem Quản lý tiêu chí.',
          'error'
        );
        return;
      }
      if (route === 'criterion-form' && !canManageCriteria) {
        showToast(
          'Chỉ tài khoản có phạm vi Toàn hệ thống hoặc Chỉ huy Trung đoàn mới được thêm hoặc chỉnh sửa tiêu chí.',
          'error'
        );
        return;
      }
      if (route === 'user-form' && role !== 'reviewer') {
        showToast('Chỉ Quản lý hệ thống mới có quyền thêm hoặc chỉnh sửa tài khoản.', 'error');
        return;
      }
      const nextNavSection = options?.navSection ?? 'default';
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
        (route !== currentRoute || (options?.subjectId && options.subjectId !== selectedSubjectId))
      ) {
        setHistoryStack((prev) => {
          const last = prev[prev.length - 1];
          if (last && last.route === currentRoute && (last.subjectId ?? '') === selectedSubjectId)
            return prev;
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
        options?.reportMode
          ? {
              state: {
                reportMode: options.reportMode,
                reportMonth: options.reportMonth,
                reportQuarter: options.reportQuarter,
                reportAnnual: options.reportAnnual,
              },
            }
          : undefined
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
    [
      role,
      canManageCriteria,
      showToast,
      currentRoute,
      selectedSubjectId,
      activeNavSection,
      routerNavigate,
      setHistoryStack,
      setSelectedSubjectId,
      setActiveNavSection,
      pendingScrollRestoreRef,
    ]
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
          })
        );
        return;
      }
      setHistoryStack([]);
      setActiveNavSection('default');
      if (fallbackRoute === 'scoring') setSelectedSubjectId('');
      const currentScrollY = window.scrollY || document.documentElement.scrollTop || 0;
      pendingScrollRestoreRef.current = currentScrollY;
      routerNavigate(buildUrlForRoute(fallbackRoute));
    },
    [
      historyStack,
      role,
      canManageCriteria,
      routerNavigate,
      setHistoryStack,
      setSelectedSubjectId,
      setActiveNavSection,
      pendingScrollRestoreRef,
    ]
  );

  return { navigate, goBack };
}
