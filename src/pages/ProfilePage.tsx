import React, { useEffect, useState } from 'react';

import { Layout } from '../components/Layout';
import { ProfileAvatarCard } from '../components/ProfileAvatarCard';
import { ProfileEditForm } from '../components/ProfileEditForm';
import { UnsavedChangesPrompt, useUnsavedChangesPrompt } from '../components/UnsavedChangesPrompt';
import { getRouteLabel, useAppData } from '../context/AppDataContext';
import { MAIN_ADMIN_SCOPE, SYSTEM_ADMIN_SCOPE } from '../data/initialData';
import { formatUserScopes, parseUserScopes } from '../utils/scopeUtils';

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
    currentUser?.id === 'usr-admin' || currentUser?.username.trim().toLowerCase() === 'admin';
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

  const displayCurrentScope = isMainAdminAccount
    ? 'Hệ thống'
    : parseUserScopes(resolvedCurrentScope)
        .map((scope) => {
          const prefix = `${SYSTEM_ADMIN_SCOPE} / `;
          return scope.startsWith(prefix) ? scope.slice(prefix.length) : scope;
        })
        .join(', ');

  const currentUsername = currentUser?.username ?? '';
  const [name, setName] = useState(currentUser?.name ?? currentUserName);
  const [avatarUrl, setAvatarUrl] = useState(currentUser?.avatarUrl ?? '');

  useEffect(() => {
    setName(currentUser?.name ?? currentUserName);
    setAvatarUrl(currentUser?.avatarUrl ?? '');
  }, [currentUser?.id, currentUser?.name, currentUser?.avatarUrl, currentUserName]);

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
      showToast(res.error || 'Không thể cập nhật tài khoản.', 'error');
      return;
    }
    showToast('Đã cập nhật tài khoản thành công.');
  };

  const backTarget = previousRoute ?? 'dashboard';
  const isActive = currentUser?.active !== false;

  return (
    <Layout
      title="Thông tin tài khoản"
      subtitle={currentUserRoleLabel}
      backAction={{
        label: `Quay lại ${getRouteLabel(backTarget)}`,
        onClick: () => goBack('dashboard'),
      }}
      maxWidthClass="max-w-5xl"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <ProfileAvatarCard
          name={name}
          currentUserName={currentUserName}
          currentUsername={currentUsername}
          currentUserRoleLabel={currentUserRoleLabel}
          resolvedCurrentScope={displayCurrentScope}
          isActive={isActive}
          avatarUrl={avatarUrl}
          onAvatarChange={setAvatarUrl}
        />

        <ProfileEditForm
          name={name}
          setName={setName}
          currentUsername={currentUsername}
          resolvedCurrentScope={displayCurrentScope}
          currentUserRoleLabel={currentUserRoleLabel}
          hasChanges={hasChanges}
          onSubmit={handleSave}
          onCancel={() => goBack('dashboard')}
        />
      </div>
      <UnsavedChangesPrompt
        open={unsavedPrompt.isBlocked}
        onStay={unsavedPrompt.stay}
        onLeave={unsavedPrompt.leave}
      />
    </Layout>
  );
}
