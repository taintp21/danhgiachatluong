import type { SubjectRecord, SystemUser } from '../types/emulation';
import { formatUserScopes, parseUserScopes } from '../utils/scopeUtils';

export interface OrgUnitRenamePlan {
  ok: true;
  orgUnits: string[];
  users: SystemUser[];
  subjects: SubjectRecord[];
  nextRoot: string;
  cleanNext: string;
}

export interface OrgUnitRenameError {
  ok: false;
  error: string;
}

export function buildOrgUnitRenamePlan(
  orgUnits: string[],
  users: SystemUser[],
  subjects: SubjectRecord[],
  prevName: string,
  nextName: string,
  parentName: string | null = null,
): OrgUnitRenamePlan | OrgUnitRenameError {
  const normalized = nextName.trim().replace(/\\s+/g, ' ');
  if (!normalized) return { ok: false, error: 'Tên đơn vị không được để trống.' };

  const cleanNext = normalized.charAt(0).toUpperCase() + normalized.slice(1);
  const nextRoot = parentName ? `${parentName} / ${cleanNext}` : cleanNext;
  const affected = orgUnits.filter(
    (unit) => unit === prevName || unit.startsWith(`${prevName} / `),
  );
  const remap = (unit: string) =>
    unit === prevName ? nextRoot : nextRoot + unit.slice(prevName.length);
  const replacements = new Map(affected.map((unit) => [unit, remap(unit)]));
  const affectedSet = new Set(affected);

  if (
    orgUnits.some(
      (unit) => !affectedSet.has(unit) && [...replacements.values()].includes(unit),
    )
  ) {
    return { ok: false, error: 'Đơn vị đích đã tồn tại.' };
  }

  return {
    ok: true,
    cleanNext,
    nextRoot,
    orgUnits: orgUnits.map((unit) => replacements.get(unit) ?? unit),
    users: users.map((user) => ({
      ...user,
      scope: formatUserScopes(
        parseUserScopes(user.scope).map((scope) => replacements.get(scope) ?? scope),
      ),
    })),
    subjects: subjects.map((subject) =>
      replacements.has(subject.group)
        ? { ...subject, group: replacements.get(subject.group)! }
        : subject,
    ),
  };
}
