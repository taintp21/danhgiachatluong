import type { ClassificationResult, ThresholdConfig } from '../types/emulation';
import { getNormalizedTiers, toneToClassificationKey } from '../utils/thresholdUtils';

/** Calculate the final score using the shared scoring rules. */
export function calculateFinalScore(
  criteriaSum: number,
  bonus: number,
  penalty: number,
): number {
  const cappedBonus = Math.min(5, Math.max(0, bonus));
  const raw = Math.max(0, criteriaSum + cappedBonus - penalty);
  return Math.round(raw * 10) / 10;
}

/** Resolve a score to the configured classification, including the Article 14 override. */
export function classifyScore(
  score: number,
  thresholds: ThresholdConfig,
  article14Violation = false,
): ClassificationResult {
  if (article14Violation) {
    return {
      key: 'kht',
      label: 'Không đạt (Vi phạm Điều 14)',
      tone: 'neutral',
    };
  }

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
