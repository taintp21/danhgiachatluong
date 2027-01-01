import { useState } from 'react';
import { PanelLeftOpen, X } from 'lucide-react';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import { PRIMARY_NAV_ITEMS, SYSTEM_NAV_ITEMS, type NavItem } from '../config/navigation';
import { preloadRouteModule } from '../utils/routePreload';
import type { RouteId } from '../types/emulation';

interface AppNavigationProps {
  currentRoute: RouteId;
  isAdmin: boolean;
  canManageCriteria: boolean;
  onNavigate: (route: RouteId | 'settings') => void;
}

export function AppNavigation({
  currentRoute,
  isAdmin,
  canManageCriteria,
  onNavigate,
}: AppNavigationProps) {
  const [isOpen, setIsOpen] = useState(() => {
    try {
      return sessionStorage.getItem('td-navigation-open') === '1';
    } catch {
      return false;
    }
  });
  const updateMenuOpen = (open: boolean) => {
    setIsOpen(open);
    try {
      sessionStorage.setItem('td-navigation-open', open ? '1' : '0');
    } catch {
      /* Ignore unavailable session storage. */
    }
  };

  const renderNavButton = (item: NavItem) => {
    const Icon = item.icon;
    const isActive = item.matchRoutes.includes(currentRoute);

    return (
      <button
        key={item.id}
        type="button"
        onMouseEnter={() => preloadRouteModule(item.id)}
        onFocus={() => preloadRouteModule(item.id)}
        onClick={() => onNavigate(item.id)}
        aria-current={isActive ? 'page' : undefined}
        className={
          'relative overflow-hidden flex items-center rounded-lg font-label leading-5 transition-colors duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary w-full gap-3 px-3 py-2 text-[13.5px] ' +
          (isActive
            ? 'text-primary font-semibold'
            : 'text-on-surface-variant font-medium hover:bg-surface-container-low hover:text-on-surface')
        }
      >
        {isActive && (
          <motion.span
            layoutId="sidebar-active-indicator-mobile"
            transition={{ type: 'spring', stiffness: 420, damping: 36 }}
            className="absolute inset-0 rounded-lg bg-primary/10"
          />
        )}
        <Icon
          className={
            'relative z-10 w-[18px] h-[18px] shrink-0 ' +
            (isActive ? 'text-primary' : 'text-on-surface-variant')
          }
        />
        <AnimatePresence initial={false}>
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
        </AnimatePresence>
      </button>
    );
  };

  const visibleSystemItems = SYSTEM_NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin);

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <>
            <motion.button
              type="button"
              aria-label="Đóng menu điều hướng"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.12 }}
              onClick={() => updateMenuOpen(false)}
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
              <div className="h-full flex flex-col bg-surface-container-lowest overflow-x-hidden">
                <div className="h-16 shrink-0 flex items-center justify-between px-4 border-b border-outline-variant">
                  <motion.button
                    type="button"
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -8 }}
                    transition={{ duration: 0.18, ease: 'easeOut' }}
                    onClick={() => onNavigate('dashboard')}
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
                  <button
                    type="button"
                    onClick={() => updateMenuOpen(false)}
                    className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-low"
                    aria-label="Đóng menu"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <LayoutGroup id="sidebar-nav-mobile">
                  <nav
                    aria-label="Điều hướng chính"
                    className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-3 py-4 flex flex-col justify-between gap-6"
                  >
                    <div className="flex flex-col gap-1">
                      <p className="px-3 pb-1.5 font-label text-[11px] font-semibold text-on-surface-variant/70 whitespace-nowrap">
                        Nghiệp vụ chính
                      </p>
                      {PRIMARY_NAV_ITEMS.filter((item) =>
                        item.criteriaScopeOnly ? canManageCriteria : !item.adminOnly || isAdmin
                      ).map(renderNavButton)}
                    </div>

                    {visibleSystemItems.length > 0 && (
                      <div className="pt-4 border-t border-outline-variant flex flex-col gap-1">
                        <p className="px-3 pb-1.5 font-label text-[11px] font-semibold text-on-surface-variant/70 whitespace-nowrap">
                          Hệ thống
                        </p>
                        {visibleSystemItems.map(renderNavButton)}
                      </div>
                    )}
                  </nav>
                </LayoutGroup>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {currentRoute !== 'dashboard' && currentRoute !== 'login' && (
        <button
          type="button"
          onClick={() => updateMenuOpen(true)}
          title="Mở menu điều hướng"
          aria-label="Mở menu điều hướng"
          aria-expanded={isOpen}
          className="fixed bottom-4 left-4 z-40 inline-flex items-center justify-center w-11 h-11 rounded-xl border border-outline-variant bg-surface-container-lowest/95 backdrop-blur-md text-on-surface-variant hover:text-primary hover:border-primary/40 shadow-lg transition-colors no-print"
        >
          <PanelLeftOpen className="w-5 h-5" />
        </button>
      )}
    </>
  );
}
