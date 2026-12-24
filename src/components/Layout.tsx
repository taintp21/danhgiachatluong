import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useNavigation } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUp,
  Award,
  Bell,
  CheckCircle2,
  ChevronRight,
  FileEdit,
  IdCard,
  LayoutDashboard,
  House,
  ListChecks,
  Loader2,
  LogOut,
  PanelLeftOpen,
  Moon,
  ScrollText,
  Settings,
  Sun,
  UserCog,
  X,
} from 'lucide-react';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import { AVAILABLE_MONTHS } from '../data/initialData';
import { useAppData } from '../context/AppDataContext';
import { Modal } from './Modal';
import { PageSkeleton } from './Skeleton';
import { SubjectSearchBox } from './SubjectSearchBox';
import { hasSystemWideScope } from '../utils/scopeUtils';
import { preloadRouteModule } from '../utils/routePreload';
import type { RoleType, RouteId } from '../types/emulation';

interface LayoutProps {
  title: string;
  subtitle?: string;
  showMonthSelector?: boolean;
  showSearch?: boolean;
  searchPlaceholder?: string;
  backAction?: {
    label: string;
    onClick: () => void;
  };
  headerActions?: React.ReactNode;
  maxWidthClass?: string;
  children: React.ReactNode;
}

interface NavItem {
  id: RouteId | 'settings';
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  matchRoutes: RouteId[];
  adminOnly?: boolean;
  criteriaScopeOnly?: boolean;
}

const PRIMARY_NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Tổng quan', icon: LayoutDashboard, matchRoutes: ['dashboard'] },
  {
    id: 'personnel',
    label: 'Danh sách quân nhân',
    icon: IdCard,
    matchRoutes: ['personnel', 'personnel-detail', 'personnel-form', 'subject-detail', 'subjects'],
  },
  { id: 'scoring', label: 'Chấm điểm thi đua', icon: FileEdit, matchRoutes: ['scoring', 'history'] },
  {
    id: 'classification',
    label: 'Xếp loại hoàn thành nhiệm vụ',
    icon: Award,
    matchRoutes: ['classification', 'report'],
  },
  { id: 'criteria', label: 'Quản lý tiêu chí', icon: ListChecks, matchRoutes: ['criteria', 'criterion-form'], criteriaScopeOnly: true },
  { id: 'users', label: 'Quản lý tài khoản', icon: UserCog, matchRoutes: ['users', 'user-form'], adminOnly: true },
];

const SYSTEM_NAV_ITEMS: NavItem[] = [
  {
    id: 'system-log',
    label: 'Nhật ký hệ thống',
    icon: ScrollText,
    matchRoutes: ['system-log'],
    adminOnly: true,
  },
  { id: 'settings', label: 'Cài đặt', icon: Settings, matchRoutes: ['settings'], adminOnly: true },
];

let savedSidebarScrollTop = 0;

export function Layout({
  title,
  subtitle,
  showMonthSelector = false,
  showSearch = false,
  searchPlaceholder = 'Tìm quân nhân, đơn vị...',
  backAction,
  headerActions,
  maxWidthClass = 'max-w-[1360px]',
  children,
}: LayoutProps) {
  const {
    isAdmin,
    currentUser,
    currentUserName,
    currentUserRoleLabel,
    currentUserInitials,
    currentRoute,
    previousRoute,
    selectedSubjectId,
    activeNavSection,
    navigate,
    goBack,
    logout,
    selectedMonth,
    setSelectedMonth,
    notifications,
    systemLogs,
    markAllNotificationsRead,
    toast,
    pauseToast,
    resumeToast,
    dismissToast,
    isAppBooting,
    isCrudLoading,
    crudLoadingLabel,
    theme,
    toggleTheme,
  } = useAppData();

  const navigation = useNavigation();
  const isNavigating = navigation.state !== 'idle';

  const canManageCriteria = hasSystemWideScope(currentUser?.scope);

  useEffect(() => {
    document.title = `${title} | Phần mềm đánh giá chất lượng cán bộ, đảng viên`;
  }, [title, currentRoute, selectedSubjectId]);

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [showNavigationSkeleton, setShowNavigationSkeleton] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [systemLogOpen, setSystemLogOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [seenSystemLogIds, setSeenSystemLogIds] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem('td_seen_system_log_ids') || '[]'); } catch { return []; }
  });
  const notifRef = useRef<HTMLDivElement>(null);
  const systemLogRef = useRef<HTMLDivElement>(null);
  const desktopNavRef = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    if (desktopNavRef.current) {
      desktopNavRef.current.scrollTop = savedSidebarScrollTop;
    }
  }, []);

  useEffect(() => {
    if (navigation.state === 'idle') {
      setShowNavigationSkeleton(false);
      return;
    }
    const timeoutId = window.setTimeout(() => setShowNavigationSkeleton(true), 120);
    return () => window.clearTimeout(timeoutId);
  }, [navigation.state]);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const unreadSystemLogCount = systemLogs.filter((log) => !seenSystemLogIds.includes(log.id)).length;

  useEffect(() => {
    if (currentRoute !== 'system-log') return;
    const ids = systemLogs.map((log) => log.id);
    setSeenSystemLogIds(ids);
    try { localStorage.setItem('td_seen_system_log_ids', JSON.stringify(ids)); } catch { /* ignore */ }
  }, [currentRoute, systemLogs]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (systemLogRef.current && !systemLogRef.current.contains(e.target as Node)) {
        setSystemLogOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    const updateScrollTopVisibility = () => {
      const docHeight = document.documentElement.scrollHeight;
      const viewHeight = window.innerHeight;
      const isLongPage = docHeight > viewHeight + 360;
      setShowScrollTop(isLongPage && window.scrollY > 280);
    };

    updateScrollTopVisibility();
    window.addEventListener('scroll', updateScrollTopVisibility, { passive: true });
    window.addEventListener('resize', updateScrollTopVisibility, { passive: true });

    const observer = new ResizeObserver(updateScrollTopVisibility);
    observer.observe(document.documentElement);

    return () => {
      window.removeEventListener('scroll', updateScrollTopVisibility);
      window.removeEventListener('resize', updateScrollTopVisibility);
      observer.disconnect();
    };
  }, [currentRoute]);

  const scrollToTopAnimated = () => {
    const startY = window.scrollY || document.documentElement.scrollTop || 0;
    if (startY <= 0) return;
    const duration = Math.min(480, Math.max(240, startY * 0.3));
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      window.scrollTo(0, Math.round(startY * (1 - eased)));
      if (progress < 1) {
        window.requestAnimationFrame(step);
      }
    };

    window.requestAnimationFrame(step);
  };

  const handleNavClick = (id: RouteId | 'settings') => {
    setMobileNavOpen(false);
    navigate(id, { clearHistory: true });
  };

  const renderNavButton = (
    item: NavItem,
    isCollapsed: boolean,
    instanceId: 'desktop' | 'mobile',
    isSubItem = false,
  ) => {
    const Icon = item.icon;
    const isActive = item.matchRoutes.includes(currentRoute);

    return (
      <button
        key={item.id}
        type="button"
        onMouseEnter={() => preloadRouteModule(item.id)}
        onFocus={() => preloadRouteModule(item.id)}
        onClick={() => handleNavClick(item.id)}
        title={isCollapsed ? item.label : undefined}
        aria-label={isCollapsed ? item.label : undefined}
        aria-current={isActive ? 'page' : undefined}
        className={`relative overflow-hidden flex items-center rounded-lg font-label leading-5 transition-colors duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
          isCollapsed
            ? isSubItem
              ? 'w-10 h-10 justify-center px-0'
              : 'w-11 h-10 justify-center px-0'
            : isSubItem
              ? 'w-full gap-2.5 px-3 py-2 text-[13px]'
              : 'w-full gap-3 px-3 py-2 text-[13.5px]'
        } ${
          isActive
            ? 'text-primary font-semibold'
            : 'text-on-surface-variant font-medium hover:bg-surface-container-low hover:text-on-surface'
        }`}
      >
        {isActive && (
          <motion.span
            layoutId={`sidebar-active-indicator-${instanceId}`}
            transition={{ type: 'spring', stiffness: 420, damping: 36 }}
            className="absolute inset-0 rounded-lg bg-primary/10"
          />
        )}
        <Icon
          className={`relative z-10 ${isSubItem ? 'w-4 h-4' : 'w-[18px] h-[18px]'} shrink-0 ${
            isActive ? 'text-primary' : 'text-on-surface-variant'
          }`}
        />
        <AnimatePresence initial={false}>
          {!isCollapsed && (
            <motion.span
              key="label"
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -6 }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
              className="relative z-10 truncate"
            >
              {item.label}
            </motion.span>
          )}
        </AnimatePresence>
      </button>
    );
  };

  const renderSidebarContent = (isCollapsed: boolean, instanceId: 'desktop' | 'mobile') => {
    const visibleSystemItems = SYSTEM_NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin);
    return (
      <div className="h-full flex flex-col bg-surface-container-lowest overflow-x-hidden">
        <div
          className={`h-16 shrink-0 flex items-center border-b border-outline-variant ${
            isCollapsed ? 'justify-center px-2' : 'justify-between px-4'
          }`}
        >
          <AnimatePresence initial={false}>
            {!isCollapsed && (
              <motion.button
                key="brand-logo"
                type="button"
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -8 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
                onClick={() => handleNavClick('dashboard')}
                className="flex items-center gap-2.5 text-left min-w-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary rounded-lg"
              >
                <div className="w-11 h-8 flex items-center justify-center shrink-0">
                  <img
                    src="/images/a_clean_vector_style_emblem_logo_on_a_transparent_19fb10b1.png"
                    alt="Biểu trưng Quyết thắng"
                    className="w-full h-full object-contain"
                  />
                </div>
                <span className="font-title text-[15px] leading-5 font-bold tracking-tight text-on-surface truncate whitespace-nowrap">
                  Phần mềm đánh giá chất lượng cán bộ, đảng viên
                </span>
              </motion.button>
            )}
          </AnimatePresence>

          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-low"
            aria-label="Đóng menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <LayoutGroup id={`sidebar-nav-${instanceId}`}>
          <nav
            ref={instanceId === 'desktop' ? desktopNavRef : undefined}
            onScroll={(e) => {
              if (instanceId === 'desktop') {
                savedSidebarScrollTop = e.currentTarget.scrollTop;
              }
            }}
            aria-label="Điều hướng chính"
            className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-3 py-4 flex flex-col justify-between gap-6"
          >
            <div className={`flex flex-col gap-1 ${isCollapsed ? 'items-center' : ''}`}>
              {!isCollapsed && (
                <p className="px-3 pb-1.5 font-label text-[11px] font-semibold text-on-surface-variant/70 whitespace-nowrap">
                  Nghiệp vụ chính
                </p>
              )}
              {PRIMARY_NAV_ITEMS.filter((item) =>
                item.criteriaScopeOnly ? canManageCriteria : !item.adminOnly || isAdmin,
              ).map((item) => renderNavButton(item, isCollapsed, instanceId))}
            </div>

            {visibleSystemItems.length > 0 && (
              <div
                className={`pt-4 border-t border-outline-variant flex flex-col gap-1 ${
                  isCollapsed ? 'items-center' : ''
                }`}
              >
                {!isCollapsed && (
                  <p className="px-3 pb-1.5 font-label text-[11px] font-semibold text-on-surface-variant/70 whitespace-nowrap">
                    Hệ thống
                  </p>
                )}
                {visibleSystemItems.map((item) => renderNavButton(item, isCollapsed, instanceId))}
              </div>
            )}
          </nav>
        </LayoutGroup>

      </div>
    );
  };

  return (
    <div className="app-workspace min-h-screen flex font-body antialiased" style={{ backgroundImage: "var(--td-app-background)", backgroundSize: "cover", backgroundPosition: "center", backgroundAttachment: "fixed" }}>
      {/* Global Top Loading Bar (Navigation & CRUD) */}
      {((showNavigationSkeleton && isNavigating) || isCrudLoading) && (
        <div
          aria-hidden="true"
          className="fixed top-0 left-0 right-0 z-[100] h-[3px] bg-primary/15 overflow-hidden pointer-events-none no-print"
        >
          <div className="h-full w-1/3 rounded-full bg-primary animate-loading-bar" />
        </div>
      )}
      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="h-16 sticky top-0 z-20 bg-surface-container-lowest/85 backdrop-blur-md border-b border-outline-variant px-4 sm:px-6 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            {currentRoute !== 'dashboard' && currentRoute !== 'login' && (
              <button
                type="button"
                onClick={() => navigate('dashboard', { clearHistory: true })}
                title="Về trang chủ"
                aria-label="Về trang chủ"
                className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-on-surface-variant hover:text-primary hover:bg-surface-container-low transition-colors shrink-0"
              >
                <House className="w-[18px] h-[18px]" />
              </button>
            )}

            <div className="min-w-0 flex items-baseline gap-2.5">
              <h1 className="font-headline text-[15px] sm:text-[17px] leading-6 tracking-tight flex items-center gap-1.5 min-w-0">
                {(() => {
                  return (
                    <>
                      {currentRoute !== 'dashboard' &&
                        currentRoute !== 'login' && (
                          <button
                            type="button"
                            onClick={() => goBack('dashboard')}
                            title="Quay lại trang trước"
                            aria-label="Quay lại trang trước"
                            className="inline-flex items-center justify-center w-7 h-7 rounded-md text-on-surface-variant hover:text-primary hover:bg-surface-container-low transition-colors shrink-0"
                          >
                            <ArrowLeft className="w-4 h-4" />
                          </button>
                        )}
                    </>
                  );
                })()}
                {currentRoute !== 'dashboard' &&
                  title.split(' / ').map((segment, idx, arr) => {
                  const isLast = idx === arr.length - 1;
                  const SEGMENT_ROUTES: Record<string, Parameters<typeof navigate>[0]> = {
                    'Tổng quan': 'dashboard',
                    'Danh sách quân nhân': 'personnel',
                    'Bảng tiêu chí': 'criteria',
                    'Tiêu chí thi đua': 'criteria',
                    'Chấm điểm thi đua': 'scoring',
                    'Xếp loại hoàn thành nhiệm vụ': 'classification',
                    'Báo cáo': 'report',
                    'Cài đặt': 'settings',
                  };
                  const targetRoute = SEGMENT_ROUTES[segment.trim()];
                  const canNavigate = !isLast && (Boolean(targetRoute) || (idx === arr.length - 2 && Boolean(backAction)));

                  return (
                    <React.Fragment key={`${segment}-${idx}`}>
                      {idx > 0 && <ChevronRight className="w-4 h-4 text-outline shrink-0" />}
                      {canNavigate ? (
                        <button
                          type="button"
                          onClick={() => {
                            if (targetRoute) navigate(targetRoute);
                            else backAction?.onClick();
                          }}
                          className="font-medium text-on-surface-variant hover:text-primary truncate transition-colors"
                        >
                          {segment}
                        </button>
                      ) : (
                        <span
                          className={
                            isLast
                              ? 'font-semibold text-on-surface truncate'
                              : 'font-medium text-on-surface-variant truncate'
                          }
                        >
                          {segment}
                        </span>
                      )}
                    </React.Fragment>
                  );
                })}
              </h1>
            </div>

            {showMonthSelector && (
              <>
                <span className="text-outline-variant hidden sm:inline">/</span>
                <select
                  aria-label="Chọn tháng thi đua"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="hidden sm:block rounded-lg border border-outline-variant bg-surface-container-low text-on-surface font-label text-[13px] font-medium py-1.5 px-3 focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                >
                  {AVAILABLE_MONTHS.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {headerActions}

            {showSearch && (
              <div className="w-56 xl:w-64 hidden md:block">
                <SubjectSearchBox placeholder={searchPlaceholder} dropdownAlign="right" />
              </div>
            )}

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Chuyển sang chế độ sáng' : 'Chuyển sang chế độ tối'}
              title={theme === 'dark' ? 'Chế độ sáng' : 'Chế độ tối'}
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}
            </button>

            {/* Notification Bell */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                aria-label="Thông báo"
                onClick={() => setNotifOpen((prev) => !prev)}
                className="relative inline-flex items-center justify-center gap-1 h-9 px-2 rounded-lg text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface transition-colors"
              >
                <Bell className="w-[18px] h-[18px]" />
                {unreadCount > 0 && (
                  <span className="font-mono text-[11px] font-semibold text-primary tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    key="notif-dropdown"
                    initial={{ opacity: 0, y: -8, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.98 }}
                    transition={{ duration: 0.16, ease: 'easeOut' }}
                    className="absolute -right-14 sm:right-0 mt-2 w-[min(22rem,calc(100vw-2rem))] bg-surface-container-lowest border border-outline-variant rounded-xl shadow-lg p-4 z-30"
                  >
                    <div className="flex items-center justify-between pb-3 border-b border-outline-variant">
                      <p className="font-title text-[14px] font-semibold text-on-surface">
                        Thông báo gần đây
                      </p>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllNotificationsRead}
                          className="font-label text-[12px] font-medium text-primary hover:underline"
                        >
                          Đánh dấu đã đọc
                        </button>
                      )}
                    </div>
                    <ul className="divide-y divide-outline-variant max-h-64 overflow-y-auto">
                      {notifications.map((n) => (
                        <li key={n.id} className="py-3">
                          <p
                            className={`font-body text-[13px] leading-snug ${
                              n.read ? 'text-on-surface-variant' : 'text-on-surface font-medium'
                            }`}
                          >
                            {n.message}
                          </p>
                          <p className="font-mono text-[11.5px] text-outline mt-1 tabular-nums">
                            {n.time}
                          </p>
                        </li>
                      ))}
                    </ul>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* User Profile + Logout */}
            <div className="flex items-center gap-1.5 sm:gap-2 pl-2 sm:pl-3 border-l border-outline-variant">
              <button
                type="button"
                onClick={() => navigate('profile')}
                title="Hồ sơ cá nhân"
                aria-label="Hồ sơ cá nhân"
                className={`flex items-center gap-2.5 px-2 py-1.5 rounded-lg transition-colors text-left ${
                  currentRoute === 'profile'
                    ? 'bg-primary/10 text-primary'
                    : 'hover:bg-surface-container-low'
                }`}
              >
                <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center font-title text-[12px] font-bold shrink-0 overflow-hidden">
                  {currentUser?.avatarUrl ? (
                    <img
                      src={currentUser.avatarUrl}
                      alt={currentUserName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    currentUserInitials
                  )}
                </div>
                <div className="hidden sm:block">
                  <p className="font-label text-[13px] font-semibold text-on-surface leading-tight whitespace-nowrap">
                    {currentUserName}
                  </p>
                  <p className="font-body text-[11.5px] text-on-surface-variant whitespace-nowrap">
                    {currentUserRoleLabel}
                  </p>
                </div>
              </button>
              <button
                type="button"
                onClick={() => setLogoutConfirmOpen(true)}
                title="Đăng xuất"
                aria-label="Đăng xuất"
                className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-on-surface-variant hover:bg-surface-container-low hover:text-error transition-colors"
              >
                <LogOut className="w-[18px] h-[18px]" />
              </button>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main
          className={`flex-1 px-4 sm:px-6 lg:px-8 py-6 flex flex-col gap-6 ${maxWidthClass} w-full mx-auto`}
        >
          {isAppBooting || showNavigationSkeleton ? <PageSkeleton route={currentRoute} /> : children}
        </main>
      </div>

      <AnimatePresence>
        {mobileNavOpen && (
          <>
            <motion.button
              type="button"
              aria-label="Đóng menu điều hướng"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.12 }}
              onClick={() => setMobileNavOpen(false)}
              className="fixed inset-0 z-[80] bg-black/40 backdrop-blur-[1px] no-print"
            />
            <motion.aside
              initial={{ x: -320 }}
              animate={{ x: 0 }}
              exit={{ x: -320 }}
              transition={{ type: 'tween', duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              role="dialog"
              aria-modal="true"
              aria-label="Menu điều hướng"
              className="fixed inset-y-0 left-0 z-[90] w-[min(20rem,calc(100vw-2.5rem))] border-r border-outline-variant bg-surface-container-lowest shadow-2xl no-print"
            >
              {renderSidebarContent(false, 'mobile')}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Menu shortcut */}
      {currentRoute !== 'dashboard' && currentRoute !== 'login' && (
        <button
          type="button"
          onClick={() => setMobileNavOpen(true)}
          title="Mở menu điều hướng"
          aria-label="Mở menu điều hướng"
          aria-expanded={mobileNavOpen}
          className="fixed bottom-4 left-4 z-40 inline-flex items-center justify-center w-11 h-11 rounded-xl border border-outline-variant bg-surface-container-lowest/95 backdrop-blur-md text-on-surface-variant hover:text-primary hover:border-primary/40 shadow-lg transition-colors no-print"
        >
          <PanelLeftOpen className="w-5 h-5" />
        </button>
      )}

      {/* Scroll to Top */}
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-30 no-print">
        <AnimatePresence>
          {showScrollTop && (
            <motion.button
              key="scroll-to-top"
              type="button"
              onClick={scrollToTopAnimated}
              aria-label="Cuộn lên đầu trang"
              title="Lên đầu trang"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              className="inline-flex items-center justify-center w-10 h-10 rounded-full border border-outline-variant bg-surface-container-lowest/95 backdrop-blur-md text-on-surface hover:text-primary hover:border-primary/40 shadow-md transition-colors"
            >
              <ArrowUp className="w-4 h-4 shrink-0 text-primary" />
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      {/* Global Loading Pill (Navigation & CRUD) */}
      {(isCrudLoading || (showNavigationSkeleton && isNavigating)) && (
        <div
          key="global-loading-pill"
          role="status"
          aria-live="polite"
          className="fixed top-20 left-1/2 -translate-x-1/2 z-50 pointer-events-none bg-surface-container-lowest/95 backdrop-blur-md text-on-surface border border-outline-variant px-4 py-2.5 rounded-xl shadow-lg font-label text-[13px] font-medium flex items-center gap-2 no-print"
        >
          <Loader2 className="w-4 h-4 text-primary animate-spin shrink-0" />
          <span>{isCrudLoading ? crudLoadingLabel : 'Đang chuyển trang...'}</span>
        </div>
      )}

      {/* Global Toast */}
      {toast && (
        <div
          role="status"
          onMouseEnter={pauseToast}
          onMouseLeave={resumeToast}
          className="fixed bottom-4 left-4 right-4 sm:left-auto sm:bottom-6 sm:right-6 z-[200] bg-inverse-surface text-inverse-on-surface px-4 py-3 rounded-xl shadow-lg font-body text-[13.5px] flex items-start gap-2.5 sm:max-w-md no-print border border-outline-variant/20"
        >
          <CheckCircle2
            className={`w-[18px] h-[18px] shrink-0 mt-0.5 ${
              toast.tone === 'error' ? 'text-error' : 'text-inverse-primary'
            }`}
          />
          <div className="min-w-0 flex-1">
            <p className="break-words">{toast.message}</p>
            {toast.action && (
              <button
                type="button"
                onClick={toast.action.onClick}
                className="mt-1 font-semibold text-inverse-primary underline underline-offset-2 hover:opacity-80"
              >
                {toast.action.label}
              </button>
            )}
          </div>
          <button type="button" onClick={dismissToast} aria-label="Đóng thông báo" title="Đóng thông báo" className="shrink-0 -mr-1 -mt-1 rounded-md p-1 text-inverse-on-surface/75 hover:bg-white/10 hover:text-white transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* System shortcuts are hidden on the dashboard because they have dedicated cards there. */}
      {currentRoute !== 'dashboard' && isAdmin && (
      <div className="fixed bottom-4 right-4 z-40 no-print flex flex-col items-center gap-2">
        {isAdmin && (
          <div ref={systemLogRef} className="relative">
            <button
              type="button"
              onClick={() => setSystemLogOpen((open) => !open)}
              title="Nhật ký hệ thống"
              aria-label={`Nhật ký hệ thống${unreadSystemLogCount ? `, ${unreadSystemLogCount} mục mới` : ''}`}
              aria-expanded={systemLogOpen}
              className="relative inline-flex items-center justify-center w-10 h-10 rounded-xl border border-outline-variant bg-surface-container-lowest/95 backdrop-blur-md text-on-surface hover:text-primary shadow-lg transition-colors"
            >
              <ScrollText className="w-5 h-5" />
              {unreadSystemLogCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-error text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadSystemLogCount > 99 ? '99+' : unreadSystemLogCount}
                </span>
              )}
            </button>
            <AnimatePresence>
              {systemLogOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.98 }}
                  transition={{ duration: 0.14, ease: 'easeOut' }}
                  className="absolute right-0 bottom-12 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest shadow-xl"
                >
                  <div className="flex items-center justify-between gap-3 border-b border-outline-variant px-4 py-3">
                    <span className="font-title text-[13px] font-semibold text-on-surface">Nhật ký hệ thống gần đây</span>
                    <span className="text-[11px] text-on-surface-variant">{Math.min(systemLogs.length, 3)} mục</span>
                  </div>
                  <div className="divide-y divide-outline-variant">
                    {systemLogs.slice(0, 3).map((log) => (
                      <div key={log.id} className="px-4 py-3">
                        <p className="text-[12.5px] font-semibold text-on-surface">{log.action}</p>
                        <p className="mt-0.5 line-clamp-2 text-[12px] text-on-surface-variant">{log.detail || log.target}</p>
                        <p className="mt-1 text-[10.5px] text-outline">{log.time} · {log.actor}</p>
                      </div>
                    ))}
                    {systemLogs.length === 0 && (
                      <p className="px-4 py-5 text-center text-[12px] text-on-surface-variant">Chưa có nội dung nhật ký.</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => { setSystemLogOpen(false); navigate('system-log', { clearHistory: true }); }}
                    className="flex w-full items-center justify-center gap-2 border-t border-outline-variant bg-surface-container-low/70 px-4 py-3 text-[12.5px] font-semibold text-primary hover:bg-surface-container-low transition-colors"
                  >
                    Mở trang Nhật ký hệ thống <ChevronRight className="h-4 w-4" />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
        {isAdmin && (
          <button
            type="button"
            onClick={() => navigate('settings', { clearHistory: true })}
            title="Cài đặt"
            aria-label="Cài đặt"
            className="inline-flex items-center justify-center w-10 h-10 rounded-xl border border-outline-variant bg-surface-container-lowest/95 backdrop-blur-md text-on-surface hover:text-primary shadow-lg transition-colors"
          >
            <Settings className="w-5 h-5" />
          </button>
        )}
      </div>
      )}

      {/* Logout / Exit Confirmation Modal */}
      <Modal
        open={logoutConfirmOpen}
        onClose={() => setLogoutConfirmOpen(false)}
        title="Xác nhận thoát ứng dụng"
        subtitle="Phiên làm việc hiện tại sẽ kết thúc"
        maxWidthClass="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setLogoutConfirmOpen(false)}
              className="px-4 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface font-label text-[13.5px] font-medium hover:bg-surface-container-low transition-colors"
            >
              Ở lại
            </button>
            <button
              type="button"
              onClick={() => {
                setLogoutConfirmOpen(false);
                logout();
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-error text-on-error font-label text-[13.5px] font-semibold hover:opacity-90 transition-opacity"
            >
              <LogOut className="w-4 h-4" />
              <span>Xác nhận thoát</span>
            </button>
          </>
        }
      >
        <p className="font-body text-[14px] leading-relaxed text-on-surface-variant">
          Bạn có chắc chắn muốn đăng xuất khỏi tài khoản{' '}
          <span className="font-semibold text-on-surface">{currentUserName}</span> và thoát khỏi ứng dụng không?
        </p>
      </Modal>
    </div>
  );
}
