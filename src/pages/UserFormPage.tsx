import React, { useEffect, useRef, useState } from 'react';
import { Check, CornerDownRight, Eye, EyeOff, Lock, Minus, Save } from 'lucide-react';
import { Layout } from '../components/Layout';
import { UnsavedChangesPrompt, useUnsavedChangesPrompt } from '../components/UnsavedChangesPrompt';
import { useAppData } from '../context/AppDataContext';
import { MAIN_ADMIN_SCOPE, SYSTEM_ADMIN_SCOPE } from '../data/initialData';
import type { SystemUser } from '../types/emulation';
import { formatUserScopes, parseUserScopes } from '../utils/scopeUtils';
import { normalizeUsername, validateFullName, validateUsername } from '../utils/textFormat';
import { apiGetOrgUnitHierarchy } from '../utils/apiClient';

export function UserFormPage() {
  const {
    isAdmin,
    isSuperAdmin,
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
  const isEditingSuperAdmin = Boolean(
    editingUser?.isSuperAdmin || editingUser?.id === 'usr-super-admin',
  );
  const isEditingMainAdmin = Boolean(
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
  const blockedMainAdminEdit = isEditing && isEditingMainAdmin && !isEditingSelf;

  const usernameRef = useRef<HTMLInputElement>(null);
  const fullnameRef = useRef<HTMLInputElement>(null);
  const [role, setRole] = useState<'Người chấm' | 'Quản lý hệ thống'>('Người chấm');
  // Tài khoản mới không tự gán đơn vị phụ trách; người tạo chủ động lựa chọn.
  const [selectedScopes, setSelectedScopes] = useState<string[]>([]);
  const [unitHierarchy, setUnitHierarchy] = useState<Array<{ name: string; parentName: string | null }>>([]);
  const passwordRef = useRef<HTMLInputElement>(null);
  const confirmPasswordRef = useRef<HTMLInputElement>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ username?: string; fullname?: string; scope?: string; password?: string; confirmPassword?: string }>({});
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const unsavedPrompt = useUnsavedChangesPrompt(hasUnsavedChanges);

  useEffect(() => {
    if (editingUser) {
      setRole(editingUser.role);
      const valid = parseUserScopes(editingUser.scope).filter((u) => orgUnits.includes(u));
      setSelectedScopes(valid);
    } else {
      setRole('Người chấm');
      setSelectedScopes([]);
    }
    if (usernameRef.current) usernameRef.current.value = editingUser?.username ?? '';
    if (fullnameRef.current) fullnameRef.current.value = editingUser?.name ?? '';
    if (passwordRef.current) passwordRef.current.value = '';
    if (confirmPasswordRef.current) confirmPasswordRef.current.value = '';
    setShowPassword(false);
  }, [editingUser, orgUnits]);

  useEffect(() => {
    let active = true;
    apiGetOrgUnitHierarchy().then((items) => { if (active) setUnitHierarchy(items); }).catch(() => {});
    return () => { active = false; };
  }, [orgUnits]);

  const getUnitTreeDisplay = (unit: string) => {
    const parts = unit.split(' / ');
    if (parts.length > 1) return { label: parts[parts.length - 1], depth: parts.length - 1 };
    const byName = new Map(unitHierarchy.map((item) => [item.name, item]));
    const parents: string[] = [];
    let parent = byName.get(unit)?.parentName ?? null;
    const seen = new Set<string>([unit]);
    while (parent && !seen.has(parent)) {
      seen.add(parent);
      parents.unshift(parent);
      parent = byName.get(parent)?.parentName ?? null;
    }
    return { label: unit, depth: parents.length };
  };

  const clearFieldError = (field: 'username' | 'fullname') => {
    setFieldErrors((previous) => previous[field] ? { ...previous, [field]: undefined } : previous);
  };

  const getScopeBranch = (unit: string) =>
    orgUnits.filter((candidate) =>
      candidate === unit || candidate.startsWith(`${unit} / `),
    );

  const toggleScope = (unit: string) => {
    setHasUnsavedChanges(true);
    const branch = getScopeBranch(unit);
    const branchSet = new Set(branch);
    const allSelected = branch.every((item) => selectedScopes.includes(item));

    setSelectedScopes((prev) =>
      allSelected
        ? prev.filter((item) => !branchSet.has(item))
        : Array.from(new Set([...prev, ...branch])),
    );
  };

  const handleCancelChanges = () => {
    setRole(editingUser?.role ?? 'Người chấm');
    setSelectedScopes(
      editingUser
        ? parseUserScopes(editingUser.scope).filter((unit) => orgUnits.includes(unit))
        : [],
    );
    if (usernameRef.current) usernameRef.current.value = editingUser?.username ?? '';
    if (fullnameRef.current) fullnameRef.current.value = editingUser?.name ?? '';
    if (passwordRef.current) passwordRef.current.value = '';
    if (confirmPasswordRef.current) confirmPasswordRef.current.value = '';
    setShowPassword(false);
    setFieldErrors({});
    unsavedPrompt.markClean();
    setHasUnsavedChanges(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});
    if (!isAdmin) {
      showToast('Chỉ Quản lý hệ thống mới có quyền thực hiện thao tác này.', 'error');
      return;
    }
    if (editingUser && isEditingSuperAdmin && !isSuperAdmin) {
      showToast('Chỉ Quản lý hệ thống mới có quyền chỉnh sửa tài khoản này.', 'error');
      return;
    }
    const username = usernameRef.current?.value ?? '';
    const fullname = fullnameRef.current?.value ?? '';
    const password = passwordRef.current?.value ?? '';
    const confirmPassword = confirmPasswordRef.current?.value ?? '';
    const usernameError = isEditingMainAdmin && normalizeUsername(username) === 'admin'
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

    const validScope = isEditingMainAdmin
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
      unsavedPrompt.markClean();
      setHasUnsavedChanges(false);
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
    unsavedPrompt.markClean();
    setHasUnsavedChanges(false);
    navigate('users');
  };

  if (!isAdmin || blockedMainAdminEdit || (isEditing && isEditingSuperAdmin && !isSuperAdmin)) {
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
            {blockedMainAdminEdit
              ? 'Tài khoản Toàn hệ thống chỉ cho phép chính chủ tài khoản đó chỉnh sửa.'
              : 'Chỉ Quản lý hệ thống mới được phép tạo hoặc chỉnh sửa thông tin tài khoản.'}
          </p>
          <button
            type="button"
            onClick={handleCancelChanges}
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
        <form onSubmit={handleSubmit} onChangeCapture={() => setHasUnsavedChanges(true)} className="flex flex-col gap-5">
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
                ref={usernameRef} defaultValue={editingUser?.username ?? ''}
                onChange={() => clearFieldError('username')}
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
                ref={fullnameRef} defaultValue={editingUser?.name ?? ''}
                maxLength={30}
                onChange={() => clearFieldError('fullname')}
                placeholder="vd: Hoàng Gia Huy"
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] py-2.5 px-3.5 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
              />
              {fieldErrors.fullname && <p className="mt-1 text-[12px] text-error">{fieldErrors.fullname}</p>}
            </div>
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
                    Chọn một đơn vị cấp trên sẽ tự bao gồm toàn bộ đơn vị trực thuộc, kể cả các đơn vị được bổ sung sau này.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setHasUnsavedChanges(true);
                      setSelectedScopes(
                        orgUnits.length > 0 && selectedScopes.length === orgUnits.length
                          ? []
                          : [...orgUnits],
                      );
                    }}
                    className="inline-flex w-[148px] shrink-0 items-center justify-center gap-2 px-3 py-1.5 rounded-lg bg-primary/10 text-primary font-label text-[12px] font-medium hover:bg-primary/15 transition-colors whitespace-nowrap"
                  >
                    <input
                      type="checkbox"
                      readOnly
                      checked={orgUnits.length > 0 && selectedScopes.length === orgUnits.length}
                      tabIndex={-1}
                      aria-hidden="true"
                      className="w-3.5 h-3.5 rounded border-outline-variant text-primary pointer-events-none accent-primary"
                    />
                    <span>
                      {orgUnits.length > 0 && selectedScopes.length === orgUnits.length
                        ? 'Bỏ chọn tất cả'
                        : 'Chọn tất cả'}
                    </span>
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                {orgUnits.map((unit) => {
                  const branch = getScopeBranch(unit);
                  const selectedCount = branch.filter((item) => selectedScopes.includes(item)).length;
                  const checked = branch.length > 0 && selectedCount === branch.length;
                  const partiallyChecked = selectedCount > 0 && !checked;
                  const { depth, label } = getUnitTreeDisplay(unit);
                  return (
                    <button
                      key={unit}
                      type="button"
                      onClick={() => toggleScope(unit)}
                      aria-pressed={checked}
                      style={{ marginLeft: `${depth * 18}px`, width: `calc(100% - ${depth * 18}px)` }}
                      className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg border text-left transition-colors ${
                        checked
                          ? 'border-primary bg-primary/10 text-on-surface font-medium'
                          : 'border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container-low/70'
                      }`}
                    >
                      <span className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${checked || partiallyChecked ? 'border-primary bg-primary text-on-primary' : 'border-outline-variant'}`}>
                        {checked && <Check className="w-3 h-3 stroke-[2.5]" />}
                        {partiallyChecked && <Minus className="w-3 h-3 stroke-[2.5]" />}
                      </span>
                      <span className="min-w-0 flex-1 inline-flex items-center">
                        {depth > 0 && <CornerDownRight className="inline-block w-3.5 h-3.5 mr-1 text-on-surface-variant/60 shrink-0" aria-hidden="true" />}
                        <span className="block font-body text-[13px] truncate">{label}</span>
                      </span>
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
                  ref={passwordRef} defaultValue=""
                  onChange={() => setFieldErrors((prev) => prev.password ? ({ ...prev, password: undefined }) : prev)}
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
                  ref={confirmPasswordRef} defaultValue=""
                  onChange={() => setFieldErrors((prev) => prev.confirmPassword ? ({ ...prev, confirmPassword: undefined }) : prev)}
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
              Huỷ thay đổi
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
      <UnsavedChangesPrompt open={unsavedPrompt.isBlocked} onStay={unsavedPrompt.stay} onLeave={unsavedPrompt.leave} />
    </Layout>
  );
}
