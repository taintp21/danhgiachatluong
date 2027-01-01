import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Copyright, Moon, Sun, Network, Loader2, CircleAlert, CheckCircle2 } from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import { SYSTEM_ADMIN_SCOPE } from '../data/initialData';
import { LoginForm } from '../components/LoginForm';
import {
  fetchPublicLoginSettings,
  fetchPublicOrgUnitHierarchy,
  getApiBase,
  normalizeApiBase,
  setApiBase,
  testApiConnection,
} from '../utils/apiClient';
import { getHiddenSingleTopLevelUnit, getOrgUnitFilterOptions } from '../utils/orgUnitDisplay';
const DEFAULT_LOGIN_TITLE = 'PHẦN MỀM ĐÁNH GIÁ CHẤT LƯỢNG CÁN BỘ, ĐẢNG VIÊN';

export function LoginPage() {
  const { login, theme, toggleTheme } = useAppData();
  const [availableOrgUnits, setAvailableOrgUnits] = useState<string[]>([]);
  const [orgUnitDisplayPrefix, setOrgUnitDisplayPrefix] = useState<string | undefined>();

  useEffect(() => {
    let active = true;
    fetchPublicLoginSettings()
      .then((settings) => {
        if (!active) return;
        if (settings.background) {
          document.documentElement.style.setProperty(
            '--td-login-background',
            `url("${settings.background}")`
          );
        }
      })
      .catch(() => undefined);
    fetchPublicOrgUnitHierarchy()
      .then((units) => {
        if (!active) return;
        const unitNames = units.map((unit) => unit.name);
        const hiddenTopLevelUnit = getHiddenSingleTopLevelUnit(unitNames, units);
        const visibleUnits = getOrgUnitFilterOptions(unitNames, hiddenTopLevelUnit);
        setOrgUnitDisplayPrefix(hiddenTopLevelUnit ?? undefined);
        setAvailableOrgUnits(visibleUnits);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);
  const [username, setUsername] = useState(() => {
    try {
      return localStorage.getItem('td_last_login_username') || '';
    } catch {
      return '';
    }
  });
  const [units, setUnits] = useState<string[]>([]);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(() => {
    try {
      return localStorage.getItem('td_remember_login') === '1';
    } catch {
      return false;
    }
  });
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverAddress, setServerAddress] = useState(() =>
    getApiBase().replace(/^https?:\/\//i, '')
  );
  const [isCheckingServer, setIsCheckingServer] = useState(false);
  const [serverMessage, setServerMessage] = useState('');
  const [serverConnected, setServerConnected] = useState(false);

  const availableLoginUnits = [
    SYSTEM_ADMIN_SCOPE,
    ...availableOrgUnits.filter((unit) => unit !== SYSTEM_ADMIN_SCOPE),
  ];
  const selectedUnits = units.filter((value) => availableLoginUnits.includes(value));
  const selectedUnit = selectedUnits.join(', ');
  const handleUsernameChange = (value: string) => {
    setUsername(value);
  };
  const handleServerConnect = async () => {
    const address = normalizeApiBase(serverAddress);
    if (!address) {
      setServerConnected(false);
      setServerMessage(
        'Địa chỉ máy chủ không hợp lệ. Nhập theo dạng IP:Port, ví dụ 192.168.1.10:3001.'
      );
      return;
    }
    setIsCheckingServer(true);
    setServerConnected(false);
    setServerMessage('Đang kiểm tra kết nối máy chủ...');
    const connected = await testApiConnection(address);
    setIsCheckingServer(false);
    setServerConnected(connected);
    setServerMessage(
      connected
        ? 'Kết nối máy chủ thành công.'
        : 'Không kết nối được. Kiểm tra IP, port và máy chủ trong mạng LAN.'
    );
    if (connected) {
      setApiBase(address);
      try {
        const [settings, units] = await Promise.all([
          fetchPublicLoginSettings(),
          fetchPublicOrgUnitHierarchy(),
        ]);
        if (settings.background) {
          document.documentElement.style.setProperty(
            '--td-login-background',
            `url("${settings.background}")`
          );
        }
        const unitNames = units.map((unit) => unit.name);
        const hiddenTopLevelUnit = getHiddenSingleTopLevelUnit(unitNames, units);
        setOrgUnitDisplayPrefix(hiddenTopLevelUnit ?? undefined);
        setAvailableOrgUnits(getOrgUnitFilterOptions(unitNames, hiddenTopLevelUnit));
      } catch {
        // Keep the login screen available; the connection itself was verified.
      }
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    if (!username.trim() || !password) {
      setError('Vui lòng nhập tên đăng nhập và mật khẩu.');
      return;
    }
    if (isCheckingServer || !serverAddress.trim() || !serverConnected) {
      setError('Bạn cần kết nối thành công với địa chỉ máy chủ hiện tại trước khi đăng nhập.');
      return;
    }
    setIsSubmitting(true);
    const res = await login(username, password, selectedUnit || undefined, rememberMe);
    if (!res.ok) {
      setIsSubmitting(false);
      setError(
        res.error || 'Đơn vị, tên đăng nhập hoặc mật khẩu không chính xác. Vui lòng thử lại.'
      );
      return;
    }
    try {
      localStorage.setItem('td_last_login_username', username.trim());
    } catch {
      // ignore storage errors
    }
  };

  return (
    <div
      className="login-page relative min-h-screen flex flex-col bg-surface text-on-surface font-body antialiased overflow-hidden"
      style={{
        backgroundImage: 'var(--td-login-background)',
        backgroundSize: '100% 100%',
        backgroundPosition: 'center',
        backgroundAttachment: 'fixed',
      }}
    >
      <div
        className="relative z-20 w-full shrink-0 overflow-hidden bg-transparent px-3 sm:px-6 py-2 grid grid-cols-[auto_1fr_auto] items-center gap-2 sm:gap-4"
        style={{ height: 'max(5.208333vw, 9.259259vh)' }}
      >
        <div className="w-20 sm:w-28 md:w-36 lg:w-44 shrink-0" aria-hidden="true" />
        <h1 className="relative z-10 min-w-0 font-banner text-[13px] sm:text-[17px] md:text-[21px] leading-snug py-1 font-bold not-italic no-underline tracking-wide uppercase text-white text-center drop-shadow-[0_1px_2px_rgba(80,20,10,0.75)]">
          {DEFAULT_LOGIN_TITLE}
        </h1>
        <div className="relative z-10 sm:w-28 md:w-36 lg:w-44 flex items-center justify-end shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Chuyển sang chế độ sáng' : 'Chuyển sang chế độ tối'}
            title={theme === 'dark' ? 'Chế độ sáng' : 'Chế độ tối'}
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-white/30 bg-black/25 backdrop-blur-sm text-white hover:bg-black/45 transition-colors shrink-0"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </div>

      <div className="relative flex-1 flex flex-col overflow-hidden">
        <main className="relative z-10 flex-1 flex items-center justify-center px-6 sm:px-10 py-8 sm:py-10">
          <div className="w-full max-w-[420px] bg-surface-container-lowest/95 backdrop-blur-md border border-outline-variant/80 rounded-2xl p-6 sm:p-8 shadow-xl">
            <header className="mb-6 text-center">
              <h2 className="font-headline text-[24px] leading-8 font-bold tracking-tight text-on-surface">
                Đăng nhập
              </h2>
            </header>

            <LoginForm
              error={error}
              username={username}
              setUsername={handleUsernameChange}
              password={password}
              setPassword={setPassword}
              showPassword={showPassword}
              setShowPassword={setShowPassword}
              rememberMe={rememberMe}
              setRememberMe={setRememberMe}
              isSubmitting={isSubmitting}
              onSubmit={handleSubmit}
              availableLoginUnits={availableLoginUnits}
              orgUnitDisplayPrefix={orgUnitDisplayPrefix}
              selectedUnits={selectedUnits}
              setUnits={setUnits}
              systemAdminScope={SYSTEM_ADMIN_SCOPE}
            />
            <div className="mt-5 border-t border-outline-variant pt-4 space-y-2.5">
              <label
                htmlFor="server-address"
                className="block text-[12px] font-medium text-on-surface-variant"
              >
                Địa chỉ máy chủ (IP:Port)
              </label>
              <div className="flex gap-2">
                <input
                  id="server-address"
                  type="text"
                  inputMode="url"
                  autoComplete="url"
                  value={serverAddress}
                  onChange={(event) => {
                    const nextAddress = event.target.value;
                    setServerAddress(nextAddress);
                    setServerConnected(false);
                    setServerMessage('');
                    if (!nextAddress.trim()) setApiBase(null);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault();
                      void handleServerConnect();
                    }
                  }}
                  placeholder="192.168.1.10:3001"
                  className="min-w-0 flex-1 rounded-lg border border-outline-variant bg-surface-container-low/50 px-3 py-2 text-[13px] text-on-surface outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
                <button
                  type="button"
                  onClick={() => void handleServerConnect()}
                  disabled={isCheckingServer || !serverAddress.trim()}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-[12px] font-semibold text-on-primary hover:opacity-90 disabled:opacity-50"
                >
                  {isCheckingServer ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Network className="h-3.5 w-3.5" />
                  )}
                  {isCheckingServer ? 'Đang nối' : 'Kết nối'}
                </button>
              </div>
              <p className="text-[11px] text-on-surface-variant">
                Ví dụ: 192.168.1.10:3001. Địa chỉ được lưu riêng trên máy tính này.
              </p>
              {serverMessage && (
                <p
                  role="status"
                  className={`flex items-start gap-1.5 text-[11px] ${serverConnected ? 'text-emerald-700 dark:text-emerald-400' : 'text-on-surface-variant'}`}
                >
                  {serverConnected ? (
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <CircleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  )}
                  <span>{serverMessage}</span>
                </p>
              )}
            </div>
          </div>
        </main>

        <footer className="relative z-10 px-6 sm:px-10 pb-6 sm:pb-8 pt-2 text-center">
          <p className="inline-flex items-center justify-center gap-1.5 font-body text-[12.5px] font-medium text-on-surface/90 dark:text-white/90 drop-shadow-[0_1px_1px_rgba(255,255,255,0.7)] dark:drop-shadow-sm">
            <Copyright className="w-3.5 h-3.5 shrink-0" />
            <span>Bản quyền thuộc về Trung đoàn 278, Sư đoàn 367</span>
          </p>
        </footer>
      </div>
    </div>
  );
}
