import { MAIN_ADMIN_SCOPE, SUPER_ADMIN_USER, SYSTEM_ADMIN_SCOPE } from '../../data/initialData';
import type { RoleType, SystemUser } from '../../types/emulation';
import { formatUserScopes, parseUserScopes } from '../../utils/scopeUtils';
import {
  capitalizePersonName,
  normalizeUsername,
  validateFullName,
  validateUsername,
} from '../../utils/textFormat';

type UserUpdateInput = Partial<Omit<SystemUser, 'id' | 'roleKey'>>;

export interface UserUpdatePlanInput {
  id: string;
  target: SystemUser;
  updates: UserUpdateInput;
  users: SystemUser[];
  orgUnits: string[];
  currentUser: SystemUser | undefined;
  loggedInUsername: string;
  isSuperAdmin: boolean;
}

export type UserUpdatePlan =
  | { ok: false; error: string }
  | {
      ok: true;
      updatedUserRecord: SystemUser;
      cleanUsername: string;
      cleanName: string;
      cleanScope: string;
      nextRole: SystemUser['role'];
      nextRoleKey: RoleType;
      isEditingSelf: boolean;
    };

export function buildUserUpdatePlan(input: UserUpdatePlanInput): UserUpdatePlan {
  const {
    id,
    target,
    updates,
    users,
    orgUnits,
    currentUser,
    loggedInUsername,
    isSuperAdmin,
  } = input;

  const targetIsMainAdmin = Boolean(
    target.id === 'usr-admin' ||
      target.username.trim().toLowerCase() === 'admin' ||
      target.scope === MAIN_ADMIN_SCOPE,
  );
  const isSelfAccount = Boolean(
    (currentUser && target.id === currentUser.id) ||
      target.username.trim().toLowerCase() === loggedInUsername.trim().toLowerCase(),
  );
  if (targetIsMainAdmin && !isSelfAccount) {
    return { ok: false, error: 'Tài khoản Toàn hệ thống chỉ cho phép chính chủ chỉnh sửa.' };
  }

  const targetIsSuperAdmin = Boolean(
    target.isSuperAdmin || target.id === SUPER_ADMIN_USER.id,
  );
  if (targetIsSuperAdmin && !isSuperAdmin) {
    return { ok: false, error: 'Chỉ Quản lý hệ thống mới có quyền chỉnh sửa tài khoản này.' };
  }

  const usernameError = validateUsername(
    updates.username !== undefined ? updates.username : target.username,
  );
  const cleanUsername =
    updates.username !== undefined ? normalizeUsername(updates.username) : target.username;
  if (usernameError) return { ok: false, error: usernameError };
  if (
    users.some(
      (user) => user.id !== id && user.username.toLowerCase() === cleanUsername.toLowerCase(),
    )
  ) {
    return { ok: false, error: `Tên đăng nhập ${cleanUsername} đã tồn tại.` };
  }

  if (updates.password !== undefined && updates.password.length < 6) {
    return { ok: false, error: 'Mật khẩu mới phải có ít nhất 6 ký tự.' };
  }

  const rawUpdateName = updates.name?.trim();
  const cleanName =
    updates.name !== undefined
      ? targetIsSuperAdmin && rawUpdateName?.toLowerCase() === 'quản trị'
        ? 'Quản trị'
        : capitalizePersonName(updates.name)
      : target.name;
  const nameError = validateFullName(cleanName);
  if (nameError) return { ok: false, error: nameError };

  const nextRole: SystemUser['role'] = targetIsSuperAdmin
    ? 'Quản lý hệ thống'
    : (updates.role ?? target.role);
  const nextRoleKey: RoleType = nextRole === 'Quản lý hệ thống' ? 'reviewer' : 'officer';
  const rawScope = updates.scope !== undefined ? updates.scope : target.scope;
  const parsedScopes = parseUserScopes(rawScope)
    .map(
      (part) =>
        orgUnits.find((unit) => unit === part) ??
        orgUnits.find((unit) => unit.toLowerCase() === part.toLowerCase()),
    )
    .filter((unit): unit is string => Boolean(unit));
  const existingScopes = parseUserScopes(target.scope).filter((unit) => orgUnits.includes(unit));
  const isTargetMainAdmin =
    target.id === 'usr-admin' || target.username.trim().toLowerCase() === 'admin';
  const cleanScope = isTargetMainAdmin
    ? MAIN_ADMIN_SCOPE
    : targetIsSuperAdmin || nextRoleKey === 'reviewer'
      ? SYSTEM_ADMIN_SCOPE
      : parsedScopes.length > 0
        ? formatUserScopes(parsedScopes)
        : existingScopes.length > 0
          ? formatUserScopes(existingScopes)
          : (orgUnits[0] ?? MAIN_ADMIN_SCOPE);

  if (targetIsSuperAdmin && updates.active === false) {
    return { ok: false, error: 'Không thể vô hiệu hóa tài khoản Quản lý hệ thống.' };
  }
  if (
    updates.active === false &&
    ((currentUser && id === currentUser.id) || target.username === loggedInUsername)
  ) {
    return { ok: false, error: 'Không thể tự vô hiệu hóa tài khoản đang đăng nhập.' };
  }

  const updatedUserRecord: SystemUser = {
    ...target,
    ...updates,
    username: cleanUsername,
    name: cleanName,
    scope: cleanScope || target.scope,
    role: nextRole,
    roleKey: nextRoleKey,
    active: targetIsSuperAdmin ? true : (updates.active ?? target.active),
    isSuperAdmin: targetIsSuperAdmin ? true : target.isSuperAdmin,
    password: updates.password !== undefined ? updates.password : target.password,
  };
  const isEditingSelf = Boolean(
    (currentUser && id === currentUser.id) ||
      target.username.toLowerCase() === loggedInUsername.toLowerCase(),
  );

  return {
    ok: true,
    updatedUserRecord,
    cleanUsername,
    cleanName,
    cleanScope,
    nextRole,
    nextRoleKey,
    isEditingSelf,
  };
}


export type UserCreationInput = Omit<SystemUser, 'id' | 'roleKey'>;

export type UserCreationPlan =
  | { ok: false; error: string }
  | {
      ok: true;
      createdUser: SystemUser;
      cleanName: string;
      cleanUsername: string;
      cleanScope: string;
    };

export function buildUserCreationPlan(
  user: UserCreationInput,
  users: SystemUser[],
  orgUnits: string[],
  id: string,
): UserCreationPlan {
  const usernameError = validateUsername(user.username);
  const cleanUsername = normalizeUsername(user.username);
  if (usernameError) return { ok: false, error: usernameError };
  const nameError = validateFullName(user.name);
  if (nameError) return { ok: false, error: nameError };
  if (!user.password || user.password.length < 6) {
    return { ok: false, error: 'Mật khẩu phải có ít nhất 6 ký tự.' };
  }
  if (users.some((existing) => existing.username.toLowerCase() === cleanUsername.toLowerCase())) {
    return { ok: false, error: `Tên đăng nhập ${cleanUsername} đã tồn tại.` };
  }

  const cleanName = capitalizePersonName(user.name);
  const roleKey: RoleType = user.role === 'Quản lý hệ thống' ? 'reviewer' : 'officer';
  const parsedUnits = parseUserScopes(user.scope)
    .map(
      (part) =>
        orgUnits.find((unit) => unit === part) ??
        orgUnits.find((unit) => unit.toLowerCase() === part.toLowerCase()),
    )
    .filter((unit): unit is string => Boolean(unit));
  const cleanScope =
    roleKey === 'reviewer'
      ? SYSTEM_ADMIN_SCOPE
      : parsedUnits.length > 0
        ? formatUserScopes(parsedUnits)
        : (orgUnits[0] ?? MAIN_ADMIN_SCOPE);
  const createdUser: SystemUser = {
    ...user,
    name: cleanName,
    scope: cleanScope,
    username: cleanUsername,
    password: user.password,
    id,
    roleKey,
  };
  return { ok: true, createdUser, cleanName, cleanUsername, cleanScope };
}


export type UserActiveTogglePlan =
  | { ok: false; error: string }
  | {
      ok: true;
      updatedUserRecord: SystemUser;
      action: string;
      detail: string;
    };

/** Enforce protected-account and self-disable rules before changing account activity. */
export function buildUserActiveTogglePlan(
  target: SystemUser,
  currentUser: SystemUser | undefined,
  loggedInUsername: string,
): UserActiveTogglePlan {
  if (target.isSuperAdmin || target.id === SUPER_ADMIN_USER.id) {
    return { ok: false, error: 'Không thể vô hiệu hóa tài khoản Quản lý hệ thống.' };
  }
  if (
    target.active &&
    ((currentUser && target.id === currentUser.id) || target.username === loggedInUsername)
  ) {
    return { ok: false, error: 'Không thể tự vô hiệu hóa tài khoản đang đăng nhập.' };
  }

  return {
    ok: true,
    updatedUserRecord: { ...target, active: !target.active },
    action: target.active ? 'Khóa tài khoản' : 'Kích hoạt tài khoản',
    detail: `Chuyển trạng thái sang ${target.active ? 'Tạm khóa' : 'Hoạt động'}`,
  };
}
