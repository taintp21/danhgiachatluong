import type { ThresholdAuditEntry, ThresholdConfig, ThresholdRule } from '../types/emulation';
import {
  buildRuleFromTiers,
  describeThresholdChanges,
  formatThresholdSummary,
  getNormalizedTiers,
} from '../utils/thresholdUtils';

export interface ThresholdUpdatePlan {
  nextThresholds: ThresholdConfig;
  auditEntry: ThresholdAuditEntry;
  detail: string;
}

/** Build the next threshold configuration and its audit description without side effects. */
export function buildThresholdUpdatePlan(
  previousRule: ThresholdRule,
  rule: ThresholdRule,
  currentUserName: string,
  auditId: string,
  timestamp: string,
): ThresholdUpdatePlan {
  const normalizedRule = rule.tiers ? buildRuleFromTiers(rule.tiers) : rule;
  const summary = formatThresholdSummary(normalizedRule);
  const changeDetails = describeThresholdChanges(previousRule, normalizedRule);
  const detailText = getNormalizedTiers(normalizedRule)
    .map((tier) => `${tier.label}: ≥${tier.minScore}`)
    .join(' · ');

  const nextThresholds: ThresholdConfig = { individual: normalizedRule };
  const auditEntry: ThresholdAuditEntry = {
    id: auditId,
    time: timestamp,
    target: 'Tất cả quân nhân',
    thresholds: summary,
    changeDetails,
    user: currentUserName,
  };

  return {
    nextThresholds,
    auditEntry,
    detail: changeDetails.length > 0 ? changeDetails.join(' | ') : detailText,
  };
}
