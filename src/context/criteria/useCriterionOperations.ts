import { useCallback } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { INITIAL_CRITERIA } from '../../data/initialData';
import {
  apiCreateCriterion,
  apiDeleteCriterion,
  apiResetCriteria,
  apiUpdateCriterion,
} from '../../utils/apiClient';
import type { CriterionItem, SystemLogCategory, SystemLogEntry } from '../../types/emulation';
import {
  buildCriterionDeletionPlan,
  buildCriterionTogglePlan,
  buildCriterionUpdatePlan,
  formatCriterionInput,
  formatCriterionUpdates,
} from './appDataCriteria';

type AppendCriterionLog = (entry: {
  category: SystemLogCategory;
  action: string;
  target: string;
  detail: string;
}) => SystemLogEntry;

interface UseCriterionOperationsInput {
  criteria: CriterionItem[];
  setCriteria: Dispatch<SetStateAction<CriterionItem[]>>;
  canManageCriteria: boolean;
  appendSystemLog: AppendCriterionLog;
  canSyncApi: () => boolean;
  triggerCrudLoading: (label: string) => void;
}

/** Keeps criterion management workflows together and leaves shared state in the provider. */
export function useCriterionOperations({
  criteria,
  setCriteria,
  canManageCriteria,
  appendSystemLog,
  canSyncApi,
  triggerCrudLoading,
}: UseCriterionOperationsInput) {
  const addCriterion = useCallback(
    (item: Omit<CriterionItem, 'id'>) => {
      if (!canManageCriteria) return;
      const formattedItem = formatCriterionInput(item);
      const createdCriterion: CriterionItem = { ...formattedItem, id: `crit-${Date.now()}` };
      triggerCrudLoading('Đang thêm tiêu chí...');
      setCriteria((prev) => [...prev, createdCriterion]);
      const sysLog = appendSystemLog({
        category: 'Tiêu chí',
        action: 'Thêm tiêu chí mới',
        target: `${formattedItem.code} – ${formattedItem.name}`,
        detail: `Nhóm: ${formattedItem.cat} · Điểm tối đa: ${formattedItem.max}`,
      });
      if (canSyncApi()) apiCreateCriterion(createdCriterion, sysLog).catch(() => {});
    },
    [canManageCriteria, appendSystemLog, canSyncApi, triggerCrudLoading, setCriteria],
  );

  const updateCriterion = useCallback(
    (id: string, updates: Partial<Omit<CriterionItem, 'id'>>) => {
      if (!canManageCriteria) return;
      const formattedUpdates = formatCriterionUpdates(updates);
      const updatePlan = buildCriterionUpdatePlan(criteria, id, formattedUpdates);
      triggerCrudLoading('Đang cập nhật tiêu chí...');
      const { target, updatedMain, affectedChildren } = updatePlan;
      setCriteria(updatePlan.nextCriteria);
      if (target && updatedMain) {
        const sysLog = appendSystemLog({
          category: 'Tiêu chí',
          action: 'Cập nhật tiêu chí',
          target: `${formattedUpdates.code ?? target.code} – ${formattedUpdates.name ?? target.name}`,
          detail: `Điểm tối đa: ${formattedUpdates.max ?? target.max} · Nhóm: ${formattedUpdates.cat ?? target.cat}`,
        });
        if (canSyncApi()) {
          apiUpdateCriterion(updatedMain, sysLog).catch(() => {});
          for (const child of affectedChildren) apiUpdateCriterion(child).catch(() => {});
        }
      }
    },
    [canManageCriteria, criteria, appendSystemLog, canSyncApi, triggerCrudLoading, setCriteria],
  );

  const toggleCriterion = useCallback(
    (id: string) => {
      if (!canManageCriteria) return;
      const plan = buildCriterionTogglePlan(criteria, id);
      const { target, toggledTarget } = plan;
      triggerCrudLoading('Đang cập nhật tiêu chí...');
      setCriteria(plan.nextCriteria);
      if (target && toggledTarget) {
        const sysLog = appendSystemLog({
          category: 'Tiêu chí',
          action: target.active ? 'Ẩn tiêu chí' : 'Hiện tiêu chí',
          target: `${target.code} – ${target.name}`,
          detail: `Chuyển trạng thái sang ${target.active ? 'Đang ẩn' : 'Đang hiện'}`,
        });
        if (canSyncApi()) apiUpdateCriterion(toggledTarget, sysLog).catch(() => {});
      }
    },
    [canManageCriteria, criteria, appendSystemLog, canSyncApi, triggerCrudLoading, setCriteria],
  );

  const deleteCriterion = useCallback(
    (id: string) => {
      if (!canManageCriteria) return;
      const plan = buildCriterionDeletionPlan(criteria, id);
      const { target } = plan;
      triggerCrudLoading('Đang xóa tiêu chí...');
      setCriteria(plan.nextCriteria);
      if (target) {
        const sysLog = appendSystemLog({
          category: 'Tiêu chí',
          action: 'Xóa tiêu chí',
          target: `${target.code} – ${target.name}`,
          detail: `Nhóm: ${target.cat} · Điểm tối đa: ${target.max}`,
        });
        if (canSyncApi()) apiDeleteCriterion(id, sysLog).catch(() => {});
      } else if (canSyncApi()) {
        apiDeleteCriterion(id).catch(() => {});
      }
    },
    [canManageCriteria, criteria, appendSystemLog, canSyncApi, triggerCrudLoading, setCriteria],
  );

  const resetDefaultCriteria = useCallback(() => {
    if (!canManageCriteria) return;
    triggerCrudLoading('Đang khôi phục tiêu chí...');
    setCriteria(INITIAL_CRITERIA);
    const sysLog = appendSystemLog({
      category: 'Tiêu chí',
      action: 'Khôi phục tiêu chí mặc định',
      target: 'Bộ tiêu chí chấm điểm',
      detail: `Đưa toàn bộ danh mục (${INITIAL_CRITERIA.length} tiêu chí) về cấu hình mặc định`,
    });
    if (canSyncApi()) apiResetCriteria(INITIAL_CRITERIA, sysLog).catch(() => {});
  }, [canManageCriteria, appendSystemLog, canSyncApi, triggerCrudLoading, setCriteria]);

  return { addCriterion, updateCriterion, toggleCriterion, deleteCriterion, resetDefaultCriteria };
}
