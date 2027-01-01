import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import {
  formatOrgUnitDisplayName,
  formatOrgUnitFilterLabel,
  formatOrgUnitLeafLabel,
  getHiddenSingleTopLevelUnit,
  getOrgUnitFilterOptions,
} from '../src/utils/orgUnitDisplay';

test('keeps the only root selectable and shortens child labels', () => {
  const units = ['Chỉ huy Trung đoàn', 'Chỉ huy Trung đoàn / Ban Tham mưu'];
  const hierarchy = [
    { name: 'Chỉ huy Trung đoàn', parentName: null },
    { name: 'Chỉ huy Trung đoàn / Ban Tham mưu', parentName: 'Chỉ huy Trung đoàn' },
  ];
  const hiddenRoot = getHiddenSingleTopLevelUnit(units, hierarchy);

  assert.equal(hiddenRoot, 'Chỉ huy Trung đoàn');
  assert.deepEqual(getOrgUnitFilterOptions(units, hiddenRoot), units);
  assert.equal(
    formatOrgUnitFilterLabel('Chỉ huy Trung đoàn / Ban Tham mưu', hiddenRoot),
    'Ban Tham mưu'
  );
});

test('keeps the only root when it has no child units', () => {
  const units = ['Chỉ huy Trung đoàn'];
  const hierarchy = [{ name: 'Chỉ huy Trung đoàn', parentName: null }];

  assert.equal(getHiddenSingleTopLevelUnit(units, hierarchy), null);
  assert.deepEqual(getOrgUnitFilterOptions(units, null), units);
  assert.equal(formatOrgUnitFilterLabel(units[0], null), 'Chỉ huy Trung đoàn');
});

test('does not hide a root when the system has multiple top-level units', () => {
  const units = ['Lữ đoàn 1', 'Lữ đoàn 1 / Tiểu đoàn 1', 'Lữ đoàn 2'];
  const hierarchy = [
    { name: 'Lữ đoàn 1', parentName: null },
    { name: 'Lữ đoàn 1 / Tiểu đoàn 1', parentName: 'Lữ đoàn 1' },
    { name: 'Lữ đoàn 2', parentName: null },
  ];

  assert.equal(getHiddenSingleTopLevelUnit(units, hierarchy), null);
});

test('infers parent paths when the hierarchy endpoint is unavailable', () => {
  const units = ['Chỉ huy Trung đoàn', 'Chỉ huy Trung đoàn / Ban Tham mưu'];

  assert.equal(getHiddenSingleTopLevelUnit(units, []), 'Chỉ huy Trung đoàn');
});

test('formats full paths and leaf labels through the shared display helpers', () => {
  const root = 'Chỉ huy Trung đoàn';
  const units = [root, `${root} / Ban Tham mưu`, `${root} / Ban Tham mưu / Bộ phận 1`];
  const hierarchy = [
    { name: root, parentName: null },
    { name: units[1], parentName: root },
    { name: units[2], parentName: units[1] },
  ];
  const hiddenRoot = getHiddenSingleTopLevelUnit(units, hierarchy);

  assert.equal(formatOrgUnitDisplayName(units[2], hiddenRoot), 'Ban Tham mưu / Bộ phận 1');
  assert.equal(formatOrgUnitLeafLabel(units[2], hiddenRoot), 'Bộ phận 1');
  assert.equal(formatOrgUnitLeafLabel('Lữ đoàn 1 / Tiểu đoàn 2', null), 'Tiểu đoàn 2');
});
