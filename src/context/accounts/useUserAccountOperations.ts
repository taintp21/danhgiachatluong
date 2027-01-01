import { useCallback } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { apiCreateUser, apiUpdateUser } from '../../utils/apiClient';
import type {
  RoleType,
  SystemLogCategory,
  SystemLogEntry,
  SystemUser,
} from '../../types/emulation';
import {
  buildUserActiveTogglePlan,
  buildUserCreationPlan,
  buildUserUpdatePlan,
} from './appDataUserAccounts';
import { buildCurrentProfileUpdate } from './appDataProfile';

type AppendAccountLog = (entry: {
  category: SystemLogCategory;
  action: string;
  target: string;
  detail: string;
}) => SystemLogEntry;

interface UseUserAccountOperationsInput {
  users: SystemUser[];
  setUsers: Dispatch<SetStateAction<SystemUser[]>>;
  orgUnits: string[];
  role: RoleType;
  setRoleState: Dispatch<SetStateAction<RoleType>>;
  currentUser: SystemUser | undefined;
  loggedInUsername: string;
  setLoggedInUsername: Dispatch<SetStateAction<string>>;
  isSuperAdmin: boolean;
  appendSystemLog: AppendAccountLog;
  canSyncApi: () => boolean;
  showToast: (message: string, tone?: 'info' | 'success' | 'error') => void;
  triggerCrudLoading: (label: string) => void;
}

/** Owns account administration and current-profile update workflows. */
export function useUserAccountOperations({
  users,
  setUsers,
  orgUnits,
  role,
  setRoleState,
  currentUser,
  loggedInUsername,
  setLoggedInUsername,
  isSuperAdmin,
  appendSystemLog,
  canSyncApi,
  showToast,
  triggerCrudLoading,
}: UseUserAccountOperationsInput) {
  const addUser = useCallback(
    (user: Omit<SystemUser, 'id' | 'roleKey'>) => {
      if (role !== 'reviewer') {
        return { ok: false, error: 'Chỉ Quản lý hệ thống mới có quyền thực hiện thao tác này.' };
      }
      const plan = buildUserCreationPlan(user, users, orgUnits, `usr-${Date.now()}`);
      if (!plan.ok) return { ok: false, error: plan.error };
      const { createdUser, cleanName, cleanUsername, cleanScope } = plan;
      triggerCrudLoading('Đang tạo tài khoản...');
      setUsers((prev) => [createdUser, ...prev]);
      const sysLog = appendSystemLog({
        category: 'Tài khoản',
        action: 'Tạo tài khoản mới',
        target: `${cleanName} (${cleanUsername})`,
        detail: `Vai trò: ${user.role === 'Quản lý hệ thống' ? 'Quản lý hệ thống' : 'Người chấm'} · Đơn vị: ${cleanScope}`,
      });
      if (canSyncApi()) apiCreateUser(createdUser, sysLog).catch(() => {});
      return { ok: true };
    },
    [role, users, orgUnits, appendSystemLog, canSyncApi, triggerCrudLoading, setUsers]
  );

  const updateUser = useCallback(
    (id: string, updates: Partial<Omit<SystemUser, 'id' | 'roleKey'>>) => {
      if (role !== 'reviewer') {
        return { ok: false, error: 'Chỉ Quản lý hệ thống mới có quyền thực hiện thao tác này.' };
      }
      const target = users.find((u) => u.id === id);
      if (!target) return { ok: false, error: 'Không tìm thấy tài khoản cần cập nhật.' };

      const plan = buildUserUpdatePlan({
        id,
        target,
        updates,
        users,
        orgUnits,
        currentUser,
        loggedInUsername,
        isSuperAdmin,
      });
      if (!plan.ok) return { ok: false, error: plan.error };
      const {
        updatedUserRecord,
        cleanUsername,
        cleanName,
        cleanScope,
        nextRole,
        nextRoleKey,
        isEditingSelf,
      } = plan;

      triggerCrudLoading('Đang cập nhật tài khoản...');
      setUsers((prev) => prev.map((u) => (u.id === id ? updatedUserRecord : u)));

      if (isEditingSelf) {
        if (cleanUsername !== loggedInUsername) setLoggedInUsername(cleanUsername);
        if (nextRoleKey !== role) setRoleState(nextRoleKey);
      }

      const sysLog = appendSystemLog({
        category: 'Tài khoản',
        action: 'Cập nhật tài khoản',
        target: `${cleanName} (${cleanUsername})`,
        detail: `Vai trò: ${nextRole === 'Quản lý hệ thống' ? 'Quản lý hệ thống' : 'Người chấm'} · Đơn vị: ${cleanScope || target.scope}${
          updates.password !== undefined ? ' · Đã cập nhật mật khẩu' : ''
        }`,
      });
      if (canSyncApi()) apiUpdateUser(updatedUserRecord, sysLog).catch(() => {});
      return { ok: true };
    },
    [
      role,
      isSuperAdmin,
      users,
      orgUnits,
      currentUser,
      loggedInUsername,
      appendSystemLog,
      canSyncApi,
      triggerCrudLoading,
      setUsers,
      setLoggedInUsername,
      setRoleState,
    ]
  );

  const toggleUserActive = useCallback(
    (id: string) => {
      if (role !== 'reviewer') return;
      const target = users.find((u) => u.id === id);
      if (!target) return;
      const plan = buildUserActiveTogglePlan(target, currentUser, loggedInUsername);
      if (!plan.ok) {
        showToast(plan.error, 'error');
        return;
      }
      const { updatedUserRecord, action, detail } = plan;
      triggerCrudLoading('Đang cập nhật trạng thái tài khoản...');
      setUsers((prev) => prev.map((u) => (u.id === id ? updatedUserRecord : u)));
      const sysLog = appendSystemLog({
        category: 'Tài khoản',
        action,
        target: `${target.name} (${target.username})`,
        detail,
      });
      if (canSyncApi()) apiUpdateUser(updatedUserRecord, sysLog).catch(() => {});
    },
    [
      role,
      users,
      currentUser,
      loggedInUsername,
      appendSystemLog,
      showToast,
      canSyncApi,
      triggerCrudLoading,
      setUsers,
    ]
  );

  const updateCurrentProfile = useCallback(
    (updates: { username: string; name: string; scope: string; avatarUrl?: string }) => {
      const plan = buildCurrentProfileUpdate(currentUser, updates);
      if (!plan.ok) return { ok: false, error: plan.error };
      const { updatedProfileUser, lockedUsername, lockedScope, avatarChanged } = plan;
      triggerCrudLoading('Đang lưu hồ sơ...');
      setUsers((prev) => prev.map((u) => (u.id === currentUser?.id ? updatedProfileUser : u)));
      const sysLog = appendSystemLog({
        category: 'Tài khoản',
        action: 'Cập nhật tài khoản',
        target: `${updatedProfileUser.name} (${lockedUsername})`,
        detail: `Đơn vị: ${lockedScope}${avatarChanged ? (updates.avatarUrl ? ' · Đã cập nhật ảnh đại diện' : ' · Đã xóa ảnh đại diện') : ''}`,
      });
      if (canSyncApi()) apiUpdateUser(updatedProfileUser, sysLog).catch(() => {});
      return { ok: true };
    },
    [currentUser, appendSystemLog, canSyncApi, triggerCrudLoading, setUsers]
  );

  return { addUser, updateUser, toggleUserActive, updateCurrentProfile };
}
