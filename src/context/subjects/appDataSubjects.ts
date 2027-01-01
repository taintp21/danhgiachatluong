import type { SubjectRecord } from '../../types/emulation';
import { capitalizePersonName, capitalizeSentence } from '../../utils/textFormat';

type NewSubjectRecord = Omit<SubjectRecord, 'id' | 'changes'>;
type SubjectUpdates = Partial<SubjectRecord>;

export function formatNewSubjectRecord(record: NewSubjectRecord): NewSubjectRecord {
  return {
    ...record,
    name: capitalizePersonName(record.name),
    rank: capitalizeSentence(record.rank),
    position: record.position === '—' ? '—' : capitalizeSentence(record.position),
    group: capitalizeSentence(record.group),
    orgLevel: capitalizeSentence(record.orgLevel),
    note: capitalizeSentence(record.note),
  };
}

export function createSubjectRecordWithHistory(
  record: NewSubjectRecord
): NewSubjectRecord & { changes: string[] } {
  return {
    ...record,
    changes: [`${record.joined}: Thêm mới quân nhân vào ${record.group}`],
  };
}

export function formatSubjectUpdates(partial: SubjectUpdates): SubjectUpdates {
  return {
    ...partial,
    ...(partial.name !== undefined ? { name: capitalizePersonName(partial.name) } : {}),
    ...(partial.rank !== undefined ? { rank: capitalizeSentence(partial.rank) } : {}),
    ...(partial.position !== undefined
      ? { position: partial.position === '—' ? '—' : capitalizeSentence(partial.position) }
      : {}),
    ...(partial.group !== undefined ? { group: capitalizeSentence(partial.group) } : {}),
    ...(partial.orgLevel !== undefined ? { orgLevel: capitalizeSentence(partial.orgLevel) } : {}),
    ...(partial.note !== undefined ? { note: capitalizeSentence(partial.note) } : {}),
  };
}

export function buildUpdatedSubject(
  target: SubjectRecord | undefined,
  updates: SubjectUpdates,
  dateVN: string
): SubjectRecord | undefined {
  if (!target) return undefined;
  return {
    ...target,
    ...updates,
    changes: [
      `${dateVN}: Cập nhật thông tin (${target.group}, ${target.status}) → (${updates.group ?? target.group}, ${updates.status ?? target.status})`,
      ...(target.changes || []),
    ],
  };
}

export function buildTransferredSubject(
  target: SubjectRecord | undefined,
  dateVN: string,
  destination: string,
  reason: string
): SubjectRecord | undefined {
  if (!target) return undefined;
  return destination === '__EXTERNAL__'
    ? {
        ...target,
        status: 'Đã chuyển công tác',
        changes: [
          `${dateVN}: Chuyển công tác ra ngoài hệ thống (${reason})`,
          ...(target.changes || []),
        ],
      }
    : {
        ...target,
        group: destination,
        status: 'Đang hoạt động',
        changes: [
          `${dateVN}: Điều chuyển từ ${target.group} → ${destination} (${reason})`,
          ...(target.changes || []),
        ],
      };
}

export function buildArchivedSubject(
  target: SubjectRecord | undefined,
  dateVN: string
): SubjectRecord | undefined {
  if (!target) return undefined;
  return {
    ...target,
    status: 'Ngừng quản lý',
    changes: [`${dateVN}: Chuyển trạng thái Ngừng quản lý`, ...(target.changes || [])],
  };
}
