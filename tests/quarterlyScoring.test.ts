import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { calculateQuarterlyScore, getCompletedQuarterOptions } from '../src/utils/quarterlyScoring';

test('averages all three months and treats missing monthly scores as zero', () => {
  assert.deepEqual(
    calculateQuarterlyScore(
      [
        { period: '2026-01', finalScore: 90 },
        { period: '2026-03', finalScore: 60 },
      ],
      2026,
      1
    ),
    { score: 50, article14Violation: false }
  );
});

test('averages the correct months for each quarter', () => {
  assert.equal(
    calculateQuarterlyScore(
      [
        { period: '2026-04', finalScore: 60 },
        { period: '2026-05', finalScore: 75 },
        { period: '2026-06', finalScore: 90 },
      ],
      2026,
      2
    ).score,
    75
  );
});

test('rounds quarterly average to one decimal place', () => {
  assert.equal(
    calculateQuarterlyScore(
      [
        { period: '2026-07', finalScore: 70 },
        { period: '2026-08', finalScore: 70 },
        { period: '2026-09', finalScore: 71 },
      ],
      2026,
      3
    ).score,
    70.3
  );
});

test('propagates an Article 14 violation from any month in the quarter', () => {
  assert.equal(
    calculateQuarterlyScore(
      [{ period: '2026-10', finalScore: 90, article14Violation: true }],
      2026,
      4
    ).article14Violation,
    true
  );
});

test('does not expose the current or a future quarter', () => {
  const options = getCompletedQuarterOptions([], new Date(2026, 3, 1));
  assert.deepEqual(
    options.map((option) => option.value),
    ['2026-Q1']
  );
});

test('exposes the previous year quarters and only completed quarters this year', () => {
  const options = getCompletedQuarterOptions(['2025-11'], new Date(2026, 6, 24));
  assert.deepEqual(
    options.map((option) => option.value),
    ['2026-Q2', '2026-Q1', '2025-Q4', '2025-Q3', '2025-Q2', '2025-Q1']
  );
});
