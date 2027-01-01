import type {
  ClassificationResult,
  ScoreEntry,
  ScoreEvent,
  ThresholdConfig,
} from '../../types/emulation';
import { capitalizeSentence } from '../../utils/textFormat';
import { getNormalizedTiers, toneToClassificationKey } from '../../utils/thresholdUtils';

export const ARTICLE_14_PENALTY_POINTS = 50;

export function calculatePenaltyTotal(events: ScoreEvent[]): number {
  return events
    .filter((event) => event.points < 0)
    .reduce(
      (total, event) => total + Math.abs(event.points) * Math.max(1, Math.floor(event.count ?? 1)),
      0
    );
}

export function calculateFinalScore(criteriaSum: number, bonus: number, penalty: number): number {
  const cappedBonus = Math.min(5, Math.max(0, bonus));
  const raw = Math.max(0, criteriaSum + cappedBonus - penalty);
  return Math.round(raw * 10) / 10;
}

export function classifyScore(
  score: number,
  thresholds: ThresholdConfig,
  _article14Violation = false
): ClassificationResult {
  const tiersDesc = getNormalizedTiers(thresholds.individual);
  const matched =
    tiersDesc.find((tier) => score >= tier.minScore) ?? tiersDesc[tiersDesc.length - 1];
  return {
    key: matched.key ?? toneToClassificationKey(matched.tone),
    label: matched.label,
    tone: matched.tone,
    colorHex: matched.colorHex,
  };
}

export interface ScoreRecordInput {
  subjectId: string;
  period: string;
  criteria: ScoreEntry['criteria'];
  selfCriteria?: ScoreEntry['selfCriteria'];
  criterionNotes?: Record<string, string>;
  article14Violation?: boolean;
  article14Items?: string[];
  events: ScoreEntry['events'];
  reason: string;
  finalScore: number;
  finalized?: boolean;
  manualScore?: boolean;
  manualNote?: string;
}

export function buildScoreEntry(
  payload: ScoreRecordInput,
  existing: ScoreEntry | undefined,
  currentUserName: string,
  todayVN: string
): { entry: ScoreEntry; formattedReason: string } {
  const formattedReason = capitalizeSentence(payload.reason);
  const formattedNotes = payload.criterionNotes
    ? Object.fromEntries(
        Object.entries(payload.criterionNotes).map(([key, value]) => [
          key,
          capitalizeSentence(value),
        ])
      )
    : undefined;
  const formattedEvents = payload.events.map((event) => ({
    ...event,
    title: capitalizeSentence(event.title),
  }));
  return {
    formattedReason,
    entry: {
      subjectId: payload.subjectId,
      period: payload.period,
      criteria: payload.criteria,
      selfCriteria: payload.selfCriteria,
      criterionNotes: formattedNotes,
      article14Violation: payload.article14Violation,
      article14Items: payload.article14Items,
      events: formattedEvents,
      reason: formattedReason,
      finalScore: payload.finalScore,
      finalized: payload.finalized ?? true,
      ...(payload.manualScore
        ? { manualScore: true, manualNote: capitalizeSentence(payload.manualNote ?? '') }
        : {}),
      status: 'Đã lưu',
      updated: todayVN,
      updatedBy: currentUserName,
      version: existing?.version ?? 0,
      ...(existing?.demoBatchId ? { demoBatchId: existing.demoBatchId } : {}),
    },
  };
}

export interface ScoreAuditArtifactsInput {
  id: string;
  notificationId: string;
  time: string;
  monthShort: string;
  monthLabel: string;
  subjectId: string;
  subjectName: string;
  previousScore: number | undefined;
  nextScore: number;
  existingStatus: ScoreEntry['status'] | undefined;
  formattedReason: string;
  currentUserName: string;
  demoBatchId?: string;
}

export function buildScoreAuditArtifacts(input: ScoreAuditArtifactsInput): {
  auditLog: import('../../types/emulation').AuditLogEntry;
  notification: import('../../types/emulation').NotificationItem;
} {
  const status: 'Đã lưu' | 'Đã cập nhật' =
    input.previousScore !== undefined && input.existingStatus === 'Đã lưu'
      ? 'Đã cập nhật'
      : 'Đã lưu';
  return {
    auditLog: {
      id: input.id,
      time: input.time,
      month: input.monthShort,
      subjectId: input.subjectId,
      subjectName: input.subjectName,
      prev: input.previousScore ?? 0,
      next: input.nextScore,
      reason: input.formattedReason || `Chốt điểm thi đua ${input.monthLabel.toLowerCase()}`,
      user: input.currentUserName,
      status,
      ...(input.demoBatchId ? { demoBatchId: input.demoBatchId } : {}),
    },
    notification: {
      id: input.notificationId,
      message: `${input.currentUserName} đã ${status === 'Đã cập nhật' ? 'cập nhật' : 'lưu'} điểm ${input.subjectName} (${input.nextScore.toFixed(1)}).`,
      time: 'Vừa xong',
      read: false,
    },
  };
}

export type ScoreSaveValidation = { ok: true } | { ok: false; error: string };

export function validateScoreSave(
  existing: ScoreEntry | undefined,
  isAccountAdmin: boolean,
  reason: string
): ScoreSaveValidation {
  const existingIsFinalized = existing?.finalized !== false;
  if (existing && existingIsFinalized && !isAccountAdmin) {
    return {
      ok: false,
      error:
        'Chỉ Quản lý toàn hệ thống hoặc Quản lý Chỉ huy Trung đoàn mới được chỉnh sửa kết quả đã lưu.',
    };
  }
  if (existing && existingIsFinalized && !reason.trim()) {
    return { ok: false, error: 'Vui lòng nhập lý do khi chỉnh sửa kết quả đã lưu.' };
  }
  return { ok: true };
}
