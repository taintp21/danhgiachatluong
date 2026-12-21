import type { ThresholdRule, ThresholdTier, ThresholdTone } from '../types/emulation';

export function buildDefaultTiers(
  t1 = 60,
  t2 = 80,
  t3 = 90,
  tKha = 70,
): ThresholdTier[] {
  return [
    {
      id: 'tier-xs',
      key: 'xs',
      label: 'Hoàn thành xuất sắc nhiệm vụ',
      minScore: t3,
      requirement:
        'Thực hiện toàn diện, tự giác, gương mẫu; có tác dụng lan tỏa tích cực trong tập thể',
      tone: 'success',
    },
    {
      id: 'tier-tot',
      key: 'tot',
      label: 'Hoàn thành tốt nhiệm vụ',
      minScore: t2,
      requirement: 'Thực hiện đầy đủ, nghiêm túc; không có vi phạm đáng kể',
      tone: 'primary',
    },
    {
      id: 'tier-kha',
      key: 'kha',
      label: 'Hoàn thành khá nhiệm vụ',
      minScore: tKha,
      requirement: 'Cơ bản thực hiện tốt, còn một số hạn chế cần khắc phục',
      tone: 'info',
    },
    {
      id: 'tier-ht',
      key: 'ht',
      label: 'Hoàn thành nhiệm vụ',
      minScore: t1,
      requirement: 'Còn nhiều hạn chế, cần có biện pháp khắc phục',
      tone: 'warning',
    },
    {
      id: 'tier-kht',
      key: 'kht',
      label: 'Không hoàn thành',
      minScore: 0,
      requirement:
        'Chưa đáp ứng yêu cầu thực hiện Bộ Quy tắc hoặc vi phạm nghiêm trọng một trong các nội dung theo Điều 14 Bộ Quy tắc này',
      tone: 'neutral',
    },
  ];
}

/**
 * Returns tiers sorted descending by minScore (highest level first, base 0-floor level last).
 */
export function getNormalizedTiers(rule: ThresholdRule): ThresholdTier[] {
  const raw =
    rule.tiers && rule.tiers.length > 0
      ? rule.tiers
      : buildDefaultTiers(rule.t1, rule.t2, rule.t3);
  return [...raw].sort((a, b) => b.minScore - a.minScore);
}

export function buildRuleFromTiers(tiers: ThresholdTier[]): ThresholdRule {
  const sortedDesc = [...tiers].sort((a, b) => b.minScore - a.minScore);
  const ascendingPositive = [...sortedDesc]
    .filter((t) => t.minScore > 0)
    .sort((a, b) => a.minScore - b.minScore);

  const t1 = ascendingPositive[0]?.minScore ?? 60;
  const t2 =
    ascendingPositive.length >= 2
      ? ascendingPositive[ascendingPositive.length - 2].minScore
      : Math.min(99, t1 + 10);
  const t3 = ascendingPositive[ascendingPositive.length - 1]?.minScore ?? Math.min(100, t2 + 10);

  return {
    t1,
    t2,
    t3,
    tiers: sortedDesc,
  };
}

function formatScoreNumber(value: number): string {
  return Number.isInteger(value) ? String(value) : String(Math.round(value * 10) / 10);
}

export function formatTierRange(tiersDesc: ThresholdTier[], index: number): string {
  const current = tiersDesc[index];
  if (!current) return '';
  if (index === 0) {
    return `${formatScoreNumber(current.minScore)} - 100`;
  }
  const upper = tiersDesc[index - 1].minScore;
  if (index === tiersDesc.length - 1 && current.minScore === 0) {
    return `Dưới ${formatScoreNumber(upper)}`;
  }
  const rightVal = Math.max(current.minScore, upper - 1);
  return `${formatScoreNumber(current.minScore)} - ${formatScoreNumber(rightVal)}`;
}

export function formatTierRangeCompact(tiersDesc: ThresholdTier[], index: number): string {
  const current = tiersDesc[index];
  if (!current) return '';
  if (index === 0) {
    return `≥${current.minScore}`;
  }
  const upper = tiersDesc[index - 1].minScore;
  if (index === tiersDesc.length - 1 && current.minScore === 0) {
    return `<${upper}`;
  }
  return `${current.minScore}–<${upper}`;
}

export function formatThresholdSummary(rule: ThresholdRule): string {
  const tiers = getNormalizedTiers(rule);
  const positiveAsc = tiers
    .filter((t) => t.minScore > 0)
    .sort((a, b) => a.minScore - b.minScore)
    .map((t) => t.minScore);
  return positiveAsc.length > 0 ? positiveAsc.join(' / ') : '0';
}

export function toneToClassificationKey(
  tone: ThresholdTone,
): 'xs' | 'tot' | 'kha' | 'ht' | 'kht' {
  if (tone === 'success') return 'xs';
  if (tone === 'primary') return 'tot';
  if (tone === 'info') return 'kha';
  if (tone === 'warning') return 'ht';
  return 'kht';
}

export function getToneTextClasses(tone: ThresholdTone): string {
  if (tone === 'success') return 'text-success';
  if (tone === 'primary') return 'text-primary';
  if (tone === 'info') return 'text-info';
  if (tone === 'warning') return 'text-warning';
  if (tone === 'neutral') return 'text-on-surface-variant';
  return 'text-error';
}

export function getToneBadgeClasses(tone: ThresholdTone): string {
  if (tone === 'success') return 'text-success';
  if (tone === 'primary') return 'text-primary';
  if (tone === 'info') return 'text-info';
  if (tone === 'warning') return 'text-warning';
  if (tone === 'neutral') return 'text-on-surface-variant';
  return 'text-error';
}

export const THRESHOLD_TONE_LABELS: Record<ThresholdTone, string> = {
  success: 'Xanh lá',
  primary: 'Đỏ',
  info: 'Xanh ngọc',
  warning: 'Vàng cam',
  error: 'Đỏ cảnh báo',
  neutral: 'Xám',
};

export function describeThresholdChanges(
  prevRule: ThresholdRule,
  nextRule: ThresholdRule,
): string[] {
  const prevTiers = getNormalizedTiers(prevRule);
  const nextTiers = getNormalizedTiers(nextRule);
  const prevMap = new Map(prevTiers.map((t) => [t.id, t]));
  const nextMap = new Map(nextTiers.map((t) => [t.id, t]));
  const changes: string[] = [];

  for (const nextTier of nextTiers) {
    const prevTier = prevMap.get(nextTier.id);
    if (!prevTier) {
      const reqPart = nextTier.requirement.trim()
        ? `; Yêu cầu: "${nextTier.requirement.trim()}"`
        : '';
      changes.push(
        `Thêm mức "${nextTier.label}" (Điểm sàn: ${formatScoreNumber(nextTier.minScore)}; Màu: ${THRESHOLD_TONE_LABELS[nextTier.tone]}${reqPart})`,
      );
      continue;
    }

    const parts: string[] = [];
    if (prevTier.label.trim() !== nextTier.label.trim()) {
      parts.push(`Tên mức: "${prevTier.label.trim()}" → "${nextTier.label.trim()}"`);
    }
    if (prevTier.minScore !== nextTier.minScore) {
      parts.push(
        `Điểm sàn: ${formatScoreNumber(prevTier.minScore)} → ${formatScoreNumber(nextTier.minScore)}`,
      );
    }
    if (prevTier.tone !== nextTier.tone || (prevTier.colorHex ?? '') !== (nextTier.colorHex ?? '')) {
      parts.push(
        `Màu hiển thị: ${prevTier.colorHex ?? THRESHOLD_TONE_LABELS[prevTier.tone]} → ${nextTier.colorHex ?? THRESHOLD_TONE_LABELS[nextTier.tone]}`,
      );
    }
    const prevReq = prevTier.requirement.trim();
    const nextReq = nextTier.requirement.trim();
    if (prevReq !== nextReq) {
      parts.push(`Yêu cầu: "${prevReq || 'Trống'}" → "${nextReq || 'Trống'}"`);
    }

    if (parts.length > 0) {
      changes.push(`${nextTier.label.trim()}: ${parts.join(' · ')}`);
    }
  }

  for (const prevTier of prevTiers) {
    if (!nextMap.has(prevTier.id)) {
      changes.push(
        `Xóa mức "${prevTier.label.trim()}" (Điểm sàn: ${formatScoreNumber(prevTier.minScore)})`,
      );
    }
  }

  return changes;
}
