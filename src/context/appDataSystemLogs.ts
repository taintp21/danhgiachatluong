import type { SystemLogCategory, SystemLogEntry } from '../types/emulation';

export interface SystemLogInput {
  category: SystemLogCategory;
  action: string;
  target: string;
  detail: string;
  actor?: string;
  actorRole?: string;
}

/** Build a complete system-log record while leaving persistence/state updates to the caller. */
export function buildSystemLogEntry(
  entry: SystemLogInput,
  id: string,
  time: string,
  currentUserName: string,
  currentUserRoleLabel: string,
): SystemLogEntry {
  return {
    id,
    time,
    category: entry.category,
    action: entry.action,
    target: entry.target,
    detail: entry.detail,
    actor: entry.actor ?? currentUserName,
    actorRole: entry.actorRole ?? currentUserRoleLabel,
  };
}
