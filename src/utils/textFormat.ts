/** Chuẩn hóa tên đơn vị để đối chiếu dữ liệu nhập Excel, không dùng để đổi tên dữ liệu đang lưu. */
export function normalizeOrgUnitLookupName(value: unknown): string {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLocaleLowerCase('vi-VN')
    .replace(/\bki\b/g, 'ky')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

export function capitalizeSentence(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return '';
  return trimmed
    .replace(/^(\p{L})/u, (ch) => ch.toLocaleUpperCase('vi-VN'))
    .replace(
      /([.!?]\s+)(\p{L})/gu,
      (_, sep: string, ch: string) => `${sep}${ch.toLocaleUpperCase('vi-VN')}`
    );
}

export function capitalizePersonName(value: string): string {
  return value.trim().replace(/\s+/g, ' ');
}

/** Tên đăng nhập luôn được lưu và gửi đi ở dạng chữ thường, không có khoảng trắng đầu/cuối. */
export function normalizeUsername(value: string): string {
  return String(value ?? '')
    .trim()
    .toLowerCase();
}

/** Tên đăng nhập: tối thiểu 6 ký tự ASCII in được, không dấu và không khoảng trắng. */
export function validateUsername(value: string): string | null {
  const username = String(value ?? '');
  if (username.length < 6) return 'Tên đăng nhập phải có ít nhất 6 ký tự.';
  if (!/^[\x21-\x7E]+$/.test(username)) {
    return 'Tên đăng nhập không được chứa dấu hoặc khoảng trắng.';
  }
  return null;
}

/** Họ và tên không được vượt quá 30 ký tự Unicode. */
export function validateFullName(value: string): string | null {
  const name = String(value ?? '').trim();
  if (!name) return 'Họ và tên không được để trống.';
  if (Array.from(name).length > 30) return 'Họ và tên không được vượt quá 30 ký tự.';
  return null;
}
