/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { lazy, Suspense, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { Outlet } from 'react-router-dom';
import { AppDataProvider, useAppData } from './context/AppDataContext';
import { IS_TAURI } from './utils/apiClient';

const LoginPage = lazy(() => import('./pages/LoginPage').then((m) => ({ default: m.LoginPage })));

function AppLoadingScreen() {
  return (
    <div
      className="fixed inset-0 z-[9999] flex h-dvh w-screen flex-col items-center justify-center gap-3 overflow-hidden bg-surface text-on-surface"
      role="status"
      aria-live="polite"
    >
      <img
        src="/assets/aistudio/a_clean_vector_style_emblem_logo_on_a_transparent_19fb10b1.png"
        alt="Biểu trưng Quyết thắng"
        className="h-32 w-32 object-contain"
      />
      <div className="flex items-center gap-2.5">
        <span className="startup-spinner h-8 w-8 shrink-0" aria-hidden="true" />
        <span className="font-label text-base font-semibold">Đang tải...</span>
      </div>
      <p className="absolute bottom-5 px-4 text-center text-[11px] font-medium tracking-wide text-on-surface-variant/65">
        © 2026 · Hệ thống Thi đua Tháng
      </p>
    </div>
  );
}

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

  return (
    <Suspense fallback={<AppLoadingScreen />}>
      {isAppBooting ? (
        <AppLoadingScreen />
      ) : !isAuthenticated || currentRoute === 'login' ? (
        <LoginPage />
      ) : (
        <Outlet />
      )}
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
