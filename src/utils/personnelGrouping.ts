import type { SubjectRecord } from '../types/emulation';

export interface PersonnelUnitHierarchyNode {
  name: string;
  parentName: string | null;
}

export interface GroupedPersonnelUnit {
  unitName: string;
  items: SubjectRecord[];
  depth: number;
  totalItems: number;
}

export function buildPersonnelUnitGroups(
  pageItems: SubjectRecord[],
  sortMode: 'unit' | 'asc' | 'desc',
  unitHierarchy: PersonnelUnitHierarchyNode[],
  orgUnits: string[],
  collapsedUnits: Record<string, boolean>
): GroupedPersonnelUnit[] {
  const directItems = new Map<string, SubjectRecord[]>();
  if (sortMode !== 'unit') {
    return [{ unitName: '', items: pageItems, depth: 0, totalItems: pageItems.length }];
  }

  pageItems.forEach((item) => {
    const unitName = (item.group || '').trim() || 'Chưa phân đơn vị';
    const bucket = directItems.get(unitName);
    if (bucket) bucket.push(item);
    else directItems.set(unitName, [item]);
  });

  const hierarchyMap = new Map<string, string | null>();
  unitHierarchy.forEach(({ name, parentName }) => hierarchyMap.set(name, parentName));
  orgUnits.forEach((name) => {
    if (!hierarchyMap.has(name)) hierarchyMap.set(name, null);
  });
  directItems.forEach((_, name) => {
    if (name !== 'Chưa phân đơn vị' && !hierarchyMap.has(name)) hierarchyMap.set(name, null);
  });

  // Keep each unit containing current-page personnel and every ancestor in its path.
  const relevant = new Set<string>();
  directItems.forEach((_, name) => {
    if (name === 'Chưa phân đơn vị') return;
    let current: string | null = name;
    const seen = new Set<string>();
    while (current && !seen.has(current)) {
      seen.add(current);
      relevant.add(current);
      current = hierarchyMap.get(current) ?? null;
    }
  });

  const children = new Map<string | null, string[]>();
  hierarchyMap.forEach((parentName, name) => {
    const parent = parentName && hierarchyMap.has(parentName) ? parentName : null;
    const siblings = children.get(parent) ?? [];
    siblings.push(name);
    children.set(parent, siblings);
  });

  const ordered: Array<{ unitName: string; depth: number }> = [];
  const visited = new Set<string>();
  const append = (parentName: string | null, depth: number) => {
    (children.get(parentName) ?? []).forEach((name) => {
      if (visited.has(name)) return;
      visited.add(name);
      if (relevant.has(name)) ordered.push({ unitName: name, depth });
      append(name, depth + 1);
    });
  };
  append(null, 0);

  // Defensive fallback for malformed or cyclic hierarchy data.
  hierarchyMap.forEach((_, name) => {
    if (!visited.has(name)) {
      visited.add(name);
      if (relevant.has(name)) ordered.push({ unitName: name, depth: 0 });
      append(name, 1);
    }
  });

  const visible: GroupedPersonnelUnit[] = [];
  const hiddenByCollapsedAncestor = new Set<string>();
  ordered.forEach(({ unitName, depth }) => {
    const parentName = hierarchyMap.get(unitName) ?? null;
    if (parentName && hiddenByCollapsedAncestor.has(parentName)) {
      hiddenByCollapsedAncestor.add(unitName);
      return;
    }

    const isCollapsed = Boolean(collapsedUnits[unitName]);
    const items = directItems.get(unitName) ?? [];
    const descendantNames = new Set<string>();
    const collectDescendants = (parent: string) => {
      (children.get(parent) ?? []).forEach((child) => {
        if (descendantNames.has(child)) return;
        descendantNames.add(child);
        collectDescendants(child);
      });
    };
    collectDescendants(unitName);

    const totalItems =
      items.length +
      Array.from(descendantNames).reduce(
        (sum, child) => sum + (directItems.get(child)?.length ?? 0),
        0
      );
    visible.push({ unitName, items, depth, totalItems });
    if (isCollapsed) hiddenByCollapsedAncestor.add(unitName);
  });

  if (directItems.has('Chưa phân đơn vị')) {
    visible.push({
      unitName: 'Chưa phân đơn vị',
      items: directItems.get('Chưa phân đơn vị') ?? [],
      depth: 0,
      totalItems: directItems.get('Chưa phân đơn vị')?.length ?? 0,
    });
  }

  return visible;
}
