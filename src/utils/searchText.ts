export function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .trim();
}

export function matchesSimpleQuery(query: string, fields: Array<string | undefined>): boolean {
  const normalizedQuery = normalizeText(query);
  if (!normalizedQuery) return true;
  const haystack = normalizeText(fields.filter(Boolean).join(' '));
  return normalizedQuery.split(/\s+/).every((token) => haystack.includes(token));
}
