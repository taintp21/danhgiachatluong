import { useMemo } from 'react';
import type { CriteriaScoreBreakdown, CriterionItem } from '../types/emulation';

export interface CriteriaSection {
  section: CriterionItem;
  items: CriterionItem[];
  maxTotal: number;
}

/** Group active scoring criteria in a single pass over the configured criteria. */
export function buildCriteriaSections(criteria: CriterionItem[]): CriteriaSection[] {
  const allSubList = criteria.filter((criterion) => criterion.cat === 'Tiêu chí phụ');
  const activeSubByParent = new Map<string, CriterionItem[]>();
  const definedParentCodes = new Set<string>();

  allSubList.forEach((sub) => {
    if (sub.parentCode) definedParentCodes.add(sub.parentCode);
    if (!sub.active || !sub.parentCode) return;
    const children = activeSubByParent.get(sub.parentCode) ?? [];
    children.push(sub);
    activeSubByParent.set(sub.parentCode, children);
  });

  const knownMainCodes = new Set(
    criteria
      .filter((criterion) => criterion.cat === 'Tiêu chí chính')
      .map((criterion) => criterion.code),
  );

  const grouped: CriteriaSection[] = [];
  criteria
    .filter((criterion) => criterion.cat === 'Tiêu chí chính' && criterion.active)
    .forEach((main) => {
      // A main criterion with configured children is scored only through active children.
      const items = definedParentCodes.has(main.code)
        ? activeSubByParent.get(main.code) ?? []
        : [main];
      if (items.length === 0) return;
      grouped.push({
        section: main,
        items,
        maxTotal: items.reduce((total, item) => total + item.max, 0),
      });
    });

  // Orphans are active subcriteria without a parent or whose parent no longer exists.
  const orphans = allSubList.filter(
    (criterion) =>
      criterion.active &&
      (!criterion.parentCode || !knownMainCodes.has(criterion.parentCode)),
  );

  if (orphans.length > 0) {
    const maxTotal = orphans.reduce((total, criterion) => total + criterion.max, 0);
    grouped.push({
      section: {
        id: 'crit-extra',
        code: 'BS',
        name: 'Tiêu chí bổ sung',
        desc: 'Các tiêu chí phụ được bổ sung thêm',
        cat: 'Tiêu chí chính',
        max: maxTotal,
        def: 0,
        levels: 'Tất cả cấp',
        active: true,
      },
      items: orphans,
      maxTotal,
    });
  }

  return grouped;
}

export function useScoringCriteria(criteria: CriterionItem[]) {
  const sections = useMemo(() => buildCriteriaSections(criteria), [criteria]);

  const allScorableItems = useMemo(
    () => sections.flatMap((section) => section.items),
    [sections],
  );

  const maxCriteriaTotal = useMemo(
    () => allScorableItems.reduce((total, item) => total + item.max, 0),
    [allScorableItems],
  );

  const defaultBreakdown = useMemo(() => {
    const breakdown: CriteriaScoreBreakdown = {};
    allScorableItems.forEach((item) => {
      breakdown[item.code] = item.max;
    });
    return breakdown;
  }, [allScorableItems]);

  const zeroBreakdown = useMemo(() => {
    const breakdown: CriteriaScoreBreakdown = {};
    allScorableItems.forEach((item) => {
      breakdown[item.code] = 0;
    });
    return breakdown;
  }, [allScorableItems]);

  return { sections, allScorableItems, maxCriteriaTotal, defaultBreakdown, zeroBreakdown };
}
