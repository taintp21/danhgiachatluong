import type { SubjectRecord, SystemUser } from '../../types/emulation';
import { formatUserScopes, parseUserScopes } from '../../utils/scopeUtils';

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
  const normalized = nextName.trim().replace(/\s+/g, ' ');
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


export interface OrgUnitCreationPlan {
  ok: true;
  cleanName: string;
  unitKey: string;
}

export function buildOrgUnitCreationPlan(
  orgUnits: string[],
  name: string,
  parentName: string | null = null,
): OrgUnitCreationPlan | OrgUnitRenameError {
  const normalized = name.trim().replace(/\s+/g, ' ');
  if (!normalized) return { ok: false, error: 'Vui lòng nhập tên đơn vị hoặc phạm vi phụ trách.' };

  const cleanName = normalized.charAt(0).toUpperCase() + normalized.slice(1);
  const unitKey = parentName ? `${parentName} / ${cleanName}` : cleanName;
  if (orgUnits.some((unit) => unit.toLocaleLowerCase('vi') === unitKey.toLocaleLowerCase('vi'))) {
    return { ok: false, error: 'Đơn vị đã tồn tại trong nhánh này.' };
  }

  return { ok: true, cleanName, unitKey };
}

export interface OrgUnitDeletionPlan {
  orgUnits: string[];
  users: SystemUser[];
  subjects: SubjectRecord[];
}

export function buildOrgUnitDeletionPlan(
  orgUnits: string[],
  users: SystemUser[],
  subjects: SubjectRecord[],
  descendants: string[],
): OrgUnitDeletionPlan {
  const deletedUnits = new Set(descendants);
  return {
    orgUnits: orgUnits.filter((unit) => !deletedUnits.has(unit)),
    subjects: subjects.filter((subject) => !deletedUnits.has(subject.group)),
    users: users.map((user) => ({
      ...user,
      scope: formatUserScopes(parseUserScopes(user.scope).filter((scope) => !deletedUnits.has(scope))),
    })),
  };
}
