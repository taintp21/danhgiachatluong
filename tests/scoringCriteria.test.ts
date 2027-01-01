import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { CriterionItem } from '../src/types/emulation';
import { buildCriteriaSections } from '../src/hooks/useScoringCriteria';

function criterion(
  overrides: Partial<CriterionItem> & Pick<CriterionItem, 'id' | 'code' | 'cat'>
): CriterionItem {
  return {
    id: overrides.id,
    code: overrides.code,
    name: overrides.name ?? overrides.code,
    desc: overrides.desc ?? '',
    cat: overrides.cat,
    max: overrides.max ?? 10,
    def: overrides.def ?? 0,
    levels: overrides.levels ?? 'Tất cả cấp',
    active: overrides.active ?? true,
    parentCode: overrides.parentCode,
    rangeLabel: overrides.rangeLabel,
  };
}

test('uses active child criteria instead of scoring the parent directly', () => {
  const main = criterion({ id: 'm1', code: 'A', cat: 'Tiêu chí chính', max: 20 });
  const activeChild = criterion({
    id: 's1',
    code: 'A1',
    cat: 'Tiêu chí phụ',
    parentCode: 'A',
    max: 4,
  });
  const inactiveChild = criterion({
    id: 's2',
    code: 'A2',
    cat: 'Tiêu chí phụ',
    parentCode: 'A',
    active: false,
    max: 6,
  });

  const sections = buildCriteriaSections([main, activeChild, inactiveChild]);
  assert.equal(sections.length, 1);
  assert.deepEqual(
    sections[0].items.map((item) => item.code),
    ['A1']
  );
  assert.equal(sections[0].maxTotal, 4);
});

test('uses the main criterion when it has no configured subcriteria', () => {
  const main = criterion({ id: 'm1', code: 'A', cat: 'Tiêu chí chính', max: 15 });
  const sections = buildCriteriaSections([main]);
  assert.deepEqual(sections[0].items, [main]);
  assert.equal(sections[0].maxTotal, 15);
});

test('groups active orphan subcriteria into the supplementary section', () => {
  const main = criterion({ id: 'm1', code: 'A', cat: 'Tiêu chí chính' });
  const noParent = criterion({
    id: 's1',
    code: 'X1',
    cat: 'Tiêu chí phụ',
    parentCode: undefined,
    max: 3,
  });
  const missingParent = criterion({
    id: 's2',
    code: 'X2',
    cat: 'Tiêu chí phụ',
    parentCode: 'MISSING',
    max: 5,
  });
  const sections = buildCriteriaSections([main, noParent, missingParent]);

  assert.equal(sections.length, 2);
  assert.equal(sections[1].section.code, 'BS');
  assert.deepEqual(
    sections[1].items.map((item) => item.code),
    ['X1', 'X2']
  );
  assert.equal(sections[1].maxTotal, 8);
});

test('does not create an empty section when every configured child is inactive', () => {
  const main = criterion({ id: 'm1', code: 'A', cat: 'Tiêu chí chính' });
  const inactiveChild = criterion({
    id: 's1',
    code: 'A1',
    cat: 'Tiêu chí phụ',
    parentCode: 'A',
    active: false,
  });
  assert.deepEqual(buildCriteriaSections([main, inactiveChild]), []);
});
