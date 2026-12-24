import type { ScoreEntry } from '../types/emulation';

export interface CompletedAnnualOption {
  value: string;
  startYear: number;
  endYear: number;
  label: string;
}

/** Chu kỳ năm bắt đầu từ tháng 11 và kết thúc hết tháng 10 năm kế tiếp. */
export function getCompletedAnnualOptions(
  periods: string[],
  now = new Date(),
): CompletedAnnualOption[] {
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  const latestCompletedStartYear = currentMonth >= 11 ? currentYear - 1 : currentYear - 2;
  const startYears = new Set<number>([latestCompletedStartYear]);

  periods.forEach((period) => {
    const match = /^(\\d{4})-(\\d{2})$/.exec(period);
    if (!match) return;
    const year = Number(match[1]);
    const month = Number(match[2]);
    if (month < 1 || month > 12) return;
    startYears.add(month >= 11 ? year : year - 1);
  });

  return [...startYears]
    .filter((startYear) => startYear <= latestCompletedStartYear)
    .sort((a, b) => b - a)
    .map((startYear) => ({
      value: `${startYear}-${startYear + 1}`,
      startYear,
      endYear: startYear + 1,
      label: `Năm ${startYear}–${startYear + 1} (11/${startYear}–10/${startYear + 1})`,
    }));
}

export function calculateAnnualScore(
  monthlyScores: Pick<ScoreEntry, 'period' | 'finalScore' | 'article14Violation'>[],
  startYear: number,
): { score: number; article14Violation: boolean } {
  const scoresByPeriod = new Map(monthlyScores.map((entry) => [entry.period, entry]));
  let total = 0;
  let article14Violation = false;

  for (let offset = 0; offset < 12; offset += 1) {
    const monthIndex = 10 + offset;
    const year = startYear + Math.floor(monthIndex / 12);
    const month = (monthIndex % 12) + 1;
    const entry = scoresByPeriod.get(`${year}-${String(month).padStart(2, '0')}`);
    if (!entry) continue;
    total += entry.finalScore;
    article14Violation ||= Boolean(entry.article14Violation);
  }

  return { score: Math.round((total / 12) * 10) / 10, article14Violation };
}
