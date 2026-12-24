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
