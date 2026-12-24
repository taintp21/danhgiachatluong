import type { SubjectRecord } from '../../types/emulation';

export type SubjectDeletionPlan =
  | { ok: false; error: string }
  | { ok: true; ids: string[]; targets: SubjectRecord[] };

/** Resolve and validate the complete subject set before a single or bulk deletion. */
export function buildSubjectDeletionPlan(
  subjects: SubjectRecord[],
  requestedIds: string[],
  mode: 'single' | 'bulk',
): SubjectDeletionPlan {
  if (mode === 'single' && requestedIds.length !== 1) {
    return { ok: false, error: 'Không tìm thấy hồ sơ cần xóa.' };
  }

  const ids = mode === 'bulk' ? [...new Set(requestedIds)] : requestedIds;
  if (mode === 'bulk' && ids.length === 0) {
    return { ok: false, error: 'Chưa chọn hồ sơ cần xóa.' };
  }

  const targets = subjects.filter((subject) => ids.includes(subject.id));
  if (targets.length !== ids.length) {
    return {
      ok: false,
      error:
        mode === 'single'
          ? 'Không tìm thấy hồ sơ cần xóa.'
          : 'Một số hồ sơ không còn tồn tại. Vui lòng tải lại danh sách.',
    };
  }

  return { ok: true, ids, targets };
}
