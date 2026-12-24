import { useCallback } from 'react';
import type { MutableRefObject } from 'react';
import type { NavigateFunction } from 'react-router-dom';
import type { NavigationEntry, NavigateOptions } from './appDataNavigation';
import { buildUrlForRoute } from './appDataNavigation';
import type { RouteId, RoleType } from '../types/emulation';

interface UseAppNavigationInput {
  role: RoleType;
  canManageCriteria: boolean;
  currentRoute: RouteId;
  selectedSubjectId: string;
  activeNavSection: 'default' | 'settings' | 'thresholds';
  historyStack: NavigationEntry[];
  setHistoryStack: React.Dispatch<React.SetStateAction<NavigationEntry[]>>;
  setSelectedSubjectId: React.Dispatch<React.SetStateAction<string>>;
  setActiveNavSection: React.Dispatch<React.SetStateAction<'default' | 'settings' | 'thresholds'>>;
  pendingScrollRestoreRef: MutableRefObject<number | null>;
  routerNavigate: NavigateFunction;
  showToast: (message: string, tone?: 'info' | 'success' | 'error') => void;
}

/** Owns route transitions and in-app back-stack behavior. */
export function useAppNavigation({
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
}: UseAppNavigationInput) {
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
        showToast('Chỉ tài khoản có phạm vi Toàn hệ thống hoặc Toàn đơn vị mới được xem Quản lý tiêu chí.', 'error');
        return;
      }
      if (route === 'criterion-form' && !canManageCriteria) {
        showToast('Chỉ tài khoản có phạm vi Toàn hệ thống hoặc Toàn đơn vị mới được thêm hoặc chỉnh sửa tiêu chí.', 'error');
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
        (route !== currentRoute ||
          (options?.subjectId && options.subjectId !== selectedSubjectId))
      ) {
        setHistoryStack((prev) => {
          const last = prev[prev.length - 1];
          if (
            last &&
            last.route === currentRoute &&
            (last.subjectId ?? '') === selectedSubjectId
          ) return prev;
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
      role, canManageCriteria, showToast, currentRoute, selectedSubjectId,
      activeNavSection, routerNavigate, setHistoryStack, setSelectedSubjectId,
      setActiveNavSection, pendingScrollRestoreRef,
    ],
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
      if (fallbackRoute === 'scoring') setSelectedSubjectId('');
      const currentScrollY = window.scrollY || document.documentElement.scrollTop || 0;
      pendingScrollRestoreRef.current = currentScrollY;
      routerNavigate(buildUrlForRoute(fallbackRoute));
    },
    [
      historyStack, role, canManageCriteria, routerNavigate, setHistoryStack,
      setSelectedSubjectId, setActiveNavSection, pendingScrollRestoreRef,
    ],
  );

  return { navigate, goBack };
}
