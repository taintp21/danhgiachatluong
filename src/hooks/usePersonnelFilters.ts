import { useMemo } from 'react';
import type { SubjectRecord } from '../types/emulation';
import type { PersonnelUnitHierarchyNode } from '../utils/personnelGrouping';
import { userHasScope } from '../utils/scopeUtils';
import { getDisplayMilitaryCode, getMainSubjectCode } from '../utils/subjectUtils';

interface UsePersonnelFiltersArgs {
  subjects: SubjectRecord[];
  isAdmin: boolean;
  scope?: string;
  deferredSearch: string;
  codeFilter: string;
  groupFilter: string;
  statusFilter: string;
  sortField: 'id' | 'name';
  sortMode: 'unit' | 'asc' | 'desc';
  unitHierarchy: PersonnelUnitHierarchyNode[];
  orgUnits: string[];
}

export interface PersonnelKpis {
  totalCount: number;
  totalActive: number;
  sqCount: number;
  sqActive: number;
  qncnCount: number;
  qncnActive: number;
}

/** Calculate all personnel summary counters in one pass. */
export function buildPersonnelKpis(subjects: SubjectRecord[]): PersonnelKpis {
  const result: PersonnelKpis = {
    totalCount: subjects.length,
    totalActive: 0,
    sqCount: 0,
    sqActive: 0,
    qncnCount: 0,
    qncnActive: 0,
  };

  subjects.forEach((subject) => {
    const isActive = subject.status === 'Đang hoạt động' || subject.status === 'Mới tiếp nhận';
    const mainCode = getMainSubjectCode(subject);
    if (isActive) result.totalActive += 1;
    if (mainCode === 'SQ') {
      result.sqCount += 1;
      if (isActive) result.sqActive += 1;
    }
    if (mainCode === 'QNCN') {
      result.qncnCount += 1;
      if (isActive) result.qncnActive += 1;
    }
  });

  return result;
}

/** Build stable depth-first unit ordering independently from text/filter changes. */
export function buildPersonnelUnitOrder(
  unitHierarchy: PersonnelUnitHierarchyNode[],
  orgUnits: string[]
): Map<string, number> {
  const hierarchy = new Map<string, string | null>();
  unitHierarchy.forEach(({ name, parentName }) => hierarchy.set(name, parentName));
  orgUnits.forEach((name) => {
    if (!hierarchy.has(name)) hierarchy.set(name, null);
  });

  const children = new Map<string | null, string[]>();
  hierarchy.forEach((parent, name) => {
    const siblings = children.get(parent) ?? [];
    siblings.push(name);
    children.set(parent, siblings);
  });

  const unitOrder = new Map<string, number>();
  let nextOrder = 0;
  const visit = (parent: string | null) =>
    (children.get(parent) ?? []).forEach((name) => {
      if (unitOrder.has(name)) return;
      unitOrder.set(name, nextOrder++);
      visit(name);
    });
  visit(null);
  return unitOrder;
}

export function usePersonnelFilters({
  subjects,
  isAdmin,
  scope,
  deferredSearch,
  codeFilter,
  groupFilter,
  statusFilter,
  sortField,
  sortMode,
  unitHierarchy,
  orgUnits,
}: UsePersonnelFiltersArgs) {
  const scopedSubjects = useMemo(() => {
    if (isAdmin) return subjects;
    return subjects.filter((subject) => userHasScope(scope, subject.group ?? ''));
  }, [subjects, scope, isAdmin]);

  const kpis = useMemo(() => buildPersonnelKpis(scopedSubjects), [scopedSubjects]);
  const unitOrder = useMemo(
    () => buildPersonnelUnitOrder(unitHierarchy, orgUnits),
    [unitHierarchy, orgUnits]
  );

  const filtered = useMemo(() => {
    const query = deferredSearch.toLowerCase().trim();
    return scopedSubjects
      .filter((subject) => {
        const mainCode = getMainSubjectCode(subject);
        const displayCode = getDisplayMilitaryCode(subject);
        const matchesQuery =
          !query ||
          displayCode.toLowerCase().includes(query) ||
          mainCode.toLowerCase().includes(query) ||
          subject.name.toLowerCase().includes(query) ||
          (subject.position || '').toLowerCase().includes(query);
        const matchesCode = codeFilter === 'all' || mainCode === codeFilter;
        const matchesGroup = groupFilter === 'all' || subject.group === groupFilter;
        const matchesStatus = statusFilter === 'all' || subject.status === statusFilter;
        return matchesQuery && matchesCode && matchesGroup && matchesStatus;
      })
      .sort((a, b) => {
        const value = (subject: SubjectRecord) =>
          sortField === 'id' ? getMainSubjectCode(subject) : subject.name;
        if (sortMode === 'unit') {
          const unitCompare =
            (unitOrder.get(a.group) ?? Number.MAX_SAFE_INTEGER) -
            (unitOrder.get(b.group) ?? Number.MAX_SAFE_INTEGER);
          if (unitCompare !== 0) return unitCompare;
          return value(a).localeCompare(value(b), 'vi');
        }
        const comparison = value(a).localeCompare(value(b), 'vi');
        if (comparison !== 0) return sortMode === 'asc' ? comparison : -comparison;
        return a.name.localeCompare(b.name, 'vi');
      });
  }, [
    scopedSubjects,
    deferredSearch,
    codeFilter,
    groupFilter,
    statusFilter,
    sortField,
    sortMode,
    unitOrder,
  ]);

  return { kpis, filtered };
}
