import { MAIN_ADMIN_SCOPE, SUPER_ADMIN_USER, SYSTEM_ADMIN_SCOPE } from '../../data/initialData';
import type { SystemUser } from '../../types/emulation';
import { userHasScope } from '../../utils/scopeUtils';

export function isAdminAccountUser(user: SystemUser): boolean {
  return Boolean(
    user.isSuperAdmin ||
      user.id === SUPER_ADMIN_USER.id ||
      user.roleKey === 'reviewer' ||
      user.role === 'Quản lý hệ thống',
  );
}

export type LocalLoginPlan =
  | { ok: false; error: string }
  | { ok: true; user: SystemUser; isAdminAccount: boolean; logUnit: string };

/** Validate the development-only local login fallback without changing application state. */
export function buildLocalLoginPlan(
  user: SystemUser | undefined,
  password: string,
  cleanUnit: string,
): LocalLoginPlan {
  if (!user || !user.password || password !== user.password) {
    return {
      ok: false,
      error: 'Đơn vị, tên đăng nhập hoặc mật khẩu không chính xác. Vui lòng thử lại.',
    };
  }

  const isAdminAccount = isAdminAccountUser(user);
  const requestedUnits = cleanUnit.split(',').map((value) => value.trim()).filter(Boolean);
  if (!isAdminAccount && requestedUnits.length === 0) {
    return { ok: false, error: 'Vui lòng chọn ít nhất một đơn vị.' };
  }
  if (
    !isAdminAccount &&
    requestedUnits.some((requested) => !userHasScope(user.scope, requested))
  ) {
    return {
      ok: false,
      error:
        'Đơn vị, tên đăng nhập hoặc mật khẩu không khớp. Vui lòng kiểm tra lại đơn vị phụ trách của tài khoản.',
    };
  }
  if (
    isAdminAccount &&
    requestedUnits.some(
      (requested) => requested !== SYSTEM_ADMIN_SCOPE && requested !== MAIN_ADMIN_SCOPE,
    )
  ) {
    return {
      ok: false,
      error:
        'Đơn vị, tên đăng nhập hoặc mật khẩu không khớp. Tài khoản quản lý hệ thống thuộc phạm vi Chỉ huy Trung đoàn / Toàn hệ thống.',
    };
  }
  if (!user.active) {
    return {
      ok: false,
      error: 'Tài khoản này đang bị tạm khóa. Vui lòng liên hệ quản trị viên.',
    };
  }

  return {
    ok: true,
    user,
    isAdminAccount,
    logUnit: isAdminAccount ? cleanUnit || SYSTEM_ADMIN_SCOPE : cleanUnit,
  };
}
