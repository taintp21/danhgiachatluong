import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Copyright,
  ChevronDown,
  Eye,
  EyeOff,
  Loader2,
  Moon,
  Sun,
} from 'lucide-react';
import { Modal } from '../components/Modal';
import { useAppData } from '../context/AppDataContext';
import { MAIN_ADMIN_SCOPE, SYSTEM_ADMIN_SCOPE } from '../data/initialData';
const LAST_LOGIN_UNIT_KEY = 'td_last_login_unit';

export function LoginPage() {
  const { login, orgUnits, theme, toggleTheme } = useAppData();
  const [username, setUsername] = useState(() => {
    try { return localStorage.getItem('td_last_login_username') || ''; }
    catch { return ''; }
  });
  const [units, setUnits] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(LAST_LOGIN_UNIT_KEY) || '';
      const parsed = saved.split(',').map((v) => v.trim()).filter(Boolean);
      const special = parsed.find((v) => v === MAIN_ADMIN_SCOPE || v === SYSTEM_ADMIN_SCOPE);
      return special ? [special] : parsed;
    } catch { return []; }
  });
  const [unitMenuOpen, setUnitMenuOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(() => {
    try { return localStorage.getItem('td_remember_login') === '1'; }
    catch { return false; }
  });
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);

  const selectedUnits = units.filter((value) =>
    value === MAIN_ADMIN_SCOPE || value === SYSTEM_ADMIN_SCOPE || orgUnits.includes(value),
  );
  const selectedUnit = selectedUnits.join(', ');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!username.trim() || !password) {
      setError('Vui lòng nhập tên đăng nhập, mật khẩu và chọn ít nhất một đơn vị.');
      return;
    }
    if (selectedUnits.length === 0) {
      setError('Vui lòng chọn ít nhất một đơn vị.');
      return;
    }
    setIsSubmitting(true);
    const res = await login(username, password, selectedUnit, rememberMe);
    if (!res.ok) {
      setIsSubmitting(false);
      setError(res.error || 'Đơn vị, tên đăng nhập hoặc mật khẩu không chính xác. Vui lòng thử lại.');
      return;
    }
    try {
      if (selectedUnit) {
        localStorage.setItem(LAST_LOGIN_UNIT_KEY, selectedUnit);
      } else {
        localStorage.removeItem(LAST_LOGIN_UNIT_KEY);
      }
      localStorage.setItem('td_last_login_username', username.trim());
    } catch {
      // ignore storage errors
    }
  };

  return (
    <div className="login-page min-h-screen flex flex-col bg-surface text-on-surface font-body antialiased" style={{ backgroundImage: "var(--td-login-background)", backgroundSize: "cover", backgroundPosition: "center", backgroundAttachment: "fixed" }}>
      <div className="relative z-20 w-full min-h-[100px] md:h-[100px] shrink-0 overflow-hidden px-3 sm:px-6 py-2 md:py-0 grid grid-cols-[auto_1fr_auto] items-center gap-2 sm:gap-4 shadow-sm">
        <img
          src="./assets/aistudio/image_aa599e40.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-black/20 dark:bg-black/40"
        />
        <div className="relative z-10 w-20 sm:w-28 md:w-36 lg:w-44 flex items-center justify-start shrink-0 pointer-events-none select-none">
          <img
            src="./assets/aistudio/a_clean_vector_style_emblem_logo_on_a_transparent_19fb10b1.png"
            alt="Biểu trưng Quyết thắng"
            className="w-full h-auto max-h-10 sm:max-h-12 md:max-h-14 lg:max-h-16 object-contain object-left drop-shadow-[0_2px_4px_rgba(0,0,0,0.45)]"
          />
        </div>
        <h1 className="relative z-10 min-w-0 font-banner text-[13px] sm:text-[17px] md:text-[21px] leading-snug py-1 font-bold not-italic no-underline tracking-wide uppercase text-white text-center drop-shadow-sm">
          PHẦN MỀM ĐÁNH GIÁ CHẤT LƯỢNG CÁN BỘ, ĐẢNG VIÊN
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

      <div
        aria-hidden="true"
        className="relative z-20 w-full h-[18px] shrink-0 bg-[#F7E8B6] dark:bg-[#2E2010] border-y border-[#B88322] dark:border-[#8C6219] overflow-hidden"
      >
        <svg className="w-full h-full block text-[#B67A14] dark:text-[#DFB356]" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="login-meander-divider" width="24" height="16" patternUnits="userSpaceOnUse">
              <path
                d="M 0 12.5 H 9 V 3.5 H 18 V 9.5 H 12 V 6.5 H 15 M 12 12.5 H 21 V 3.5 H 24 M 0 3.5 H 6 V 9.5 H 0 V 6.5 H 3"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="square"
                strokeLinejoin="miter"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#login-meander-divider)" />
        </svg>
      </div>

      <div className="relative flex-1 flex flex-col overflow-hidden">
        <img
          src="./assets/aistudio/image_4e708e8e.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-white/15 dark:bg-black/65 transition-colors"
        />

        <main className="relative z-10 flex-1 flex items-center justify-center px-6 sm:px-10 py-8 sm:py-10">
        <div className="w-full max-w-[420px] bg-surface-container-lowest/95 backdrop-blur-md border border-outline-variant/80 rounded-2xl p-6 sm:p-8 shadow-xl">
          <header className="mb-6 text-center">
            <h2 className="font-headline text-[24px] leading-8 font-bold tracking-tight text-on-surface">
              Đăng nhập
            </h2>
          </header>

          {error && (
            <div
              role="alert"
              className="mb-5 rounded-lg bg-error-container/70 border border-error/25 p-3.5 flex items-start gap-2.5"
            >
              <AlertCircle className="w-[18px] h-[18px] text-error shrink-0 mt-0.5" />
              <p className="font-body text-[13px] leading-[18px] text-on-error-container">
                {error}
              </p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
            <div>
              <label
                htmlFor="unit"
                className="block font-label text-[13px] font-medium text-on-surface mb-1.5"
              >
                Đơn vị
              </label>
              <div id="unit" className="relative">
                <button
                  type="button"
                  aria-haspopup="listbox"
                  aria-expanded={unitMenuOpen}
                  onClick={() => setUnitMenuOpen((open) => !open)}
                  className="w-full min-h-[42px] flex items-center justify-between gap-3 rounded-lg border border-outline-variant bg-surface-container-low/50 px-3.5 py-2.5 text-left text-[14px] text-on-surface hover:border-primary/70 focus:outline-none focus:ring-2 focus:ring-primary/20 transition-colors"
                >
                  <span className={selectedUnits.length ? 'truncate' : 'text-on-surface-variant'}>
                    {selectedUnits.length ? selectedUnits.join(', ') : 'Chọn đơn vị...'}
                  </span>
                  <span className="flex items-center gap-2 shrink-0">
                    {selectedUnits.length > 0 && <span className="text-[11px] font-semibold text-primary">{selectedUnits.length} đã chọn</span>}
                    <ChevronDown className={`w-4 h-4 text-on-surface-variant transition-transform ${unitMenuOpen ? 'rotate-180' : ''}`} />
                  </span>
                </button>
                {unitMenuOpen && (
                  <div role="group" aria-label="Danh sách đơn vị" className="absolute z-30 top-full left-0 right-0 mt-1 max-h-56 overflow-y-auto rounded-lg border border-outline-variant bg-surface-container-lowest shadow-xl p-2">
                    <div className="px-2 py-1.5 mb-1 flex items-center justify-between gap-2 border-b border-outline-variant/60">
                      <span className="text-[12px] text-on-surface-variant">Chọn một hoặc nhiều đơn vị</span>
                      <span className="text-[12px] font-semibold text-primary">Đã chọn {selectedUnits.length}</span>
                    </div>
                    {[MAIN_ADMIN_SCOPE, SYSTEM_ADMIN_SCOPE, ...orgUnits].map((orgUnit) => (
                      <label key={orgUnit} className="flex items-center gap-2.5 rounded-md px-2 py-2 text-[13px] text-on-surface cursor-pointer hover:bg-surface-container-low">
                        <input
                          type="checkbox"
                          checked={selectedUnits.includes(orgUnit)}
                          disabled={
                            selectedUnits.some((item) => item === MAIN_ADMIN_SCOPE || item === SYSTEM_ADMIN_SCOPE) &&
                            !selectedUnits.includes(orgUnit)
                          }
                          onChange={(e) => setUnits((prev) => {
                            const isSpecial = orgUnit === MAIN_ADMIN_SCOPE || orgUnit === SYSTEM_ADMIN_SCOPE;
                            if (e.target.checked) {
                              return isSpecial
                                ? [orgUnit]
                                : [...prev.filter((item) => item !== MAIN_ADMIN_SCOPE && item !== SYSTEM_ADMIN_SCOPE), orgUnit];
                            }
                            return prev.filter((item) => item !== orgUnit);
                          })}
                          className="h-4 w-4 accent-primary disabled:opacity-40 disabled:cursor-not-allowed"
                        />
                        <span>{orgUnit}</span>
                      </label>
                    ))}
                    <div className="pt-1 mt-1 border-t border-outline-variant/60 flex justify-end">
                      <button type="button" onClick={() => setUnitMenuOpen(false)} className="px-3 py-1.5 rounded-md text-[12px] font-semibold text-primary hover:bg-surface-container-low">Xong</button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor="username"
                className="block font-label text-[13px] font-medium text-on-surface mb-1.5"
              >
                Tên đăng nhập
              </label>
              <input
                type="text"
                id="username"
                name="username"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Nhập tên đăng nhập..."
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low/50 font-body text-[14px] text-on-surface py-2.5 px-3.5 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-colors"
                required
              />
            </div>

            <div>
              <div className="mb-1.5">
                <label
                  htmlFor="password"
                  className="block font-label text-[13px] font-medium text-on-surface"
                >
                  Mật khẩu
                </label>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  name="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Nhập mật khẩu..."
                  className="w-full rounded-lg border border-outline-variant bg-surface-container-low/50 font-body text-[14px] text-on-surface py-2.5 pl-3.5 pr-10 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-colors"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-on-surface-variant hover:text-on-surface"
                >
                  {showPassword ? <EyeOff className="w-[18px] h-[18px]" /> : <Eye className="w-[18px] h-[18px]" />}
                </button>
              </div>
              <div className="mt-1.5 text-left">
                <button
                  type="button"
                  onClick={() => setForgotOpen(true)}
                  className="font-label text-[12.5px] font-medium text-primary hover:underline"
                >
                  Quên mật khẩu?
                </button>
              </div>
            </div>

            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 rounded border-outline text-primary accent-primary"
              />
              <span className="font-body text-[13.5px] text-on-surface-variant">
                Ghi nhớ đăng nhập
              </span>
            </label>

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-1 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-on-primary font-label text-[14px] font-semibold hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60 transition-opacity"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-[18px] h-[18px] animate-spin" />
                  <span>Đang xác thực...</span>
                </>
              ) : (
                <>
                  <span>Đăng nhập</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>
        </main>

        <footer className="relative z-10 px-6 sm:px-10 pb-6 sm:pb-8 pt-2 text-center">
          <p className="inline-flex items-center justify-center gap-1.5 font-body text-[12.5px] font-medium text-on-surface/90 dark:text-white/90 drop-shadow-[0_1px_1px_rgba(255,255,255,0.7)] dark:drop-shadow-sm">
            <Copyright className="w-3.5 h-3.5 shrink-0" />
            <span>Bản quyền thuộc về Trung đoàn 278, Sư đoàn 367</span>
          </p>
        </footer>
      </div>

      <Modal
        open={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="Khôi phục mật khẩu"
        subtitle="Liên hệ quản trị viên đơn vị để cấp lại mật khẩu"
        maxWidthClass="max-w-md"
        footer={
          <button
            type="button"
            onClick={() => setForgotOpen(false)}
            className="px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-[13.5px] font-medium hover:opacity-90 transition-opacity"
          >
            Đã hiểu
          </button>
        }
      >
        <p className="font-body text-[14px] leading-relaxed text-on-surface-variant">
          Vì lý do bảo mật nội bộ, yêu cầu đặt lại mật khẩu được xử lý qua quản trị viên hệ thống (Vũ Đức Thắng) hoặc phòng điều hành thi đua.
        </p>
      </Modal>
    </div>
  );
}
