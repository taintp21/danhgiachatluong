type AnyRec = Record<string, any>;

const isStr = (v: unknown): v is string => typeof v === 'string' && v.length > 0;

/** Bóc lớp vỏ { key: {...}, systemLog } do phiên bản cũ lỡ lưu nhầm. */
function unwrap(item: unknown, key: string): AnyRec | null {
  if (!item || typeof item !== 'object') return null;
  const rec = item as AnyRec;
  if (rec.id === undefined && rec[key] && typeof rec[key] === 'object') {
    return rec[key] as AnyRec;
  }
  return rec;
}

function cleanList(list: unknown, key: string, isValid: (x: AnyRec) => boolean): AnyRec[] {
  if (!Array.isArray(list)) return [];
  const out: AnyRec[] = [];
  const seen = new Set<string>();
  for (const raw of list) {
    const item = unwrap(raw, key);
    if (!item || !isValid(item)) continue;
    const id = String(item.id);
    if (seen.has(id)) continue;
    seen.add(id);
    out.push(item);
  }
  return out;
}

/**
 * Làm sạch dữ liệu đọc từ localStorage / backend.
 * Trường nào hỏng hoàn toàn sẽ trả về undefined để app dùng dữ liệu mặc định.
 */
export function sanitizePersisted<T extends AnyRec>(p: T): T {
  const out: AnyRec = { ...p };

  if (p.users !== undefined) {
    const users = cleanList(p.users, 'user', (u) => isStr(u.id) && isStr(u.username)).map((u) => ({
      ...u,
      name: String(u.name ?? ''),
      scope: String(u.scope ?? ''),
      active: u.active ?? true,
    }));
    out.users = users.length > 0 ? users : undefined;
  }

  if (p.subjects !== undefined) {
    out.subjects = cleanList(
      p.subjects,
      'subject',
      (x) => isStr(x.id) && typeof x.name === 'string'
    );
  }

  if (p.criteria !== undefined) {
    const validCategories = new Set(['Tiêu chí chính', 'Tiêu chí phụ', 'Điểm cộng', 'Điểm trừ']);
    const criteria = cleanList(
      p.criteria,
      'criterion',
      (x) =>
        isStr(x.id) &&
        isStr(x.code) &&
        isStr(x.name) &&
        typeof x.desc === 'string' &&
        validCategories.has(String(x.cat ?? '')) &&
        Number.isFinite(Number(x.max)) &&
        Number.isFinite(Number(x.def)) &&
        isStr(x.levels)
    );
    out.criteria = criteria.length > 0 ? criteria : undefined;
  }

  if (p.systemLogs !== undefined) {
    out.systemLogs = cleanList(p.systemLogs, 'systemLog', (x) => isStr(x.id));
  }

  if (p.orgUnits !== undefined) {
    const units = Array.from(new Set((Array.isArray(p.orgUnits) ? p.orgUnits : []).filter(isStr)));
    out.orgUnits = units;
  }

  if (p.formula !== undefined) {
    let f: unknown = p.formula;
    if (f && typeof f === 'object' && 'formula' in (f as AnyRec)) f = (f as AnyRec).formula;
    out.formula = typeof f === 'string' ? f : undefined;
  }

  if (p.scores !== undefined) {
    out.scores = Array.isArray(p.scores)
      ? p.scores.filter((s: AnyRec) => s && typeof s === 'object' && isStr(s.subjectId))
      : undefined;
  }

  return out as T;
}
