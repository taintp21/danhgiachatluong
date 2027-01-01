import { Eye, EyeOff } from 'lucide-react';
import type { RefObject } from 'react';

interface UserPasswordFieldsProps {
  isEditing: boolean;
  showPassword: boolean;
  passwordRef: RefObject<HTMLInputElement | null>;
  confirmPasswordRef: RefObject<HTMLInputElement | null>;
  passwordError?: string;
  confirmPasswordError?: string;
  onToggleVisibility: () => void;
  onClearError: (field: 'password' | 'confirmPassword') => void;
}

export function UserPasswordFields({
  isEditing,
  showPassword,
  passwordRef,
  confirmPasswordRef,
  passwordError,
  confirmPasswordError,
  onToggleVisibility,
  onClearError,
}: UserPasswordFieldsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div>
        <label
          htmlFor="u-password"
          className="block font-label text-[12.5px] font-medium text-on-surface-variant mb-1.5"
        >
          {isEditing ? 'Mật khẩu mới (tùy chọn)' : 'Mật khẩu'}
          {!isEditing && <span className="text-error"> *</span>}
        </label>
        <div className="relative">
          <input
            type={showPassword ? 'text' : 'password'}
            id="u-password"
            autoComplete="new-password"
            ref={passwordRef}
            defaultValue=""
            onChange={() => onClearError('password')}
            placeholder={isEditing ? 'Để trống nếu giữ nguyên...' : 'Tối thiểu 6 ký tự...'}
            className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] py-2.5 pl-3.5 pr-10 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
          />
          <button
            type="button"
            onClick={onToggleVisibility}
            aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-on-surface-variant hover:text-on-surface"
          >
            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
        {passwordError && <p className="mt-1 text-[12px] text-error">{passwordError}</p>}
      </div>

      <div>
        <label
          htmlFor="u-confirm-password"
          className="block font-label text-[12.5px] font-medium text-on-surface-variant mb-1.5"
        >
          {isEditing ? 'Xác nhận mật khẩu mới' : 'Xác nhận mật khẩu'}
          {!isEditing && <span className="text-error"> *</span>}
        </label>
        <div className="relative">
          <input
            type={showPassword ? 'text' : 'password'}
            id="u-confirm-password"
            autoComplete="new-password"
            ref={confirmPasswordRef}
            defaultValue=""
            onChange={() => onClearError('confirmPassword')}
            placeholder={isEditing ? 'Nhập lại mật khẩu mới...' : 'Nhập lại mật khẩu...'}
            className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] py-2.5 pl-3.5 pr-10 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
          />
          <button
            type="button"
            onClick={onToggleVisibility}
            aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-on-surface-variant hover:text-on-surface"
          >
            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
        {confirmPasswordError && (
          <p className="mt-1 text-[12px] text-error">{confirmPasswordError}</p>
        )}
      </div>
    </div>
  );
}
