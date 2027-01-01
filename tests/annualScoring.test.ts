import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { calculateAnnualScore, getCompletedAnnualOptions } from '../src/utils/annualScoring';

test('annual options use November through October and expose only completed cycles', () => {
  const options = getCompletedAnnualOptions(
    ['2025-11', '2026-10', '2026-11'],
    new Date(2026, 11, 24)
  );
  assert.deepEqual(
    options.map((option) => option.value),
    ['2025-2026']
  );
  assert.equal(options[0].label, 'Năm 2025–2026 (11/2025–10/2026)');
});

test('annual score averages all twelve months and treats missing months as zero', () => {
  assert.deepEqual(
    calculateAnnualScore(
      [
        { period: '2025-11', finalScore: 100 },
        { period: '2025-12', finalScore: 80 },
        { period: '2026-10', finalScore: 60 },
      ],
      2025
    ),
    { score: 20, article14Violation: false }
  );
});

test('annual score propagates an Article 14 violation from any month', () => {
  assert.equal(
    calculateAnnualScore(
      [
        { period: '2025-11', finalScore: 90 },
        { period: '2026-04', finalScore: 70, article14Violation: true },
      ],
      2025
    ).article14Violation,
    true
  );
});

test('annual periods roll forward after October', () => {
  const options = getCompletedAnnualOptions(['2026-11'], new Date(2027, 10, 1));
  assert.deepEqual(
    options.map((option) => option.value),
    ['2026-2027']
  );
});
