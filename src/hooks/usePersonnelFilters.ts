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

  const kpis = useMemo(() => {
    const isSubjectActive = (subject: SubjectRecord) =>
      subject.status === 'Đang hoạt động' || subject.status === 'Mới tiếp nhận';
    const sqList = scopedSubjects.filter((subject) => getMainSubjectCode(subject) === 'SQ');
    const qncnList = scopedSubjects.filter((subject) => getMainSubjectCode(subject) === 'QNCN');

    return {
      totalCount: scopedSubjects.length,
      totalActive: scopedSubjects.filter(isSubjectActive).length,
      sqCount: sqList.length,
      sqActive: sqList.filter(isSubjectActive).length,
      qncnCount: qncnList.length,
      qncnActive: qncnList.filter(isSubjectActive).length,
    };
  }, [scopedSubjects]);

  const filtered = useMemo(() => {
    const query = deferredSearch.toLowerCase().trim();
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
    const visit = (parent: string | null) => (children.get(parent) ?? []).forEach((name) => {
      if (unitOrder.has(name)) return;
      unitOrder.set(name, nextOrder++);
      visit(name);
    });
    visit(null);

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
    unitHierarchy,
    orgUnits,
  ]);

  return { scopedSubjects, kpis, filtered };
}
