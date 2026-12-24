import { apiFetch } from './core';
import type { SystemLogEntry } from '../../types/emulation';

export async function apiMarkNotificationsRead(): Promise<void> {
  await apiFetch<{ ok: boolean }>('/api/notifications/read-all', {
    method: 'POST',
  });
}

export async function apiAppendSystemLog(systemLog: SystemLogEntry): Promise<void> {
  await apiFetch<{ ok: boolean }>('/api/system-logs', {
    method: 'POST',
    body: JSON.stringify({ systemLog }),
  });
}


