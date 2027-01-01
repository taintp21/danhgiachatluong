export interface OrgUnitHierarchyItem {
  name: string;
  parentName: string | null;
}

/**
 * Returns the single root of the complete organization tree.
 * A unit is not a root merely because it has no parent in a filtered list:
 * infer missing parent links from full "Parent / Child" unit paths.
 */
export function getRootOrgUnitName(
  orgUnits: string[],
  hierarchy: OrgUnitHierarchyItem[]
): string | null {
  const names = new Set([...orgUnits, ...hierarchy.map((unit) => unit.name)]);
  const parentByName = new Map(hierarchy.map(({ name, parentName }) => [name, parentName]));
  for (const name of names) {
    const explicitParent = parentByName.get(name);
    if (explicitParent) continue;
    const separator = name.lastIndexOf(' / ');
    if (separator > 0) {
      const inferredParent = name.slice(0, separator);
      if (names.has(inferredParent)) parentByName.set(name, inferredParent);
    }
  }
  const roots = [...names].filter(
    (name) => !parentByName.get(name) || !names.has(parentByName.get(name)!)
  );
  return roots.length === 1 ? roots[0] : null;
}

export function isRootOrgUnit(
  unitName: string,
  orgUnits: string[],
  hierarchy: OrgUnitHierarchyItem[]
): boolean {
  return getRootOrgUnitName(orgUnits, hierarchy) === unitName;
}

/**
 * Returns the sole top-level unit only when it is merely a container for
 * subordinate units. A lone top-level unit with no children remains visible.
 */
export function getHiddenSingleTopLevelUnit(
  orgUnits: string[],
  hierarchy: OrgUnitHierarchyItem[]
): string | null {
  const parentByName = new Map(hierarchy.map(({ name, parentName }) => [name, parentName]));
  orgUnits.forEach((name) => {
    const separator = name.lastIndexOf(' / ');
    const inferredParent = separator > 0 ? name.slice(0, separator) : null;
    if (
      !parentByName.has(name) ||
      (!parentByName.get(name) && inferredParent && orgUnits.includes(inferredParent))
    ) {
      parentByName.set(
        name,
        inferredParent && orgUnits.includes(inferredParent) ? inferredParent : null
      );
    }
  });

  const roots = Array.from(parentByName.entries())
    .filter(([name, parentName]) => !parentName || !parentByName.has(parentName))
    .map(([name]) => name);

  if (roots.length !== 1) return null;

  const root = roots[0];
  const hasChildren =
    orgUnits.some((name) => name.startsWith(`${root} / `)) ||
    hierarchy.some((unit) => unit.parentName === root);

  return hasChildren ? root : null;
}

export function getOrgUnitFilterOptions(
  orgUnits: string[],
  hiddenTopLevelUnit: string | null
): string[] {
  // Keep the root unit as a selectable option; only child labels are shortened.
  return orgUnits;
}

export function formatOrgUnitDisplayName(unit: string, hiddenTopLevelUnit: string | null): string {
  return hiddenTopLevelUnit && unit.startsWith(`${hiddenTopLevelUnit} / `)
    ? unit.slice(hiddenTopLevelUnit.length + 3)
    : unit;
}

/** Backward-compatible name for filter controls; all display surfaces should use the shared formatter. */
export const formatOrgUnitFilterLabel = formatOrgUnitDisplayName;

/** Formats the leaf label while applying the shared hidden-root rule first. */
export function formatOrgUnitLeafLabel(unit: string, hiddenTopLevelUnit: string | null): string {
  const formatted = formatOrgUnitDisplayName(unit, hiddenTopLevelUnit);
  return formatted.split(' / ').pop() ?? formatted;
}
