import type { CriterionItem } from '../types/emulation';
import { capitalizeSentence } from '../utils/textFormat';

type CriterionInput = Omit<CriterionItem, 'id'>;
type CriterionUpdates = Partial<Omit<CriterionItem, 'id'>>;

/** Normalize user-entered criterion text before creating a record. */
export function formatCriterionInput(item: CriterionInput): CriterionInput {
  return {
    ...item,
    name: capitalizeSentence(item.name),
    desc: capitalizeSentence(item.desc),
    levels: capitalizeSentence(item.levels),
    rangeLabel: item.rangeLabel ? capitalizeSentence(item.rangeLabel) : undefined,
  };
}

/** Normalize only the text fields explicitly supplied in a criterion update. */
export function formatCriterionUpdates(updates: CriterionUpdates): CriterionUpdates {
  return {
    ...updates,
    ...(updates.name !== undefined ? { name: capitalizeSentence(updates.name) } : {}),
    ...(updates.desc !== undefined ? { desc: capitalizeSentence(updates.desc) } : {}),
    ...(updates.levels !== undefined ? { levels: capitalizeSentence(updates.levels) } : {}),
    ...(updates.rangeLabel !== undefined
      ? { rangeLabel: updates.rangeLabel ? capitalizeSentence(updates.rangeLabel) : undefined }
      : {}),
  };
}

export interface CriterionUpdatePlan {
  target: CriterionItem | undefined;
  updatedMain: CriterionItem | undefined;
  affectedChildren: CriterionItem[];
  nextCriteria: CriterionItem[];
}

/** Keep child criteria linked when the code of their parent criterion changes. */
export function buildCriterionUpdatePlan(
  criteria: CriterionItem[],
  id: string,
  updates: CriterionUpdates,
): CriterionUpdatePlan {
  const target = criteria.find((criterion) => criterion.id === id);
  const updatedMain = target ? { ...target, ...updates } : undefined;
  const oldCode = target?.code;
  const nextCode = updates.code;
  const isMainCodeChanged =
    target?.cat === 'Tiêu chí chính' && Boolean(oldCode && nextCode && oldCode !== nextCode);

  const affectedChildren: CriterionItem[] = isMainCodeChanged
    ? criteria
        .filter((criterion) => criterion.cat === 'Tiêu chí phụ' && criterion.parentCode === oldCode)
        .map((criterion) => ({ ...criterion, parentCode: nextCode! }))
    : [];

  const nextCriteria = criteria.map((criterion) => {
    if (criterion.id === id) return { ...criterion, ...updates };
    if (
      isMainCodeChanged &&
      criterion.cat === 'Tiêu chí phụ' &&
      criterion.parentCode === oldCode
    ) {
      return { ...criterion, parentCode: nextCode! };
    }
    return criterion;
  });

  return { target, updatedMain, affectedChildren, nextCriteria };
}
