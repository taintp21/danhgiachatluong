import type { ScoreEntry } from '../types/emulation';

export interface CompletedSixMonthOption {
  value: string;
  startYear: number;
  half: 1 | 2;
  startPeriod: string;
  endPeriod: string;
  label: string;
}

/** Chu kỳ đánh giá 6 tháng: 11–04 và 05–10 trong năm đánh giá 11–10. */
export function getCompletedSixMonthOptions(
  periods: string[],
  now = new Date()
): CompletedSixMonthOption[] {
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  const latestCompletedStartYear = currentMonth >= 11 ? currentYear - 1 : currentYear - 2;
  const startYears = new Set<number>([latestCompletedStartYear]);

  periods.forEach((period) => {
    const match = /^(\d{4})-(\d{2})$/.exec(period);
    if (!match) return;
    const year = Number(match[1]);
    const month = Number(match[2]);
    if (month < 1 || month > 12) return;
    startYears.add(month >= 11 ? year : year - 1);
  });

  return [...startYears]
    .sort((a, b) => b - a)
    .flatMap((startYear) =>
      ([1, 2] as const).flatMap((half) => {
        const startPeriod = half === 1 ? `${startYear}-11` : `${startYear + 1}-05`;
        const endPeriod = half === 1 ? `${startYear + 1}-04` : `${startYear + 1}-10`;
        if (endPeriod >= `${currentYear}-${String(currentMonth).padStart(2, '0')}`) return [];
        return [
          {
            value: `${startYear}-${half}`,
            startYear,
            half,
            startPeriod,
            endPeriod,
            label: `6 tháng ${half === 1 ? 'I' : 'II'} / ${startYear}–${startYear + 1} (${startPeriod.slice(5)}/${startPeriod.slice(0, 4)}–${endPeriod.slice(5)}/${endPeriod.slice(0, 4)})`,
          },
        ];
      })
    );
}

export function calculateSixMonthScore(
  monthlyScores: Pick<ScoreEntry, 'period' | 'finalScore' | 'article14Violation'>[],
  startYear: number,
  half: 1 | 2
): { score: number; article14Violation: boolean } {
  const scoresByPeriod = new Map(monthlyScores.map((entry) => [entry.period, entry]));
  let total = 0;
  let article14Violation = false;

  for (let offset = 0; offset < 6; offset += 1) {
    const monthIndex = (half === 1 ? 10 : 16) + offset;
    const year = startYear + Math.floor(monthIndex / 12);
    const month = (monthIndex % 12) + 1;
    const entry = scoresByPeriod.get(`${year}-${String(month).padStart(2, '0')}`);
    if (!entry) continue;
    total += entry.finalScore;
    article14Violation ||= Boolean(entry.article14Violation);
  }

  return { score: Math.round((total / 6) * 10) / 10, article14Violation };
}
