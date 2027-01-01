import { apiFetch, ApiError } from './core';
import type {
  AuditLogEntry,
  ScoreEntry,
  SubjectRecord,
  SystemLogEntry,
} from '../../types/emulation';

export async function apiUpsertScore(
  score: ScoreEntry,
  auditLog?: AuditLogEntry,
  systemLog?: SystemLogEntry,
  expectedVersion: number = score.version ?? 0
): Promise<number> {
  const requestId =
    globalThis.crypto?.randomUUID?.() ??
    `score-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const body = JSON.stringify({ score, auditLog, systemLog, expectedVersion, requestId });
  try {
    const res = await apiFetch<{ ok: boolean; version: number }>('/api/scores', {
      method: 'PUT',
      body,
    });
    return res.version;
  } catch (error) {
    // A LAN timeout may happen after the server committed. Retry once with the
    // same idempotency key so the score/audit rows are not written twice.
    if (error instanceof ApiError && error.status === 0) {
      const retry = await apiFetch<{ ok: boolean; version: number }>('/api/scores', {
        method: 'PUT',
        body,
      });
      return retry.version;
    }
    throw error;
  }
}

export async function apiCreateSubject(
  subject: Omit<SubjectRecord, 'id'>,
  systemLog?: SystemLogEntry
): Promise<SubjectRecord> {
  const res = await apiFetch<{ ok: boolean; subject: SubjectRecord }>('/api/subjects', {
    method: 'POST',
    body: JSON.stringify({ subject, systemLog }),
  });
  return res.subject;
}

export async function apiUpdateSubject(
  subject: SubjectRecord,
  systemLog?: SystemLogEntry
): Promise<void> {
  const res = await apiFetch<{ ok: boolean; version: number }>(
    `/api/subjects/${encodeURIComponent(subject.id)}`,
    {
      method: 'PUT',
      body: JSON.stringify({ subject, systemLog, expectedVersion: subject.version ?? 0 }),
    }
  );
  subject.version = res.version;
}
export async function apiDeleteSubject(id: string, systemLog?: SystemLogEntry): Promise<void> {
  await apiFetch<{ ok: boolean }>(`/api/subjects/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    body: JSON.stringify({ systemLog }),
  });
}

export async function apiDeleteSubjects(
  ids: string[],
  systemLogs: SystemLogEntry[]
): Promise<void> {
  await apiFetch<{ ok: boolean }>('/api/subjects/bulk-delete', {
    method: 'DELETE',
    body: JSON.stringify({ ids, systemLogs }),
  });
}
