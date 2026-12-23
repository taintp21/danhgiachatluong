import React, { useEffect, useState } from 'react';
import { Check, Eye, EyeOff, Lock, Save, ShieldCheck } from 'lucide-react';
import { Layout } from '../components/Layout';
import { useAppData } from '../context/AppDataContext';
import { MAIN_ADMIN_SCOPE, SYSTEM_ADMIN_SCOPE } from '../data/initialData';
import type { SystemUser } from '../types/emulation';
import { formatUserScopes, parseUserScopes } from '../utils/scopeUtils';
import { normalizeUsername, validateFullName, validateUsername } from '../utils/textFormat';

export function UserFormPage() {
  const {
    isQuản lý hệ thống,
    isSuperQuản lý hệ thống,
    currentUser,
    users,
    orgUnits,
    selectedSubjectId,
    navigate,
    goBack,
    addUser,
    updateUser,
    showToast,
  } = useAppData();

  const editingUser = selectedSubjectId
    ? users.find((u) => u.id === selectedSubjectId)
    : undefined;
  const isEditing = Boolean(editingUser);
  const isEditingSuperQuản lý hệ thống = Boolean(
    editingUser?.isSuperQuản lý hệ thống || editingUser?.id === 'usr-super-admin',
  );
  const isEditingMainQuản lý hệ thống = Boolean(
    editingUser &&
      (editingUser.id === 'usr-admin' ||
        editingUser.username.trim().toLowerCase() === 'admin' ||
        editingUser.scope === MAIN_ADMIN_SCOPE),
  );
  const isEditingSelf = Boolean(
    editingUser &&
      currentUser &&
      (editingUser.id === currentUser.id ||
        editingUser.username.trim().toLowerCase() === currentUser.username.trim().toLowerCase()),
  );
  const blockedMainQuản lý hệ thốngEdit = isEditing && isEditingMainQuản lý hệ thống && !isEditingSelf;

  const [username, setUsername] = useState('');
  const [fullname, setFullname] = useState('');
  const [role, setRole] = useState<'Người chấm' | 'Quản lý hệ thống'>('Người chấm');
  // Tài khoản mới không tự gán đơn vị phụ trách; người tạo chủ động lựa chọn.
  const [selectedScopes, setSelectedScopes] = useState<string[]>([]);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ username?: string; fullname?: string; scope?: string; password?: string; confirmPassword?: string }>({});

  useEffect(() => {
    if (editingUser) {
      setUsername(editingUser.username);
      setFullname(editingUser.name);
      setRole(editingUser.role);
      const valid = parseUserScopes(editingUser.scope).filter((u) => orgUnits.includes(u));
      setSelectedScopes(valid);
    } else {
      setUsername('');
      setFullname('');
      setRole('Người chấm');
      setSelectedScopes([]);
    }
    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
  }, [editingUser, orgUnits]);

  const toggleScope = (unit: string) => {
    setSelectedScopes((prev) =>
      prev.includes(unit) ? prev.filter((item) => item !== unit) : [...prev, unit],
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});
    if (!isQuản lý hệ thống) {
      showToast('Chỉ Quản lý hệ thống mới có quyền thực hiện thao tác này.', 'error');
      return;
    }
    if (editingUser && isEditingSuperQuản lý hệ thống && !isSuperQuản lý hệ thống) {
      showToast('Chỉ Quản lý hệ thống mới có quyền chỉnh sửa tài khoản này.', 'error');
      return;
    }
    const usernameError = isEditingMainQuản lý hệ thống && normalizeUsername(username) === 'admin'
      ? null
      : validateUsername(username);
    if (usernameError) {
      setFieldErrors({ username: usernameError });
      return;
    }
    const fullnameError = validateFullName(fullname);
    if (fullnameError) {
      setFieldErrors({ fullname: fullnameError });
      return;
    }
    if (role === 'Người chấm' && selectedScopes.length === 0) {
      setFieldErrors({ scope: 'Vui lòng chọn ít nhất một đơn vị phụ trách.' });
      return;
    }

    const validScope = isEditingMainQuản lý hệ thống
      ? MAIN_ADMIN_SCOPE
      : role === 'Quản lý hệ thống'
        ? SYSTEM_ADMIN_SCOPE
        : formatUserScopes(selectedScopes);

    if (editingUser) {
      if (password || confirmPassword) {
        if (password.length < 6) {
          setFieldErrors({ password: 'Mật khẩu mới phải có ít nhất 6 ký tự.' });
          return;
        }
        if (password !== confirmPassword) {
          setFieldErrors({ confirmPassword: 'Mật khẩu xác nhận không khớp.' });
          return;
        }
      }
      const res = updateUser(editingUser.id, {
        username: normalizeUsername(username),
        name: fullname.trim(),
        role,
        scope: validScope,
        ...(password ? { password } : {}),
      });
      if (!res.ok) {
        setFieldErrors({ username: res.error || 'Không thể cập nhật tài khoản.' });
        return;
      }
      showToast(`Đã cập nhật tài khoản ${normalizeUsername(username)}.`);
      navigate('users');
      return;
    }

    if (!password) {
      setFieldErrors({ password: 'Vui lòng nhập mật khẩu cho tài khoản mới.' });
      return;
    }
    if (password.length < 6) {
      setFieldErrors({ password: 'Mật khẩu phải có ít nhất 6 ký tự.' });
      return;
    }
    if (password !== confirmPassword) {
      showToast('Mật khẩu xác nhận không khớp.', 'error');
      return;
    }

    const payload: Omit<SystemUser, 'id' | 'roleKey'> = {
      username: normalizeUsername(username),
      name: fullname.trim(),
      role,
      scope: validScope,
      active: true,
      password,
    };
    const res = addUser(payload);
    if (!res.ok) {
      setFieldErrors({ username: res.error || 'Không thể tạo tài khoản.' });
      return;
    }
    showToast(`Đã tạo tài khoản ${normalizeUsername(username)}.`);
    navigate('users');
  };

  if (!isQuản lý hệ thống || blockedMainQuản lý hệ thốngEdit || (isEditing && isEditingSuperQuản lý hệ thống && !isSuperQuản lý hệ thống)) {
    return (
      <Layout
        title={isEditing ? 'Quản lý tài khoản / Chỉnh sửa tài khoản' : 'Quản lý tài khoản / Tạo tài khoản mới'}
        backAction={{
          label: 'Quay lại Quản lý tài khoản',
          onClick: () => goBack('users'),
        }}
        maxWidthClass="max-w-4xl"
      >
        <section className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 flex flex-col items-center text-center gap-3">
          <Lock className="w-8 h-8 text-primary" />
          <h2 className="font-title text-[16px] font-semibold text-on-surface">
            Không có quyền chỉnh sửa tài khoản
          </h2>
          <p className="font-body text-[13.5px] text-on-surface-variant max-w-md">
            {blockedMainQuản lý hệ thốngEdit
              ? 'Tài khoản Toàn hệ thống chỉ cho phép chính chủ tài khoản đó chỉnh sửa.'
              : 'Chỉ Quản lý hệ thống mới được phép tạo hoặc chỉnh sửa thông tin tài khoản.'}
          </p>
          <button
            type="button"
            onClick={() => goBack('users')}
            className="mt-2 px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-[13.5px] font-semibold hover:opacity-90 transition-opacity"
          >
            Quay lại Quản lý tài khoản
          </button>
        </section>
      </Layout>
    );
  }

  return (
    <Layout
      title={isEditing ? 'Quản lý tài khoản / Chỉnh sửa tài khoản' : 'Quản lý tài khoản / Tạo tài khoản mới'}
      backAction={{
        label: 'Quay lại Quản lý tài khoản',
        onClick: () => goBack('users'),
      }}
      maxWidthClass="max-w-4xl"
    >
      <section className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 sm:p-6">
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="u-username"
                className="block font-label text-[12.5px] font-medium text-on-surface-variant mb-1.5"
              >
                Tên đăng nhập <span className="text-error">*</span>
              </label>
              <input
                type="text"
                id="u-username"
                value={username}
                onChange={(e) => { setUsername(e.target.value); setFieldErrors((prev) => ({ ...prev, username: undefined })); }}
                placeholder="vd: hoang.huy"
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-mono text-[13px] py-2.5 px-3.5 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
              />
              {fieldErrors.username && <p className="mt-1 text-[12px] text-error">{fieldErrors.username}</p>}
            </div>
            <div>
              <label
                htmlFor="u-fullname"
                className="block font-label text-[12.5px] font-medium text-on-surface-variant mb-1.5"
              >
                Họ và tên <span className="text-error">*</span>
              </label>
              <input
                type="text"
                id="u-fullname"
                value={fullname}
                maxLength={30}
                onChange={(e) => { setFullname(e.target.value); setFieldErrors((prev) => ({ ...prev, fullname: undefined })); }}
                placeholder="vd: Hoàng Gia Huy"
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] py-2.5 px-3.5 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
              />
              {fieldErrors.fullname && <p className="mt-1 text-[12px] text-error">{fieldErrors.fullname}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="u-role"
                className="block font-label text-[12.5px] font-medium text-on-surface-variant mb-1.5"
              >
                Vai trò
              </label>
              <select
                id="u-role"
                value={role}
                disabled={isEditingSuperQuản lý hệ thống}
                onChange={(e) => {
                  const nextRole = e.target.value as 'Người chấm' | 'Quản lý hệ thống';
                  setRole(nextRole);
                }}
                className={`w-full rounded-lg border border-outline-variant font-body text-[13.5px] py-2.5 px-3.5 ${
                  isEditingSuperQuản lý hệ thống
                    ? 'bg-surface-container text-on-surface-variant cursor-not-allowed'
                    : 'bg-surface-container-low/60 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none'
                }`}
              >
                <option value="Người chấm">Người chấm</option>
                <option value="Quản lý hệ thống">Quản lý hệ thống</option>
              </select>
            </div>

            {role === 'Quản lý hệ thống' && (
              <div>
                <label
                  htmlFor="u-scope-admin"
                  className="block font-label text-[12.5px] font-medium text-on-surface-variant mb-1.5"
                >
                  Phạm vi quản trị
                </label>
                <div
                  id="u-scope-admin"
                  className="w-full rounded-lg border border-outline-variant bg-surface-container text-on-surface-variant font-body text-[13.5px] py-2.5 px-3.5 flex items-center gap-2"
                >
                  <ShieldCheck className="w-4 h-4 text-primary shrink-0" />
                  <span>{isEditingMainQuản lý hệ thống ? MAIN_ADMIN_SCOPE : SYSTEM_ADMIN_SCOPE}</span>
                </div>
              </div>
            )}
          </div>

          {role === 'Người chấm' && (
            <div className="rounded-xl border border-outline-variant bg-surface-container-low/30 p-4 flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-label text-[13px] font-semibold text-on-surface">
                    Đơn vị phụ trách <span className="text-error">*</span>
                  </p>
                  <p className="font-body text-[12px] text-primary font-semibold mt-1">
                    Đã chọn {selectedScopes.length} / {orgUnits.length} đơn vị
                  </p>
                  <p className="font-body text-[12px] text-on-surface-variant">
                    Có thể chọn một hoặc nhiều đơn vị mà tài khoản này được phép quản lý công việc.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedScopes([...orgUnits])}
                    className="px-2.5 py-1 rounded-md border border-outline-variant bg-surface-container-lowest font-label text-[12px] font-medium text-on-surface hover:bg-surface-container-low transition-colors"
                  >
                    Chọn tất cả
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedScopes([])}
                    className="px-2.5 py-1 rounded-md border border-outline-variant bg-surface-container-lowest font-label text-[12px] font-medium text-on-surface-variant hover:bg-surface-container-low transition-colors"
                  >
                    Bỏ chọn
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                {orgUnits.map((unit) => {
                  const checked = selectedScopes.includes(unit);
                  return (
                    <button
                      key={unit}
                      type="button"
                      onClick={() => toggleScope(unit)}
                      aria-pressed={checked}
                      className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg border text-left transition-colors ${
                        checked
                          ? 'border-primary bg-primary/10 text-on-surface font-medium'
                          : 'border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container-low/70'
                      }`}
                    >
                      <span
                        className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 transition-colors ${
                          checked
                            ? 'bg-primary border-primary text-on-primary'
                            : 'border-outline bg-surface-container-lowest'
                        }`}
                      >
                        {checked && <Check className="w-3 h-3 stroke-[2.5]" />}
                      </span>
                      <span className="font-body text-[13px] truncate">{unit}</span>
                    </button>
                  );
                })}
              </div>
              {fieldErrors.scope && <p className="mt-1 text-[12px] text-error">{fieldErrors.scope}</p>}
            </div>
          )}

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
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setFieldErrors((prev) => ({ ...prev, password: undefined })); }}
                  placeholder={isEditing ? 'Để trống nếu giữ nguyên...' : 'Tối thiểu 6 ký tự...'}
                  className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] py-2.5 pl-3.5 pr-10 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-on-surface-variant hover:text-on-surface"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {fieldErrors.password && <p className="mt-1 text-[12px] text-error">{fieldErrors.password}</p>}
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
                  value={confirmPassword}
                  onChange={(e) => { setConfirmPassword(e.target.value); setFieldErrors((prev) => ({ ...prev, confirmPassword: undefined })); }}
                  placeholder={isEditing ? 'Nhập lại mật khẩu mới...' : 'Nhập lại mật khẩu...'}
                  className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] py-2.5 pl-3.5 pr-10 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-on-surface-variant hover:text-on-surface"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {fieldErrors.confirmPassword && <p className="mt-1 text-[12px] text-error">{fieldErrors.confirmPassword}</p>}
            </div>
          </div>

          <div className="pt-4 border-t border-outline-variant flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => goBack('users')}
              className="px-4 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface font-label text-[13.5px] font-medium hover:bg-surface-container-low transition-colors"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-primary text-on-primary font-label text-[13.5px] font-semibold hover:opacity-90 transition-opacity"
            >
              <Save className="w-4 h-4" />
              <span>{isEditing ? 'Cập nhật tài khoản' : 'Lưu tài khoản'}</span>
            </button>
          </div>
        </form>
      </section>
    </Layout>
  );
}
