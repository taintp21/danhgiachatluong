import { useCallback } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import type { BackendStatePayload } from '../../utils/apiClient';
import {
  apiCreateSubject,
  apiDeleteSubject,
  apiDeleteSubjects,
  apiUpdateSubject,
  fetchBootstrapState,
} from '../../utils/apiClient';
import type {
  AuditLogEntry,
  ScoreEntry,
  SubjectRecord,
  SystemLogCategory,
  SystemLogEntry,
} from '../../types/emulation';
import {
  buildArchivedSubject,
  buildTransferredSubject,
  buildUpdatedSubject,
  createSubjectRecordWithHistory,
  formatNewSubjectRecord,
  formatSubjectUpdates,
} from './appDataSubjects';
import { buildSubjectDeletionPlan } from './appDataSubjectDeletion';
import { capitalizeSentence } from '../../utils/textFormat';
import { getTodayVN } from '../appDataFormatters';

type AppendSubjectLog = (entry: {
  category: SystemLogCategory;
  action: string;
  target: string;
  detail: string;
}) => SystemLogEntry;

interface UseSubjectOperationsInput {
  subjects: SubjectRecord[];
  setSubjects: Dispatch<SetStateAction<SubjectRecord[]>>;
  setScores: Dispatch<SetStateAction<ScoreEntry[]>>;
  setAuditLogs: Dispatch<SetStateAction<AuditLogEntry[]>>;
  isAdmin: boolean;
  appendSystemLog: AppendSubjectLog;
  canSyncApi: () => boolean;
  showToast: (message: string, tone?: 'info' | 'success' | 'error') => void;
  triggerCrudLoading: (label: string) => void;
  applyBackendState: (data: BackendStatePayload) => void;
}

/** Owns personnel CRUD orchestration while the provider remains responsible for shared state. */
export function useSubjectOperations({
  subjects,
  setSubjects,
  setScores,
  setAuditLogs,
  isAdmin,
  appendSystemLog,
  canSyncApi,
  showToast,
  triggerCrudLoading,
  applyBackendState,
}: UseSubjectOperationsInput) {
  const addSubject = useCallback(
    async (
      record: Omit<SubjectRecord, 'id' | 'changes'>,
      options?: { suppressLoading?: boolean }
    ) => {
      const incomingDisplayCode = (record.militaryCode ?? '').trim();
      if (
        incomingDisplayCode &&
        subjects.some(
          (s) =>
            (s.militaryCode ?? '').trim().toLocaleLowerCase('vi') ===
            incomingDisplayCode.toLocaleLowerCase('vi')
        )
      )
        return { ok: false, error: 'Hồ sơ quân nhân đã tồn tại trong hệ thống.' };
      if (!canSyncApi())
        return { ok: false, error: 'Chưa kết nối được cơ sở dữ liệu. Vui lòng thử lại.' };
      const formattedRecord = formatNewSubjectRecord(record);
      const newRecord = createSubjectRecordWithHistory(formattedRecord);
      if (!options?.suppressLoading) triggerCrudLoading('Đang lưu hồ sơ quân nhân...');
      try {
        const sysLog = appendSystemLog({
          category: 'Quân nhân',
          action: 'Thêm mới quân nhân',
          target: formattedRecord.subjectCode
            ? `${formattedRecord.name} (${formattedRecord.subjectCode})`
            : formattedRecord.name,
          detail: `Đơn vị: ${formattedRecord.group} · Trạng thái: ${formattedRecord.status}`,
        });
        const createdSubject = await apiCreateSubject(newRecord, sysLog);
        setSubjects((prev) => [createdSubject, ...prev]);
        return { ok: true };
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : 'Không thể lưu hồ sơ quân nhân vào cơ sở dữ liệu.';
        showToast(message, 'error');
        return { ok: false, error: message };
      }
    },
    [subjects, appendSystemLog, canSyncApi, showToast, triggerCrudLoading, setSubjects]
  );

  const updateSubject = useCallback(
    (id: string, partial: Partial<SubjectRecord>) => {
      const target = subjects.find((s) => s.id === id);
      const formattedPartial = formatSubjectUpdates(partial);
      const updatedTarget = buildUpdatedSubject(target, formattedPartial, getTodayVN());
      triggerCrudLoading('Đang cập nhật hồ sơ quân nhân...');
      setSubjects((prev) =>
        prev.map((item) => (item.id === id && updatedTarget ? updatedTarget : item))
      );
      if (target && updatedTarget) {
        const nextGroup = formattedPartial.group ?? target.group;
        const nextStatus = formattedPartial.status ?? target.status;
        const sysLog = appendSystemLog({
          category: 'Quân nhân',
          action: 'Cập nhật hồ sơ quân nhân',
          target: formattedPartial.name ?? target.name,
          detail: `(${target.group}, ${target.status}) → (${nextGroup}, ${nextStatus})`,
        });
        if (canSyncApi()) {
          apiUpdateSubject(updatedTarget, sysLog).catch(() => {});
        }
      }
    },
    [subjects, appendSystemLog, canSyncApi, triggerCrudLoading, setSubjects]
  );

  const transferSubject = useCallback(
    (id: string, dateVN: string, dest: string, reason: string) => {
      const target = subjects.find((s) => s.id === id);
      const cleanReason = capitalizeSentence(reason);
      const updatedTarget = buildTransferredSubject(target, dateVN, dest, cleanReason);
      triggerCrudLoading('Đang điều chuyển quân nhân...');
      setSubjects((prev) =>
        prev.map((item) => (item.id === id && updatedTarget ? updatedTarget : item))
      );
      if (target && updatedTarget) {
        const sysLog = appendSystemLog({
          category: 'Quân nhân',
          action: 'Điều chuyển quân nhân',
          target: target.name,
          detail:
            dest === '__EXTERNAL__'
              ? `Chuyển công tác ra ngoài hệ thống (${cleanReason})`
              : `Điều chuyển ${target.group} → ${dest} (${cleanReason})`,
        });
        if (canSyncApi()) {
          apiUpdateSubject(updatedTarget, sysLog).catch(() => {});
        }
      }
    },
    [subjects, appendSystemLog, canSyncApi, triggerCrudLoading, setSubjects]
  );

  const archiveSubject = useCallback(
    (id: string) => {
      const target = subjects.find((s) => s.id === id);
      const updatedTarget = buildArchivedSubject(target, getTodayVN());
      triggerCrudLoading('Đang cập nhật hồ sơ quân nhân...');
      setSubjects((prev) =>
        prev.map((item) => (item.id === id && updatedTarget ? updatedTarget : item))
      );
      if (target && updatedTarget) {
        const sysLog = appendSystemLog({
          category: 'Quân nhân',
          action: 'Ngừng quản lý quân nhân',
          target: target.name,
          detail: `Chuyển trạng thái từ ${target.status} sang Ngừng quản lý`,
        });
        if (canSyncApi()) {
          apiUpdateSubject(updatedTarget, sysLog).catch(() => {});
        }
      }
    },
    [subjects, appendSystemLog, canSyncApi, triggerCrudLoading, setSubjects]
  );

  const deleteSubject = useCallback(
    async (id: string): Promise<{ ok: boolean; error?: string }> => {
      if (!isAdmin)
        return { ok: false, error: 'Chỉ Quản lý hệ thống mới có quyền xóa hồ sơ quân nhân.' };
      const plan = buildSubjectDeletionPlan(subjects, [id], 'single');
      if (!plan.ok) return { ok: false, error: plan.error };
      const [target] = plan.targets;
      const sysLog = appendSystemLog({
        category: 'Quân nhân',
        action: 'Xóa hồ sơ quân nhân',
        target: target.name,
        detail: 'Đã xóa hồ sơ quân nhân cùng dữ liệu chấm điểm và lịch sử điểm liên quan.',
      });
      try {
        if (canSyncApi()) await apiDeleteSubject(id, sysLog);
        setSubjects((prev) => prev.filter((subject) => subject.id !== id));
        setScores((prev) => prev.filter((score) => score.subjectId !== id));
        setAuditLogs((prev) => prev.filter((entry) => entry.subjectId !== id));
        return { ok: true };
      } catch (error) {
        const message =
          error instanceof Error ? error.message : 'Không thể xóa hồ sơ trên máy chủ.';
        showToast(message, 'error');
        if (canSyncApi())
          fetchBootstrapState()
            .then(applyBackendState)
            .catch(() => undefined);
        return { ok: false, error: message };
      }
    },
    [
      isAdmin,
      subjects,
      appendSystemLog,
      canSyncApi,
      showToast,
      applyBackendState,
      setSubjects,
      setScores,
      setAuditLogs,
    ]
  );

  const deleteSubjects = useCallback(
    async (ids: string[]): Promise<{ ok: boolean; error?: string }> => {
      if (!isAdmin)
        return { ok: false, error: 'Chỉ Quản lý hệ thống mới có quyền xóa hồ sơ quân nhân.' };
      const plan = buildSubjectDeletionPlan(subjects, ids, 'bulk');
      if (!plan.ok) return { ok: false, error: plan.error };
      const { ids: uniqueIds, targets } = plan;
      const systemLogs = targets.map((target) =>
        appendSystemLog({
          category: 'Quân nhân',
          action: 'Xóa hồ sơ quân nhân',
          target: target.name,
          detail:
            'Đã xóa hồ sơ quân nhân cùng dữ liệu chấm điểm và lịch sử điểm liên quan trong thao tác xóa hàng loạt.',
        })
      );
      try {
        if (canSyncApi()) await apiDeleteSubjects(uniqueIds, systemLogs);
        const deleted = new Set(uniqueIds);
        setSubjects((prev) => prev.filter((subject) => !deleted.has(subject.id)));
        setScores((prev) => prev.filter((score) => !deleted.has(score.subjectId)));
        setAuditLogs((prev) => prev.filter((entry) => !deleted.has(entry.subjectId)));
        return { ok: true };
      } catch (error) {
        const message =
          error instanceof Error ? error.message : 'Không thể xóa các hồ sơ trên máy chủ.';
        showToast(message, 'error');
        if (canSyncApi())
          fetchBootstrapState()
            .then(applyBackendState)
            .catch(() => undefined);
        return { ok: false, error: message };
      }
    },
    [
      isAdmin,
      subjects,
      appendSystemLog,
      canSyncApi,
      showToast,
      applyBackendState,
      setSubjects,
      setScores,
      setAuditLogs,
    ]
  );

  return {
    addSubject,
    updateSubject,
    transferSubject,
    archiveSubject,
    deleteSubject,
    deleteSubjects,
  };
}
