import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import {
  formatUserScopes,
  hasSystemWideScope,
  parseUserScopes,
  scopesOverlap,
  unitScopeIncludes,
  userHasScope,
  userHasStrictlyHigherScope,
  userHasSuperiorScope,
} from '../src/utils/scopeUtils';

test('parses comma-separated scopes and removes case-insensitive duplicates', () => {
  assert.deepEqual(parseUserScopes('Tiểu đoàn 1, tiểu đoàn 1, Đại đội 2'), [
    'Tiểu đoàn 1',
    'Đại đội 2',
  ]);
});

test('formats scopes without blank entries or duplicates', () => {
  assert.equal(
    formatUserScopes([' Tiểu đoàn 1 ', '', 'tiểu đoàn 1', 'Đại đội 2']),
    'Tiểu đoàn 1, Đại đội 2'
  );
});

test('matches only the exact assigned unit, with a separate hierarchy filter helper', () => {
  assert.equal(userHasScope('Lữ đoàn 1 / Tiểu đoàn 2', 'Lữ đoàn 1 / Tiểu đoàn 2'), true);
  assert.equal(
    userHasScope('Lữ đoàn 1 / Tiểu đoàn 2', 'Lữ đoàn 1 / Tiểu đoàn 2 / Đại đội 3'),
    false
  );
  assert.equal(userHasScope('Lữ đoàn 1 / Tiểu đoàn 2', 'Lữ đoàn 1 / Tiểu đoàn 20'), false);
  assert.equal(userHasScope('Toàn hệ thống', 'Lữ đoàn 1 / Tiểu đoàn 2 / Đại đội 3'), true);
  assert.equal(
    unitScopeIncludes('Lữ đoàn 1 / Tiểu đoàn 2', 'Lữ đoàn 1 / Tiểu đoàn 2 / Đại đội 3'),
    true
  );
});

test('recognizes system-wide and unit-wide management scopes', () => {
  assert.equal(hasSystemWideScope('Chỉ huy Trung đoàn'), true);
  assert.equal(hasSystemWideScope('Tiểu đoàn 93'), false);
});

test('only identical unit scopes overlap, while system-wide scope overlaps every unit', () => {
  assert.equal(scopesOverlap('Lữ đoàn 1', 'Lữ đoàn 1'), true);
  assert.equal(scopesOverlap('Lữ đoàn 1', 'Lữ đoàn 1 / Tiểu đoàn 2'), false);
  assert.equal(scopesOverlap('Lữ đoàn 1 / Tiểu đoàn 2', 'Lữ đoàn 1 / Tiểu đoàn 3'), false);
  assert.equal(scopesOverlap('Toàn hệ thống', 'Lữ đoàn 1 / Tiểu đoàn 2'), true);
});

test('allows strictly higher scopes only for locked personnel in child units', () => {
  assert.equal(userHasStrictlyHigherScope('Lữ đoàn 1', 'Lữ đoàn 1 / Tiểu đoàn 2'), true);
  assert.equal(
    userHasStrictlyHigherScope('Lữ đoàn 1 / Tiểu đoàn 2', 'Lữ đoàn 1 / Tiểu đoàn 2'),
    false
  );
  assert.equal(
    userHasStrictlyHigherScope('Lữ đoàn 1 / Tiểu đoàn 3', 'Lữ đoàn 1 / Tiểu đoàn 2'),
    false
  );
  assert.equal(userHasStrictlyHigherScope('Toàn hệ thống', 'Lữ đoàn 1 / Tiểu đoàn 2'), true);
  assert.equal(userHasStrictlyHigherScope('Chỉ huy Trung đoàn', 'Chỉ huy Trung đoàn'), false);
});

test('same-level and higher scopes remain eligible for top-level locked personnel', () => {
  assert.equal(userHasSuperiorScope('Chỉ huy Trung đoàn', 'Chỉ huy Trung đoàn'), true);
  assert.equal(userHasSuperiorScope('Toàn hệ thống', 'Chỉ huy Trung đoàn'), true);
  assert.equal(userHasSuperiorScope('Ban Tham mưu', 'Chỉ huy Trung đoàn'), false);
});
