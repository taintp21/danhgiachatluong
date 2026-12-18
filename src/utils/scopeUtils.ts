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

export function userHasScope(userScope: string | undefined | null, targetUnit: string): boolean {
  const target = targetUnit.trim().toLowerCase();
  if (!target) return false;
  return parseUserScopes(userScope).some((s) => s.toLowerCase() === target);
}


export function hasSystemWideScope(scope: string | undefined | null): boolean {
  const allowed = new Set(['toàn hệ thống', 'toàn đơn vị']);
  return parseUserScopes(scope).some((item) => allowed.has(item.toLowerCase()));
}

export function scopesOverlap(
  firstScope: string | undefined | null,
  secondScope: string | undefined | null,
): boolean {
  const first = new Set(parseUserScopes(firstScope).map((item) => item.toLowerCase()));
  return parseUserScopes(secondScope).some((item) => first.has(item.toLowerCase()));
}
