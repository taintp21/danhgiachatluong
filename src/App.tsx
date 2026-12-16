/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { lazy, Suspense, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { LoaderCircle } from 'lucide-react';
import { Outlet } from 'react-router-dom';
import { AppDataProvider, useAppData } from './context/AppDataContext';
import { IS_TAURI } from './utils/apiClient';

const LoginPage = lazy(() => import('./pages/LoginPage').then((m) => ({ default: m.LoginPage })));

function AppRouterView() {
  const { isAuthenticated, currentRoute, isAppBooting } = useAppData();

  // The native Tauri splashscreen remains visible while React and the initial
  // local API/database bootstrap are loading. It closes itself after 100%.
  useEffect(() => {
    if (!IS_TAURI || isAppBooting) return;

    invoke<boolean>('complete_startup').catch((error) => {
      console.error('Không thể hoàn tất trạng thái khởi động:', error);
    });
  }, [isAppBooting]);

  if (isAppBooting) {
    return (
      <div
        className="fixed inset-0 z-[9999] flex min-h-screen items-center justify-center bg-surface text-on-surface"
        role="status"
        aria-live="polite"
      >
        <div className="flex items-center gap-3 rounded-xl border border-outline-variant bg-surface-container-lowest px-5 py-4 shadow-lg">
          <LoaderCircle className="h-5 w-5 animate-spin text-primary" aria-hidden="true" />
          <span className="font-label text-sm font-medium">Đang tải...</span>
        </div>
      </div>
    );
  }

  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-surface text-on-surface" role="status" aria-live="polite">
          <span className="font-label text-sm font-medium">Đang tải trang...</span>
        </div>
      }
    >
      {!isAuthenticated || currentRoute === 'login' ? <LoginPage /> : <Outlet />}
    </Suspense>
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
