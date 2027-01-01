import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import {
  ARTICLE_14_PENALTY_POINTS,
  calculateFinalScore,
  calculatePenaltyTotal,
  validateScoreSave,
} from '../src/context/scoring/appDataScoring';

test('caps bonus at five points', () => {
  assert.equal(calculateFinalScore(80, 12, 3), 82);
});

test('each Article 14 violation applies one fixed 50-point deduction', () => {
  assert.equal(ARTICLE_14_PENALTY_POINTS, 50);
  assert.equal(calculateFinalScore(90, 0, ARTICLE_14_PENALTY_POINTS), 40);
});

test('multiplies each section 2 violation deduction by its occurrence count', () => {
  assert.equal(
    calculatePenaltyTotal([
      { id: 'one', title: 'A', points: -3, count: 4, type: 'penalty', date: '' },
      { id: 'two', title: 'B', points: -2, type: 'penalty', date: '' },
      { id: 'three', title: 'C', points: 2, count: 8, type: 'bonus', date: '' },
    ]),
    14
  );
});

test('does not allow the final score below zero', () => {
  assert.equal(calculateFinalScore(2, 0, 9), 0);
});

test('rounds final score to one decimal place', () => {
  assert.equal(calculateFinalScore(70.26, 0.04, 0), 70.3);
});

test('rejects editing a saved score without account-admin permission', () => {
  const result = validateScoreSave({ subjectId: 's1' } as never, false, 'Lý do');
  assert.equal(result.ok, false);
});

test('allows a scorer to update a self-scoring draft before finalization', () => {
  const draft = { subjectId: 's1', finalized: false } as never;
  assert.deepEqual(validateScoreSave(draft, false, ''), { ok: true });
});

test('requires a reason when editing a saved score', () => {
  const result = validateScoreSave({ subjectId: 's1' } as never, true, '   ');
  assert.equal(result.ok, false);
});

test('allows editing a saved score with permission and a reason', () => {
  const result = validateScoreSave({ subjectId: 's1' } as never, true, 'Điều chỉnh theo biên bản');
  assert.deepEqual(result, { ok: true });
});

test('allows saving a new score without an edit reason', () => {
  assert.deepEqual(validateScoreSave(undefined, false, ''), { ok: true });
});
