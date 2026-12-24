import type { RouteId } from '../types/emulation';

// Chỉ tải mã trang khi người dùng thể hiện ý định mở trang (hover/focus).
// Không truy vấn dữ liệu ở đây; dữ liệu chỉ được tải theo vòng đời của trang.
const preloaders: Partial<Record<RouteId | 'settings', () => Promise<unknown>>> = {
  dashboard: () => import('../pages/DashboardPage'),
  personnel: () => import('../pages/PersonnelPage'),
  scoring: () => import('../pages/ScoringPage'),
  classification: () => import('../pages/ClassificationPage'),
  criteria: () => import('../pages/CriteriaPage'),
  users: () => import('../pages/UsersPage'),
  'system-log': () => import('../pages/SystemLogPage'),
  settings: () => import('../pages/SettingsPage'),
};

const started = new Set<RouteId | 'settings'>();

export function preloadRouteModule(routeId: RouteId | 'settings'): void {
  const preload = preloaders[routeId];
  if (!preload || started.has(routeId)) return;
  started.add(routeId);
  void preload().catch(() => {
    // Nếu preload lỗi, lần điều hướng thực tế vẫn có thể thử tải lại module.
    started.delete(routeId);
  });
}
