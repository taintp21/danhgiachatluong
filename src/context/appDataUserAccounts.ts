import { MAIN_ADMIN_SCOPE, SYSTEM_ADMIN_SCOPE } from '../data/initialData';
import type { RoleType, SystemUser } from '../types/emulation';
import { formatUserScopes, parseUserScopes } from '../utils/scopeUtils';
import {
  capitalizePersonName,
  normalizeUsername,
  validateFullName,
  validateUsername,
} from '../utils/textFormat';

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
