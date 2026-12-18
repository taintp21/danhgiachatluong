/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { lazy, Suspense, useEffect, useState, type CSSProperties } from 'react';
import { Copyright } from 'lucide-react';
import { invoke } from '@tauri-apps/api/core';
import { Outlet } from 'react-router-dom';
import { AppDataProvider, useAppData } from './context/AppDataContext';
import { IS_TAURI } from './utils/apiClient';

const LoginPage = lazy(() => import('./pages/LoginPage').then((m) => ({ default: m.LoginPage })));

function AppLoadingScreen() {
  // Synchronize both rings to wall-clock time so remounts and F5 do not
  // visibly restart the animation from the same starting angle.
  const [spinnerPhase] = useState(() => {
    const now = Date.now() / 1000;
    return {
      outer: `${-(now % 0.9)}s`,
      inner: `${-(now % 1.25)}s`,
    };
  });

  const spinnerStyle = {
    '--startup-outer-delay': spinnerPhase.outer,
    '--startup-inner-delay': spinnerPhase.inner,
  } as CSSProperties;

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
        <span className="startup-spinner h-8 w-8 shrink-0" style={spinnerStyle} aria-hidden="true" />
        <span className="font-label text-base font-semibold">Đang tải...</span>
      </div>
      <footer className="absolute bottom-5 px-6 text-center">
        <p className="inline-flex items-center justify-center gap-1.5 font-body text-[12.5px] font-medium text-on-surface/90 drop-shadow-[0_1px_1px_rgba(255,255,255,0.7)] dark:text-white/90 dark:drop-shadow-sm">
          <Copyright className="h-3.5 w-3.5 shrink-0" />
          <span>Bản quyền thuộc về Trung đoàn 278, Sư đoàn 367</span>
        </p>
      </footer>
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
