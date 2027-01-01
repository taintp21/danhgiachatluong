/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { lazy, Suspense, useEffect } from 'react';
import { Copyright } from 'lucide-react';
import { invoke } from '@tauri-apps/api/core';
import { Outlet, useLocation } from 'react-router-dom';
import { AppDataProvider, useAppData } from './context/AppDataContext';
import { IS_TAURI } from './utils/apiClient';
import { PageLoadingFallback } from './components/Skeleton';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AppNavigation } from './components/AppNavigation';
import { hasSystemWideScope } from './utils/scopeUtils';

const LoginPage = lazy(() => import('./pages/LoginPage').then((m) => ({ default: m.LoginPage })));

function AppLoadingScreen() {
  return (
    <div
      className="fixed inset-0 z-[9999] flex h-dvh w-screen flex-col items-center justify-center gap-3 overflow-hidden bg-surface text-on-surface"
      role="status"
      aria-live="polite"
    >
      <img
        src="/images/a_clean_vector_style_emblem_logo_on_a_transparent_19fb10b1.png"
        alt="Biểu trưng Quyết thắng"
        className="h-32 w-32 object-contain"
      />
      <div className="flex items-center gap-2.5">
        <span className="startup-bouncing-dots shrink-0" aria-hidden="true">
          <span />
          <span />
          <span />
        </span>
        <span className="font-label text-base font-semibold">Đang tải...</span>
      </div>
      <footer className="absolute bottom-5 px-6 text-center">
        <p className="inline-flex items-center justify-center gap-1.5 font-body text-[12.5px] font-medium text-on-surface/90 dark:text-white/90">
          <Copyright className="h-3.5 w-3.5 shrink-0" />
          <span>Bản quyền thuộc về Trung đoàn 278, Sư đoàn 367</span>
        </p>
      </footer>
    </div>
  );
}

function AppRouterView() {
  const { isAuthenticated, currentRoute, isAppBooting, isAdmin, currentUser, navigate } =
    useAppData();
  const canManageCriteria = hasSystemWideScope(currentUser?.scope);
  const location = useLocation();

  useEffect(() => {
    try {
      sessionStorage.removeItem('td-vite-preload-reload-at');
    } catch {
      /* Ignore unavailable session storage. */
    }
    try {
      const login = localStorage.getItem('td_login_background');
      document.documentElement.style.setProperty(
        '--td-login-background',
        login ? 'url("' + login + '")' : 'url("/assets/login-background-single.png")'
      );
      document.documentElement.style.setProperty('--td-app-background', 'none');
    } catch {
      /* Background customization is optional when storage is unavailable. */
    }
  }, []);

  // The native Tauri splashscreen remains visible while React and the initial
  // local API/database bootstrap are loading. It closes itself after 100%.
  useEffect(() => {
    if (!IS_TAURI || isAppBooting) return;

    invoke<boolean>('complete_startup').catch((error) => {
      console.error('Không thể hoàn tất trạng thái khởi động:', error);
    });
  }, [isAppBooting]);

  return (
    <>
      <Suspense
        fallback={
          isAuthenticated && currentRoute !== 'login' ? (
            <PageLoadingFallback route={currentRoute} />
          ) : (
            <AppLoadingScreen />
          )
        }
      >
        <ErrorBoundary key={location.pathname} context={`Trang: ${location.pathname}`}>
          {isAppBooting ? (
            isAuthenticated ? (
              <PageLoadingFallback route={currentRoute} />
            ) : (
              <AppLoadingScreen />
            )
          ) : !isAuthenticated || currentRoute === 'login' ? (
            <LoginPage />
          ) : (
            <Outlet />
          )}
        </ErrorBoundary>
      </Suspense>
      {isAuthenticated && !isAppBooting && currentRoute !== 'login' && (
        <AppNavigation
          currentRoute={currentRoute}
          isAdmin={isAdmin}
          canManageCriteria={canManageCriteria}
          onNavigate={(route) => navigate(route, { clearHistory: true })}
        />
      )}
    </>
  );
}

/** Root route element. The route tree is declared once in main.tsx. */
export default function App() {
  return (
    <AppDataProvider>
      <AppRouterView />
    </AppDataProvider>
  );
}
