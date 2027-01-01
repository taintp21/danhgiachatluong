import type { CriteriaScoreBreakdown, CriterionItem, ScoreEvent } from '../types/emulation';

interface ScoringChangeInput {
  hasSubject: boolean;
  hasExistingRecord: boolean;
  currentSnapshot: string;
  savedSnapshot: string;
  criteriaValues: CriteriaScoreBreakdown;
  allScorableItems: Array<Pick<CriterionItem, 'code'>>;
}

/** Stable serialization used to detect edits to scoring inputs and criterion configuration. */
export function createScoringSnapshot(
  criteriaValues: CriteriaScoreBreakdown,
  events: ScoreEvent[],
  article14Checked: boolean,
  article14Items: number[],
  criteria: CriterionItem[],
  criterionNotes: Record<string, string> = {},
  selfCriteriaValues: CriteriaScoreBreakdown = {},
  commanderScoreTouched = false
): string {
  return JSON.stringify({
    criteriaValues,
    selfCriteriaValues,
    commanderScoreTouched,
    criterionNotes,
    events,
    article14Checked,
    article14Items,
    criteriaConfig: criteria.map((item) => ({
      id: item.id,
      code: item.code,
      parentCode: item.parentCode,
      cat: item.cat,
      name: item.name,
      max: item.max,
      def: item.def,
      rangeLabel: item.rangeLabel,
      active: item.active,
    })),
  });
}

export function hasScoringChanges({
  hasSubject,
  hasExistingRecord,
  currentSnapshot,
  savedSnapshot,
  criteriaValues,
  allScorableItems,
}: ScoringChangeInput): boolean {
  return (
    hasSubject &&
    savedSnapshot !== '' &&
    (currentSnapshot !== savedSnapshot ||
      (!hasExistingRecord &&
        allScorableItems.length > 0 &&
        allScorableItems.every((item) => (criteriaValues[item.code] ?? 0) > 0)))
  );
}
