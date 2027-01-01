import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { SubjectRecord } from '../src/types/emulation';
import { buildPersonnelKpis, buildPersonnelUnitOrder } from '../src/hooks/usePersonnelFilters';

function subject(
  id: string,
  group: string,
  status: SubjectRecord['status'],
  subjectCode?: string
): SubjectRecord {
  return {
    id,
    name: id,
    rank: '',
    orgLevel: '',
    position: '',
    group,
    joined: '',
    status,
    note: '',
    changes: [],
    subjectCode,
  };
}

test('aggregates personnel totals and active counts in one pass', () => {
  const kpis = buildPersonnelKpis([
    subject('sq-1', 'Tiểu đoàn 1', 'Đang hoạt động'),
    subject('sq-2', 'Tiểu đoàn 1', 'Đã chuyển công tác'),
    subject('qncn-1', 'Tiểu đoàn 2', 'Mới tiếp nhận', 'QNCN'),
    subject('qncn-2', 'Tiểu đoàn 2', 'Ngừng quản lý', 'QNCN'),
  ]);

  assert.deepEqual(kpis, {
    totalCount: 4,
    totalActive: 2,
    sqCount: 2,
    sqActive: 1,
    qncnCount: 2,
    qncnActive: 1,
  });
});

test('builds depth-first unit ordering and appends units missing from the hierarchy', () => {
  const order = buildPersonnelUnitOrder(
    [
      { name: 'Lữ đoàn 1', parentName: null },
      { name: 'Tiểu đoàn 1', parentName: 'Lữ đoàn 1' },
      { name: 'Đại đội 1', parentName: 'Tiểu đoàn 1' },
      { name: 'Tiểu đoàn 2', parentName: 'Lữ đoàn 1' },
    ],
    ['Lữ đoàn 1', 'Tiểu đoàn 1', 'Đại đội 1', 'Tiểu đoàn 2', 'Đơn vị mới']
  );

  assert.deepEqual(
    ['Lữ đoàn 1', 'Tiểu đoàn 1', 'Đại đội 1', 'Tiểu đoàn 2', 'Đơn vị mới'].map((unit) =>
      order.get(unit)
    ),
    [0, 1, 2, 3, 4]
  );
});
