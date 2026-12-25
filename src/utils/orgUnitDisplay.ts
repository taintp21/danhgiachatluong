export interface OrgUnitHierarchyItem {
  name: string;
  parentName: string | null;
}

/**
 * Returns the sole top-level unit only when it is merely a container for
 * subordinate units. A lone top-level unit with no children remains visible.
 */
export function getHiddenSingleTopLevelUnit(
  orgUnits: string[],
  hierarchy: OrgUnitHierarchyItem[],
): string | null {
  const parentByName = new Map(hierarchy.map(({ name, parentName }) => [name, parentName]));
  orgUnits.forEach((name) => {
    if (!parentByName.has(name)) parentByName.set(name, null);
  });

  const roots = Array.from(parentByName.entries())
    .filter(([name, parentName]) => !parentName || !parentByName.has(parentName))
    .map(([name]) => name);

  if (roots.length !== 1) return null;

  const root = roots[0];
  const hasChildren = orgUnits.some((name) => name.startsWith(`${root} / `))
    || hierarchy.some((unit) => unit.parentName === root);

  return hasChildren ? root : null;
}

export function getOrgUnitFilterOptions(
  orgUnits: string[],
  hiddenTopLevelUnit: string | null,
): string[] {
  return hiddenTopLevelUnit
    ? orgUnits.filter((unit) => unit !== hiddenTopLevelUnit)
    : orgUnits;
}

export function formatOrgUnitFilterLabel(
  unit: string,
  hiddenTopLevelUnit: string | null,
): string {
  return hiddenTopLevelUnit && unit.startsWith(`${hiddenTopLevelUnit} / `)
    ? unit.slice(hiddenTopLevelUnit.length + 3)
    : unit;
}
