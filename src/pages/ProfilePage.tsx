import React, { useEffect, useRef, useState } from 'react';
import { Camera, CheckCircle2, Save, ShieldCheck, Trash2, XCircle } from 'lucide-react';
import { Layout } from '../components/Layout';
import { UnsavedChangesPrompt, useUnsavedChangesPrompt } from '../components/UnsavedChangesPrompt';
import { getRouteLabel, useAppData } from '../context/AppDataContext';
import { MAIN_ADMIN_SCOPE, SYSTEM_ADMIN_SCOPE } from '../data/initialData';
import { formatUserScopes, parseUserScopes } from '../utils/scopeUtils';

const MAX_AVATAR_BYTES = 2 * 1024 * 1024; // 2MB

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return (name.trim().slice(0, 2) || 'ND').toUpperCase();
}

export function ProfilePage() {
  const {
    currentUser,
    currentUserName,
    currentUserRoleLabel,
    orgUnits,
    previousRoute,
    goBack,
    updateCurrentProfile,
    showToast,
  } = useAppData();

  const isMainAdminAccount =
    currentUser?.id === 'usr-admin' ||
    currentUser?.username.trim().toLowerCase() === 'admin';
  const isSystemAdminAccount =
    currentUser?.roleKey === 'reviewer' || currentUser?.role === 'Quản lý hệ thống';

  const resolvedCurrentScope = isMainAdminAccount
    ? MAIN_ADMIN_SCOPE
    : isSystemAdminAccount
      ? SYSTEM_ADMIN_SCOPE
      : (() => {
          const valid = parseUserScopes(currentUser?.scope).filter((u) => orgUnits.includes(u));
          return valid.length > 0 ? formatUserScopes(valid) : (orgUnits[0] ?? MAIN_ADMIN_SCOPE);
        })();

  const currentUsername = currentUser?.username ?? '';
  const [name, setName] = useState(currentUser?.name ?? currentUserName);
  const [avatarUrl, setAvatarUrl] = useState(currentUser?.avatarUrl ?? '');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setName(currentUser?.name ?? currentUserName);
    setAvatarUrl(currentUser?.avatarUrl ?? '');
  }, [currentUser?.id, currentUser?.name, currentUser?.avatarUrl, currentUserName]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showToast('Vui lòng chọn tệp hình ảnh hợp lệ (JPG, PNG, WebP...).', 'error');
      return;
    }

    if (file.size > MAX_AVATAR_BYTES) {
      showToast('Dung lượng ảnh tối đa là 2MB. Vui lòng chọn ảnh nhỏ hơn.', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAvatarUrl(reader.result);
      }
    };
    reader.onerror = () => {
      showToast('Không thể đọc tệp hình ảnh đã chọn.', 'error');
    };
    reader.readAsDataURL(file);
  };

  const initialName = currentUser?.name ?? currentUserName;
  const initialAvatarUrl = currentUser?.avatarUrl ?? '';

  const hasChanges = name !== initialName || avatarUrl !== initialAvatarUrl;
  const unsavedPrompt = useUnsavedChangesPrompt(hasChanges);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasChanges) return;
    const res = updateCurrentProfile({
      name,
      username: currentUsername,
      scope: resolvedCurrentScope,
      avatarUrl,
    });
    if (!res.ok) {
      showToast(res.error || 'Không thể cập nhật hồ sơ cá nhân.', 'error');
      return;
    }
    showToast('Đã cập nhật hồ sơ cá nhân thành công.');
  };

  const previewInitials = getInitials(name || currentUserName);
  const backTarget = previousRoute ?? 'dashboard';
  const isActive = currentUser?.active !== false;

  return (
    <Layout
      title="Hồ sơ cá nhân"
      subtitle={currentUserRoleLabel}
      backAction={{
        label: `Quay lại ${getRouteLabel(backTarget)}`,
        onClick: () => goBack('dashboard'),
      }}
      maxWidthClass="max-w-5xl"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Avatar & Account Overview Card */}
        <section className="lg:col-span-4 bg-surface-container-lowest border border-outline-variant rounded-xl p-5 sm:p-6 flex flex-col items-center text-center gap-4">
          <div className="relative">
            <div className="w-28 h-28 rounded-2xl bg-primary/10 text-primary border border-outline-variant flex items-center justify-center font-title text-[32px] font-bold overflow-hidden">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={name || currentUserName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span>{previewInitials}</span>
              )}
            </div>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Thay đổi ảnh đại diện"
              aria-label="Thay đổi ảnh đại diện"
              className="absolute -bottom-1.5 -right-1.5 w-9 h-9 rounded-lg bg-primary text-on-primary border-2 border-surface-container-lowest flex items-center justify-center hover:opacity-90 transition-opacity shadow-sm"
            >
              <Camera className="w-4 h-4" />
            </button>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />

          <div className="space-y-1 w-full min-w-0">
            <h2 className="font-title text-[18px] font-semibold text-on-surface break-words">
              {name.trim() || currentUserName}
            </h2>
            <p className="font-mono text-[13px] text-on-surface-variant break-all">
              @{currentUsername || 'taikhoan'}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 w-full pt-1">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-outline-variant bg-surface-container-low/60 hover:bg-surface-container text-on-surface font-label text-[13px] font-medium transition-colors"
            >
              <Camera className="w-4 h-4" />
              <span>{avatarUrl ? 'Đổi ảnh đại diện' : 'Chọn ảnh đại diện'}</span>
            </button>
            {avatarUrl && (
              <button
                type="button"
                onClick={() => setAvatarUrl('')}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest hover:bg-error-container/30 text-error font-label text-[13px] font-medium transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                <span>Xóa ảnh</span>
              </button>
            )}
          </div>

          <p className="font-body text-[12px] text-on-surface-variant">
            Hỗ trợ định dạng JPG, PNG, WebP với dung lượng tối đa 2MB.
          </p>

          <div className="w-full pt-4 border-t border-outline-variant flex flex-col gap-3 text-left">
            <div className="flex items-center justify-between gap-2">
              <span className="font-label text-[12.5px] text-on-surface-variant">Vai trò</span>
              <span className="inline-flex items-center gap-1.5 font-label text-[12.5px] font-semibold text-primary">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span>{currentUserRoleLabel}</span>
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-label text-[12.5px] text-on-surface-variant">Đơn vị</span>
              <span className="font-body text-[13px] font-medium text-on-surface text-right">
                {resolvedCurrentScope || 'Chưa phân công'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-label text-[12.5px] text-on-surface-variant">Trạng thái</span>
              <span
                className={`inline-flex items-center gap-1.5 font-label text-[12.5px] font-medium ${
                  isActive ? 'text-success' : 'text-on-surface-variant'
                }`}
              >
                {isActive ? (
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <XCircle className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>{isActive ? 'Đang hoạt động' : 'Tạm khóa'}</span>
              </span>
            </div>
          </div>
        </section>

        {/* Profile Edit Form Card */}
        <section className="lg:col-span-8 bg-surface-container-lowest border border-outline-variant rounded-xl p-5 sm:p-6">
          <div className="pb-4 mb-5 border-b border-outline-variant">
            <h2 className="font-title text-[16px] font-semibold text-on-surface">
              Thông tin tài khoản
            </h2>
            <p className="font-body text-[13px] text-on-surface-variant mt-0.5">
              Cập nhật họ tên và ảnh đại diện của tài khoản hiện tại.
            </p>
          </div>

          <form onSubmit={handleSave} className="flex flex-col gap-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="profile-page-name"
                  className="block font-label text-[12.5px] font-medium text-on-surface-variant mb-1.5"
                >
                  Họ và tên <span className="text-error">*</span>
                </label>
                <input
                  id="profile-page-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nhập họ và tên..."
                  className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] text-on-surface py-2 px-3.5 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-page-username"
                  className="block font-label text-[12.5px] font-medium text-on-surface-variant mb-1.5"
                >
                  Tên đăng nhập
                </label>
                <input
                  id="profile-page-username"
                  type="text"
                  value={currentUsername}
                  readOnly
                  disabled
                  className="w-full rounded-lg border border-outline-variant bg-surface-container text-on-surface-variant font-mono text-[13px] py-2 px-3.5"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="profile-page-scope"
                  className="block font-label text-[12.5px] font-medium text-on-surface-variant mb-1.5"
                >
                  Đơn vị / Phạm vi phụ trách
                </label>
                <input
                  id="profile-page-scope"
                  type="text"
                  value={resolvedCurrentScope}
                  readOnly
                  disabled
                  className="w-full rounded-lg border border-outline-variant bg-surface-container text-on-surface-variant font-body text-[13.5px] py-2 px-3.5"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-page-role"
                  className="block font-label text-[12.5px] font-medium text-on-surface-variant mb-1.5"
                >
                  Vai trò hệ thống
                </label>
                <input
                  id="profile-page-role"
                  type="text"
                  value={currentUserRoleLabel}
                  readOnly
                  disabled
                  className="w-full rounded-lg border border-outline-variant bg-surface-container text-on-surface-variant font-body text-[13.5px] py-2 px-3.5"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-outline-variant flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => goBack('dashboard')}
                className="px-4 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface font-label text-[13.5px] font-medium hover:bg-surface-container-low transition-colors"
              >
                Quay lại
              </button>
              <button
                type="submit"
                disabled={!hasChanges}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-primary text-on-primary font-label text-[13.5px] font-semibold hover:opacity-90 disabled:opacity-50 disabled:hover:opacity-50 transition-opacity"
              >
                <Save className="w-4 h-4" />
                <span>Lưu hồ sơ</span>
              </button>
            </div>
          </form>
        </section>
      </div>
      <UnsavedChangesPrompt open={unsavedPrompt.isBlocked} onStay={unsavedPrompt.stay} onLeave={unsavedPrompt.leave} />
    </Layout>
  );
}
