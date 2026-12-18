/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { lazy, Suspense, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { Outlet } from 'react-router-dom';
import { AppDataProvider, useAppData } from './context/AppDataContext';
import { IS_TAURI } from './utils/apiClient';
import { PageSkeleton } from './components/Skeleton';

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

  return (
    <Suspense fallback={isAuthenticated && currentRoute !== 'login' ? <PageSkeleton route={currentRoute} /> : null}>
      {!isAuthenticated || currentRoute === 'login' ? (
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
