import { useCallback } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { apiCreateOrgUnit, apiDeleteOrgUnit, apiRenameOrgUnit } from '../../utils/apiClient';
import type {
  RoleType,
  SubjectRecord,
  SystemLogCategory,
  SystemLogEntry,
  SystemUser,
} from '../../types/emulation';
import {
  buildOrgUnitCreationPlan,
  buildOrgUnitDeletionPlan,
  buildOrgUnitRenamePlan,
} from './appDataOrgUnits';

type AppendOrgUnitLog = (entry: {
  category: SystemLogCategory;
  action: string;
  target: string;
  detail: string;
}) => SystemLogEntry;

interface UseOrgUnitOperationsInput {
  orgUnits: string[];
  setOrgUnits: Dispatch<SetStateAction<string[]>>;
  users: SystemUser[];
  setUsers: Dispatch<SetStateAction<SystemUser[]>>;
  subjects: SubjectRecord[];
  setSubjects: Dispatch<SetStateAction<SubjectRecord[]>>;
  role: RoleType;
  appendSystemLog: AppendOrgUnitLog;
  canSyncApi: () => boolean;
  triggerCrudLoading: (label: string) => void;
}

/** Keeps organization hierarchy changes and their account/personnel scope updates together. */
export function useOrgUnitOperations({
  orgUnits,
  setOrgUnits,
  users,
  setUsers,
  subjects,
  setSubjects,
  role,
  appendSystemLog,
  canSyncApi,
  triggerCrudLoading,
}: UseOrgUnitOperationsInput) {
  const addOrgUnit = useCallback(
    (name: string, parentName: string | null = null) => {
      if (role !== 'reviewer')
        return { ok: false, error: 'Chỉ Quản lý hệ thống mới có quyền thêm đơn vị.' };
      const plan = buildOrgUnitCreationPlan(orgUnits, name, parentName);
      if (!plan.ok) return { ok: false, error: plan.error };
      const { cleanName, unitKey } = plan;
      triggerCrudLoading('Đang thêm đơn vị...');
      setOrgUnits((prev) => [...prev, unitKey]);
      const sysLog = appendSystemLog({
        category: 'Hệ thống',
        action: 'Thêm đơn vị / phạm vi phụ trách',
        target: unitKey,
        detail: 'Đồng bộ với danh mục tài khoản và bộ lọc đơn vị',
      });
      if (canSyncApi()) apiCreateOrgUnit(cleanName, sysLog, parentName).catch(() => {});
      return { ok: true };
    },
    [role, orgUnits, appendSystemLog, canSyncApi, triggerCrudLoading, setOrgUnits]
  );

  const updateOrgUnit = useCallback(
    (prevName: string, nextName: string, parentName: string | null = null) => {
      if (role !== 'reviewer')
        return { ok: false, error: 'Chỉ Quản lý hệ thống mới có quyền sửa đơn vị.' };
      const plan = buildOrgUnitRenamePlan(
        orgUnits,
        users,
        subjects,
        prevName,
        nextName,
        parentName
      );
      if (!plan.ok) return { ok: false, error: plan.error };
      setOrgUnits(plan.orgUnits);
      setUsers(plan.users);
      setSubjects(plan.subjects);
      const sysLog = appendSystemLog({
        category: 'Hệ thống',
        action: 'Cập nhật đơn vị / phạm vi phụ trách',
        target: plan.nextRoot,
        detail: `${prevName} → ${plan.nextRoot}`,
      });
      if (canSyncApi())
        apiRenameOrgUnit(prevName, plan.cleanNext, sysLog, parentName).catch(() => {});
      return { ok: true };
    },
    [
      role,
      orgUnits,
      users,
      subjects,
      appendSystemLog,
      canSyncApi,
      setOrgUnits,
      setUsers,
      setSubjects,
    ]
  );

  const deleteOrgUnit = useCallback(
    (name: string, descendants: string[] = [name]) => {
      if (role !== 'reviewer')
        return { ok: false, error: 'Chỉ Quản lý hệ thống mới có quyền xóa đơn vị.' };
      triggerCrudLoading('Đang xóa đơn vị...');
      const plan = buildOrgUnitDeletionPlan(orgUnits, users, subjects, descendants);
      setOrgUnits(plan.orgUnits);
      setSubjects(plan.subjects);
      setUsers(plan.users);
      const sysLog = appendSystemLog({
        category: 'Hệ thống',
        action: 'Xóa đơn vị / phạm vi phụ trách',
        target: name,
        detail: `Xóa toàn bộ nhánh: ${descendants.join(' → ')}`,
      });
      if (canSyncApi()) apiDeleteOrgUnit(name, sysLog).catch(() => {});
      return { ok: true };
    },
    [
      role,
      orgUnits,
      users,
      subjects,
      appendSystemLog,
      canSyncApi,
      triggerCrudLoading,
      setOrgUnits,
      setUsers,
      setSubjects,
    ]
  );

  return { addOrgUnit, updateOrgUnit, deleteOrgUnit };
}
