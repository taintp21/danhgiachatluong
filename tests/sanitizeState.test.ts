import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { sanitizePersisted } from '../src/utils/sanitizeState';

test('removes duplicate and malformed personnel records', () => {
  const result = sanitizePersisted({
    subjects: [
      { id: 's1', name: 'Nguyễn Văn A' },
      { id: 's1', name: 'Bản ghi trùng' },
      { id: '', name: 'Thiếu mã' },
      null,
    ],
  });
  assert.deepEqual(result.subjects, [{ id: 's1', name: 'Nguyễn Văn A' }]);
});

test('normalizes user fields and falls back when all user records are invalid', () => {
  const result = sanitizePersisted({
    users: [{ id: 'u1', username: 'admin' }],
  });
  assert.deepEqual(result.users, [
    { id: 'u1', username: 'admin', name: '', scope: '', active: true },
  ]);

  const invalid = sanitizePersisted({ users: [{ id: '', username: 'invalid' }] });
  assert.equal(invalid.users, undefined);
});

test('deduplicates organization units and removes empty values', () => {
  const result = sanitizePersisted({
    orgUnits: ['Tiểu đoàn 1', '', 'Tiểu đoàn 1', 'Đại đội 2'],
  });
  assert.deepEqual(result.orgUnits, ['Tiểu đoàn 1', 'Đại đội 2']);
});
