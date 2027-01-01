import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  ChevronRight,
  House,
  LogOut,
  Moon,
  ScrollText,
  Settings,
  Sun,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { AVAILABLE_MONTHS } from '../data/initialData';
import { useAppData } from '../context/AppDataContext';
import { Modal } from './Modal';
import { SubjectSearchBox } from './SubjectSearchBox';

interface LayoutChromeProps {
  title: string;
  showMonthSelector: boolean;
  showSearch: boolean;
  searchPlaceholder: string;
  backAction?: {
    label: string;
    onClick: () => void;
  };
  headerActions?: React.ReactNode;
}

export function LayoutChrome({
  title,
  showMonthSelector,
  showSearch,
  searchPlaceholder,
  backAction,
  headerActions,
}: LayoutChromeProps) {
  const {
    isAdmin,
    currentUser,
    currentUserName,
    currentUserRoleLabel,
    currentUserInitials,
    currentRoute,
    navigate,
    goBack,
    logout,
    selectedMonth,
    setSelectedMonth,
    notifications,
    systemLogs,
    markAllNotificationsRead,
    theme,
    toggleTheme,
  } = useAppData();

  const [notifOpen, setNotifOpen] = useState(false);
  const [systemLogOpen, setSystemLogOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [seenSystemLogIds, setSeenSystemLogIds] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('td_seen_system_log_ids') || '[]');
    } catch {
      return [];
    }
  });
  const notifRef = useRef<HTMLDivElement>(null);
  const systemLogRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((notification) => !notification.read).length;
  const unreadSystemLogCount = systemLogs.filter(
    (log) => !seenSystemLogIds.includes(log.id)
  ).length;

  useEffect(() => {
    if (currentRoute !== 'system-log') return;
    const ids = systemLogs.map((log) => log.id);
    setSeenSystemLogIds(ids);
    try {
      localStorage.setItem('td_seen_system_log_ids', JSON.stringify(ids));
    } catch {
      // Ignore unavailable local storage.
    }
  }, [currentRoute, systemLogs]);

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setNotifOpen(false);
      }
      if (systemLogRef.current && !systemLogRef.current.contains(event.target as Node)) {
        setSystemLogOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  return (
    <>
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
                    {currentRoute !== 'dashboard' && currentRoute !== 'login' && (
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
                  const canNavigate =
                    !isLast &&
                    (Boolean(targetRoute) || (idx === arr.length - 2 && Boolean(backAction)));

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
            {theme === 'dark' ? (
              <Sun className="w-[18px] h-[18px]" />
            ) : (
              <Moon className="w-[18px] h-[18px]" />
            )}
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
              title="Thông tin tài khoản"
              aria-label="Thông tin tài khoản"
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
                      <span className="font-title text-[13px] font-semibold text-on-surface">
                        Nhật ký hệ thống gần đây
                      </span>
                      <span className="text-[11px] text-on-surface-variant">
                        {Math.min(systemLogs.length, 10)} mục
                      </span>
                    </div>
                    <div className="max-h-64 overflow-y-auto overscroll-contain divide-y divide-outline-variant">
                      {systemLogs.slice(0, 10).map((log) => (
                        <div key={log.id} className="px-4 py-3">
                          <p className="text-[12.5px] font-semibold text-on-surface">
                            {log.action}
                          </p>
                          <p className="mt-0.5 line-clamp-2 text-[12px] text-on-surface-variant">
                            {log.detail || log.target}
                          </p>
                          <p className="mt-1 text-[10.5px] text-outline">
                            {log.time} · {log.actor}
                          </p>
                        </div>
                      ))}
                      {systemLogs.length === 0 && (
                        <p className="px-4 py-5 text-center text-[12px] text-on-surface-variant">
                          Chưa có nội dung nhật ký.
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSystemLogOpen(false);
                        navigate('system-log', { clearHistory: true });
                      }}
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
          <span className="font-semibold text-on-surface">{currentUserName}</span> và thoát khỏi ứng
          dụng không?
        </p>
      </Modal>
    </>
  );
}
