import type { ScoreEntry } from '../types/emulation';
import { capitalizeSentence } from '../utils/textFormat';

export interface ScoreRecordInput {
  subjectId: string;
  period: string;
  criteria: ScoreEntry['criteria'];
  criterionNotes?: Record<string, string>;
  article14Violation?: boolean;
  article14Items?: string[];
  events: ScoreEntry['events'];
  reason: string;
  finalScore: number;
}

/** Build the normalized score record while leaving persistence and UI effects to the context. */
export function buildScoreEntry(
  payload: ScoreRecordInput,
  existing: ScoreEntry | undefined,
  currentUserName: string,
  todayVN: string,
): { entry: ScoreEntry; formattedReason: string } {
  const formattedReason = capitalizeSentence(payload.reason);
  const formattedNotes = payload.criterionNotes
    ? Object.fromEntries(
        Object.entries(payload.criterionNotes).map(([key, value]) => [key, capitalizeSentence(value)]),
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
      criterionNotes: formattedNotes,
      article14Violation: payload.article14Violation,
      article14Items: payload.article14Items,
      events: formattedEvents,
      reason: formattedReason,
      finalScore: payload.finalScore,
      status: 'Đã lưu',
      updated: todayVN,
      updatedBy: currentUserName,
      version: existing?.version ?? 0,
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
}

export function buildScoreAuditArtifacts(input: ScoreAuditArtifactsInput): {
  auditLog: import('../types/emulation').AuditLogEntry;
  notification: import('../types/emulation').NotificationItem;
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
      reason:
        input.formattedReason ||
        `Chốt điểm thi đua ${input.monthLabel.toLowerCase()}`,
      user: input.currentUserName,
      status,
    },
    notification: {
      id: input.notificationId,
      message: `${input.currentUserName} đã ${status === 'Đã cập nhật' ? 'cập nhật' : 'lưu'} điểm ${input.subjectName} (${input.nextScore.toFixed(1)}).`,
      time: 'Vừa xong',
      read: false,
    },
  };
}


export type ScoreSaveValidation =
  | { ok: true }
  | { ok: false; error: string };

/** Enforce the saved-score edit permission and mandatory edit-reason rules. */
export function validateScoreSave(
  existing: ScoreEntry | undefined,
  isAccountAdmin: boolean,
  reason: string,
): ScoreSaveValidation {
  if (existing && !isAccountAdmin) {
    return {
      ok: false,
      error: 'Chỉ Quản lý toàn hệ thống hoặc Quản lý toàn đơn vị mới được chỉnh sửa kết quả đã lưu.',
    };
  }
  if (existing && !reason.trim()) {
    return {
      ok: false,
      error: 'Vui lòng nhập lý do khi chỉnh sửa kết quả đã lưu.',
    };
  }
  return { ok: true };
}
