import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { calculateSixMonthScore, getCompletedSixMonthOptions } from '../src/utils/sixMonthScoring';

test('six-month periods follow the November–October evaluation cycle', () => {
  const options = getCompletedSixMonthOptions(
    ['2025-11', '2026-04', '2026-05', '2026-10'],
    new Date(2026, 10, 1)
  );
  assert.deepEqual(
    options.map((option) => option.value),
    ['2025-1', '2025-2']
  );
  assert.equal(options[0].label, '6 tháng I / 2025–2026 (11/2025–04/2026)');
  assert.equal(options[1].label, '6 tháng II / 2025–2026 (05/2026–10/2026)');
});

test('six-month score averages six months and treats missing months as zero', () => {
  assert.deepEqual(
    calculateSixMonthScore(
      [
        { period: '2025-11', finalScore: 90 },
        { period: '2026-01', finalScore: 60 },
        { period: '2026-04', finalScore: 30 },
      ],
      2025,
      1
    ),
    { score: 30, article14Violation: false }
  );
});

test('six-month score propagates Article 14 violations', () => {
  assert.equal(
    calculateSixMonthScore(
      [{ period: '2026-06', finalScore: 80, article14Violation: true }],
      2025,
      2
    ).article14Violation,
    true
  );
});
