import { useState } from 'react';
import type { Dispatch, FormEvent, SetStateAction } from 'react';
import {
  AlertCircle,
  ArrowRight,
  ChevronDown,
  Eye,
  EyeOff,
  Loader2,
} from 'lucide-react';
import { Modal } from './Modal';
import type { SYSTEM_ADMIN_SCOPE as SystemAdminScopeType } from '../data/initialData';

interface LoginFormProps {
  error: string;
  username: string;
  setUsername: (value: string) => void;
  password: string;
  setPassword: (value: string) => void;
  showPassword: boolean;
  setShowPassword: Dispatch<SetStateAction<boolean>>;
  rememberMe: boolean;
  setRememberMe: (value: boolean) => void;
  isSubmitting: boolean;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  availableLoginUnits: string[];
  selectedUnits: string[];
  onlyMainAdminAccount: boolean;
  setUnits: Dispatch<SetStateAction<string[]>>;
  mainAdminScope: string;
  systemAdminScope: string;
}

export function LoginForm({
  error,
  username,
  setUsername,
  password,
  setPassword,
  showPassword,
  setShowPassword,
  rememberMe,
  setRememberMe,
  isSubmitting,
  onSubmit,
  availableLoginUnits,
  selectedUnits,
  onlyMainAdminAccount,
  setUnits,
  mainAdminScope,
  systemAdminScope,
}: LoginFormProps) {
  const [unitMenuOpen, setUnitMenuOpen] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);

  return (
    <>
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
                    {availableLoginUnits.map((orgUnit) => (
                      <label key={orgUnit} className="flex items-center gap-2.5 rounded-md px-2 py-2 text-[13px] text-on-surface cursor-pointer hover:bg-surface-container-low">
                        <input
                          type="checkbox"
                          checked={selectedUnits.includes(orgUnit)}
                          disabled={
                            onlyMainAdminAccount ||
                            (selectedUnits.some((item) => item === MAIN_ADMIN_SCOPE || item === SYSTEM_ADMIN_SCOPE) &&
                              !selectedUnits.includes(orgUnit))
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
    </>
  );
}
