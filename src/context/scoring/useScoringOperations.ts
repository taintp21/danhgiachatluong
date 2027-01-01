import { useCallback } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { AVAILABLE_MONTHS } from '../../data/initialData';
import { apiUpdateThresholds, apiUpsertScore, fetchBootstrapState } from '../../utils/apiClient';
import type {
  AuditLogEntry,
  ClassificationResult,
  NotificationItem,
  RoleType,
  ScoreEntry,
  SubjectRecord,
  SystemLogCategory,
  SystemLogEntry,
  ThresholdAuditEntry,
  ThresholdConfig,
  ThresholdRule,
} from '../../types/emulation';
import {
  buildScoreAuditArtifacts,
  buildScoreEntry,
  calculateFinalScore,
  classifyScore as classifyScoreValue,
  validateScoreSave,
  type ScoreRecordInput,
} from './appDataScoring';
import { buildThresholdUpdatePlan } from './appDataThresholds';
import { getNowTimestamp, getTodayVN } from '../appDataFormatters';

type AppendScoringLog = (entry: {
  category: SystemLogCategory;
  action: string;
  target: string;
  detail: string;
}) => SystemLogEntry;

interface UseScoringOperationsInput {
  scores: ScoreEntry[];
  setScores: Dispatch<SetStateAction<ScoreEntry[]>>;
  subjects: SubjectRecord[];
  setAuditLogs: Dispatch<SetStateAction<AuditLogEntry[]>>;
  setNotifications: Dispatch<SetStateAction<NotificationItem[]>>;
  thresholds: ThresholdConfig;
  setThresholds: Dispatch<SetStateAction<ThresholdConfig>>;
  setThresholdAudits: Dispatch<SetStateAction<ThresholdAuditEntry[]>>;
  role: RoleType;
  currentUserName: string;
  isAccountAdmin: boolean;
  canManageManualScores: (subject: SubjectRecord) => boolean;
  appendSystemLog: AppendScoringLog;
  canSyncApi: () => boolean;
  showToast: (message: string, tone?: 'info' | 'success' | 'error') => void;
  triggerCrudLoading: (label: string) => void;
}

/** Keeps score saving, classification and threshold changes in one scoring domain. */
export function useScoringOperations({
  scores,
  setScores,
  subjects,
  setAuditLogs,
  setNotifications,
  thresholds,
  setThresholds,
  setThresholdAudits,
  role,
  currentUserName,
  isAccountAdmin,
  canManageManualScores,
  appendSystemLog,
  canSyncApi,
  showToast,
  triggerCrudLoading,
}: UseScoringOperationsInput) {
  const computeFinalScore = useCallback(calculateFinalScore, []);

  const classifyScore = useCallback(
    (score: number, article14Violation = false): ClassificationResult =>
      classifyScoreValue(score, thresholds, article14Violation),
    [thresholds]
  );

  const saveScoreRecord = useCallback(
    (payload: ScoreRecordInput) => {
      const existing = scores.find(
        (s) => s.subjectId === payload.subjectId && s.period === payload.period
      );
      const subject = subjects.find((s) => s.id === payload.subjectId);
      const validation = validateScoreSave(
        existing,
        payload.manualScore ? Boolean(subject && canManageManualScores(subject)) : isAccountAdmin,
        payload.reason
      );
      if (!validation.ok) return { ok: false, error: validation.error };
      const nowTime = getNowTimestamp();
      const monthMeta =
        AVAILABLE_MONTHS.find((m) => m.value === payload.period) ?? AVAILABLE_MONTHS[0];
      const { entry: nextEntry, formattedReason } = buildScoreEntry(
        payload,
        existing,
        currentUserName,
        getTodayVN()
      );

      triggerCrudLoading('Đang lưu điểm...');
      setScores((prev) => {
        const idx = prev.findIndex(
          (s) => s.subjectId === payload.subjectId && s.period === payload.period
        );
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = nextEntry;
          return copy;
        }
        return [nextEntry, ...prev];
      });

      let savedAuditLog: AuditLogEntry | undefined;
      if (subject) {
        const artifacts = buildScoreAuditArtifacts({
          id: `log-${Date.now()}`,
          notificationId: `notif-${Date.now()}`,
          time: nowTime,
          monthShort: monthMeta.short,
          monthLabel: monthMeta.label,
          subjectId: subject.id,
          subjectName: subject.name,
          previousScore: existing?.finalScore,
          nextScore: payload.finalScore,
          existingStatus: existing?.status,
          formattedReason,
          currentUserName,
          demoBatchId: existing?.demoBatchId,
        });
        savedAuditLog = artifacts.auditLog;
        setAuditLogs((prev) => [artifacts.auditLog, ...prev]);
        setNotifications((prev) => [artifacts.notification, ...prev]);
      }

      let sysLog: SystemLogEntry | undefined;
      if (subject) {
        const prevScore = existing ? existing.finalScore : null;
        sysLog = appendSystemLog({
          category: 'Chấm điểm',
          action: existing ? 'Cập nhật kết quả chấm điểm' : 'Lưu kết quả chấm điểm',
          target: `${subject.name} (${monthMeta.short})`,
          detail:
            prevScore !== null && existing?.status === 'Đã lưu'
              ? `Điểm ${prevScore.toFixed(1)} → ${payload.finalScore.toFixed(1)}${formattedReason ? ` · ${formattedReason}` : ''}`
              : `Tổng điểm: ${payload.finalScore.toFixed(1)}${formattedReason ? ` · ${formattedReason}` : ''}`,
        });
      }

      if (canSyncApi()) {
        apiUpsertScore(nextEntry, savedAuditLog, sysLog, existing?.version ?? 0)
          .then((version) => {
            setScores((prev) =>
              prev.map((item) =>
                item.subjectId === nextEntry.subjectId && item.period === nextEntry.period
                  ? { ...item, version }
                  : item
              )
            );
          })
          .catch((error: unknown) => {
            const message =
              error instanceof Error ? error.message : 'Không thể lưu điểm lên máy chủ.';
            showToast(message, 'error');
            fetchBootstrapState()
              .then((latest) => setScores(latest.scores))
              .catch(() => undefined);
          });
      }

      return { ok: true };
    },
    [
      scores,
      subjects,
      currentUserName,
      isAccountAdmin,
      canManageManualScores,
      appendSystemLog,
      canSyncApi,
      showToast,
      triggerCrudLoading,
      setScores,
      setAuditLogs,
      setNotifications,
    ]
  );

  const updateThresholdRule = useCallback(
    (rule: ThresholdRule) => {
      if (role !== 'reviewer') return;
      const plan = buildThresholdUpdatePlan(
        thresholds.individual,
        rule,
        currentUserName,
        `th-${Date.now()}`,
        getNowTimestamp()
      );
      const { nextThresholds, auditEntry, detail } = plan;
      setThresholds(nextThresholds);
      setThresholdAudits((prev) => [auditEntry, ...prev]);
      const sysLog = appendSystemLog({
        category: 'Ngưỡng điểm',
        action: 'Cập nhật ngưỡng xếp loại',
        target: 'Tất cả quân nhân',
        detail,
      });
      if (canSyncApi()) apiUpdateThresholds(nextThresholds, auditEntry, sysLog).catch(() => {});
    },
    [
      role,
      thresholds,
      currentUserName,
      appendSystemLog,
      canSyncApi,
      setThresholds,
      setThresholdAudits,
    ]
  );

  return { computeFinalScore, classifyScore, saveScoreRecord, updateThresholdRule };
}
