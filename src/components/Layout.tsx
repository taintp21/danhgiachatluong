import React, { useEffect, useState } from 'react';
import { useNavigation } from 'react-router-dom';
import {
  ArrowUp,
  CheckCircle2,
  Loader2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useAppData } from '../context/AppDataContext';
import { PageSkeleton } from './Skeleton';
import { hasSystemWideScope } from '../utils/scopeUtils';
import { AppNavigation } from './AppNavigation';
import { LayoutChrome } from './LayoutChrome';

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

  const [showNavigationSkeleton, setShowNavigationSkeleton] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    if (navigation.state === 'idle') {
      setShowNavigationSkeleton(false);
      return;
    }
    const timeoutId = window.setTimeout(() => setShowNavigationSkeleton(true), 120);
    return () => window.clearTimeout(timeoutId);
  }, [navigation.state]);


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
        <LayoutChrome
          title={title}
          showMonthSelector={showMonthSelector}
          showSearch={showSearch}
          searchPlaceholder={searchPlaceholder}
          backAction={backAction}
          headerActions={headerActions}
        />

        {/* Main Content */}
        <main
          className={`flex-1 px-4 sm:px-6 lg:px-8 py-6 flex flex-col gap-6 ${maxWidthClass} w-full mx-auto`}
        >
          {isAppBooting || showNavigationSkeleton ? <PageSkeleton route={currentRoute} /> : children}
        </main>
      </div>

      <AppNavigation
        currentRoute={currentRoute}
        isAdmin={isAdmin}
        canManageCriteria={canManageCriteria}
        onNavigate={(route) => navigate(route, { clearHistory: true })}
      />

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


    </div>
  );
}
