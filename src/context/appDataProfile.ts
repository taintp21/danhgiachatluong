import type { SystemUser } from '../types/emulation';
import { capitalizePersonName } from '../utils/textFormat';

export interface CurrentProfileUpdateInput {
  username: string;
  name: string;
  scope: string;
  avatarUrl?: string;
}

export type CurrentProfileUpdatePlan =
  | { ok: false; error: string }
  | {
      ok: true;
      updatedProfileUser: SystemUser;
      lockedUsername: string;
      lockedScope: string;
      avatarChanged: boolean;
    };

export function buildCurrentProfileUpdate(
  currentUser: SystemUser | undefined,
  updates: CurrentProfileUpdateInput,
): CurrentProfileUpdatePlan {
  if (!currentUser) {
    return { ok: false, error: 'Không tìm thấy hồ sơ người dùng hiện tại.' };
  }

  const isCurrentSuper = Boolean(
    currentUser.isSuperAdmin || currentUser.id === 'usr-super-admin',
  );
  const cleanName =
    isCurrentSuper && updates.name.trim().toLowerCase() === 'quản trị'
      ? 'Quản trị'
      : capitalizePersonName(updates.name);
  const lockedUsername = currentUser.username;
  const isMainAdmin =
    currentUser.id === 'usr-admin' || currentUser.username.trim().toLowerCase() === 'admin';
  const isAdminAccount =
    isCurrentSuper ||
    currentUser.roleKey === 'reviewer' ||
    currentUser.role === 'Quản lý hệ thống';
  const lockedScope = isMainAdmin
    ? 'Toàn đơn vị'
    : isAdminAccount
      ? 'Toàn hệ thống'
      : currentUser.scope;

  if (!cleanName) {
    return { ok: false, error: 'Vui lòng nhập họ và tên.' };
  }

  const updatedProfileUser: SystemUser = {
    ...currentUser,
    name: cleanName,
    username: lockedUsername,
    scope: lockedScope,
    avatarUrl:
      updates.avatarUrl !== undefined
        ? updates.avatarUrl || undefined
        : currentUser.avatarUrl,
  };
  const avatarChanged =
    updates.avatarUrl !== undefined &&
    (updates.avatarUrl || undefined) !== currentUser.avatarUrl;

  return {
    ok: true,
    updatedProfileUser,
    lockedUsername,
    lockedScope,
    avatarChanged,
  };
}
