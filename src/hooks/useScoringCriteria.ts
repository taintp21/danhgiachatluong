import { useMemo } from 'react';
import type { CriteriaScoreBreakdown, CriterionItem } from '../types/emulation';

export interface CriteriaSection {
  section: CriterionItem;
  items: CriterionItem[];
  maxTotal: number;
}

export function useScoringCriteria(criteria: CriterionItem[]) {
  const sections = useMemo<CriteriaSection[]>(() => {
    const mainList = criteria.filter((criterion) => criterion.cat === 'Tiêu chí chính' && criterion.active);
    const allSubList = criteria.filter((criterion) => criterion.cat === 'Tiêu chí phụ');
    const activeSubList = allSubList.filter((criterion) => criterion.active);

    const grouped: CriteriaSection[] = mainList
      .map((main) => {
        // If a main criterion has defined subcriteria, only active subcriteria are scored.
        const hasDefinedChildren = allSubList.some((sub) => sub.parentCode === main.code);
        const children = activeSubList.filter((sub) => sub.parentCode === main.code);
        const items = hasDefinedChildren ? children : [main];
        return {
          section: main,
          items,
          maxTotal: items.reduce((total, item) => total + item.max, 0),
        };
      })
      .filter((section) => section.items.length > 0);

    // Orphans are subcriteria without a parent or whose parent code no longer exists.
    const knownMainCodes = new Set(
      criteria
        .filter((criterion) => criterion.cat === 'Tiêu chí chính')
        .map((criterion) => criterion.code),
    );
    const orphans = activeSubList.filter(
      (criterion) => !criterion.parentCode || !knownMainCodes.has(criterion.parentCode),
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
  }, [criteria]);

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

  return { sections, allScorableItems, maxCriteriaTotal, defaultBreakdown };
}
