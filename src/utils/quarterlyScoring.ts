import type { ScoreEntry } from '../types/emulation';

export interface CompletedQuarterOption {
  value: string;
  year: number;
  quarter: number;
  label: string;
}

/** Quý chỉ được mở xem từ ngày đầu tiên của quý kế tiếp. */
export function getCompletedQuarterOptions(
  periods: string[],
  now = new Date()
): CompletedQuarterOption[] {
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  const years = new Set<number>([currentYear]);
  periods.forEach((period) => {
    const year = Number(period.slice(0, 4));
    if (Number.isInteger(year) && year > 0) years.add(year);
  });

  return [...years]
    .sort((a, b) => b - a)
    .flatMap((year) =>
      [4, 3, 2, 1].flatMap((quarter) => {
        const quarterEndMonth = quarter * 3;
        const completed =
          year < currentYear || (year === currentYear && quarterEndMonth < currentMonth);
        if (!completed) return [];
        return [
          {
            value: `${year}-Q${quarter}`,
            year,
            quarter,
            label: `Quý ${['I', 'II', 'III', 'IV'][quarter - 1]} / ${year}`,
          },
        ];
      })
    );
}

export function calculateQuarterlyScore(
  monthlyScores: Pick<ScoreEntry, 'period' | 'finalScore' | 'article14Violation'>[],
  year: number,
  quarter: number
): { score: number; article14Violation: boolean } {
  const firstMonth = (quarter - 1) * 3 + 1;
  const scoresByPeriod = new Map(monthlyScores.map((entry) => [entry.period, entry]));
  let total = 0;
  let article14Violation = false;

  for (let offset = 0; offset < 3; offset += 1) {
    const entry = scoresByPeriod.get(`${year}-${String(firstMonth + offset).padStart(2, '0')}`);
    if (!entry) continue;
    total += entry.finalScore;
    article14Violation ||= Boolean(entry.article14Violation);
  }

  return { score: Math.round((total / 3) * 10) / 10, article14Violation };
}
