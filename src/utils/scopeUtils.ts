export function parseUserScopes(scope: string | undefined | null): string[] {
  if (!scope) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const part of scope.split(',')) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(trimmed);
    }
  }
  return result;
}

export function formatUserScopes(scopes: string[]): string {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of scopes) {
    const trimmed = item.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(trimmed);
    }
  }
  return result.join(', ');
}

function normalizeScopePath(value: string): string {
  return value
    .split(' / ')
    .map((part) => part.trim())
    .filter(Boolean)
    .join(' / ')
    .toLocaleLowerCase('vi');
}

function isSameOrDescendantUnit(unit: string, parent: string): boolean {
  const normalizedUnit = normalizeScopePath(unit);
  const normalizedParent = normalizeScopePath(parent);
  return Boolean(
    normalizedUnit &&
    normalizedParent &&
    (normalizedUnit === normalizedParent || normalizedUnit.startsWith(`${normalizedParent} / `))
  );
}

export function userHasScope(userScope: string | undefined | null, targetUnit: string): boolean {
  const target = normalizeScopePath(targetUnit);
  if (!target) return false;
  return parseUserScopes(userScope).some((scope) => {
    const normalizedScope = normalizeScopePath(scope);
    return normalizedScope === 'toàn hệ thống' || normalizedScope === target;
  });
}

export function unitScopeIncludes(parentUnit: string, targetUnit: string): boolean {
  return isSameOrDescendantUnit(targetUnit, parentUnit);
}

export function userHasStrictlyHigherScope(
  userScope: string | undefined | null,
  targetUnit: string
): boolean {
  const target = normalizeScopePath(targetUnit);
  if (!target) return false;
  return parseUserScopes(userScope).some((scope) => {
    const parent = normalizeScopePath(scope);
    return parent === 'toàn hệ thống' || Boolean(parent && target.startsWith(`${parent} / `));
  });
}

export function userHasSuperiorScope(
  userScope: string | undefined | null,
  targetUnit: string
): boolean {
  const target = normalizeScopePath(targetUnit);
  if (!target) return false;
  return parseUserScopes(userScope).some((scope) => {
    const parent = normalizeScopePath(scope);
    return parent === 'toàn hệ thống' || target === parent || target.startsWith(`${parent} / `);
  });
}

export function hasSystemWideScope(scope: string | undefined | null): boolean {
  const allowed = new Set(['toàn hệ thống', 'chỉ huy trung đoàn']);
  return parseUserScopes(scope).some((item) => allowed.has(item.toLowerCase()));
}

export function scopesOverlap(
  firstScope: string | undefined | null,
  secondScope: string | undefined | null
): boolean {
  const first = parseUserScopes(firstScope);
  const second = parseUserScopes(secondScope);
  return first.some((firstUnit) =>
    second.some((secondUnit) => {
      const normalizedFirst = normalizeScopePath(firstUnit);
      const normalizedSecond = normalizeScopePath(secondUnit);
      return (
        normalizedFirst === 'toàn hệ thống' ||
        normalizedSecond === 'toàn hệ thống' ||
        normalizedFirst === normalizedSecond
      );
    })
  );
}
