import { MILITARY_RANKS } from '../data/initialData';
import type { SubjectRecord, SubjectStatus } from '../types/emulation';
import { apiGetOrgUnitHierarchy } from './apiClient';
import { normalizeOrgUnitLookupName } from './textFormat';

export interface PersonnelImportRow {
  rowNumber: number;
  cells: string[];
  errors: string[];
  unitDisplay?: string;
}

export interface ParsedPersonnelExcel {
  preview: Array<Omit<SubjectRecord, 'id' | 'changes'>>;
  rows: PersonnelImportRow[];
}

type UnitHierarchyItem = { name: string; parentName: string | null };

export async function parsePersonnelExcelFile(
  file: File,
  subjects: SubjectRecord[],
  unitHierarchy: UnitHierarchyItem[],
  orgUnits: string[]
): Promise<ParsedPersonnelExcel | null> {
  const importHierarchy = unitHierarchy.length
    ? unitHierarchy
    : await apiGetOrgUnitHierarchy().catch(() => []);
  const ExcelJS = (await import('exceljs')).default;
  const buffer = await file.arrayBuffer();
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer);
  const worksheet = workbook.worksheets[0];
  if (!worksheet) return null;

  const preview: Array<Omit<SubjectRecord, 'id' | 'changes'>> = [];
  const rows: PersonnelImportRow[] = [];

  // Compare business identity fields, never Excel or database-generated IDs.
  const normalizeDuplicateField = (value: unknown) =>
    String(value ?? '')
      .normalize('NFC')
      .trim()
      .replace(/\s+/g, ' ')
      .toLocaleLowerCase('vi-VN');
  const duplicateKey = (
    subject: Pick<SubjectRecord, 'subjectCode' | 'name' | 'rank' | 'position' | 'group'>
  ) =>
    [
      subject.subjectCode,
      subject.name,
      subject.rank,
      subject.position,
      normalizeOrgUnitLookupName(subject.group),
    ]
      .map(normalizeDuplicateField)
      .join('|');

  const existingKeys = new Set(subjects.map(duplicateKey));
  const importedKeys = new Set<string>();
  const allowedStatuses: SubjectStatus[] = [
    'Đang hoạt động',
    'Mới tiếp nhận',
    'Đã chuyển công tác',
    'Ngừng quản lý',
  ];
  const normalizePersonnelGroup = (value: string): string => {
    const normalized = value
      .normalize('NFC')
      .trim()
      .replace(/\s+/g, ' ')
      .toLocaleUpperCase('vi-VN');
    if (
      normalized.includes('QUÂN NHÂN CHUYÊN NGHIỆP') ||
      /(?:^|[^A-Z0-9])QNCN(?:$|[^A-Z0-9])/.test(normalized)
    )
      return 'QNCN';
    if (normalized.includes('SĨ QUAN') || /(?:^|[^A-Z0-9])SQ(?:$|[^A-Z0-9])/.test(normalized))
      return 'SQ';
    return '';
  };

  worksheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    const cells = Array.from({ length: 7 }, (_, index) =>
      String(row.getCell(index + 1).text || '').trim()
    );
    if (cells.every((value) => !value)) return;

    const [codeValue, name, level, posOrLead, group, statusRaw, note] = cells;
    const subjectCode = normalizePersonnelGroup(codeValue);
    const status = (statusRaw || 'Đang hoạt động') as SubjectStatus;
    const rowErrors: string[] = [];

    if (!name) rowErrors.push('Thiếu Họ và tên');
    if (!subjectCode || !['SQ', 'QNCN'].includes(subjectCode)) {
      rowErrors.push('Nhóm không đúng danh mục');
    }
    if (!MILITARY_RANKS.includes(level as (typeof MILITARY_RANKS)[number])) {
      rowErrors.push('Cấp bậc không nằm trong danh mục');
    }

    let resolvedGroup = group;
    let unitDisplay = group;
    if (!group) {
      rowErrors.push('Thiếu thông tin đơn vị');
    } else {
      // Accept parent/child paths such as "Tiểu đoàn 93 / Đại đội 1".
      const pathParts = group
        .split(/\s*(?:\/|>|›|→)\s*/)
        .map((part) => part.trim())
        .filter(Boolean);
      const hierarchySource = importHierarchy.length
        ? importHierarchy
        : orgUnits.map((name) => ({ name, parentName: null as string | null }));
      // In a single-root tree, users may omit the top-level unit from the path.
      const rootUnits = hierarchySource.filter((unit) => !unit.parentName);
      const singleRoot = rootUnits.length === 1 ? rootUnits[0] : null;
      const normalizedParts = pathParts.map(normalizeOrgUnitLookupName);
      const normalizedRoot = singleRoot ? normalizeOrgUnitLookupName(singleRoot.name) : '';
      const lookupParts =
        singleRoot && normalizedParts[0] !== normalizedRoot
          ? [normalizedRoot, ...normalizedParts]
          : normalizedParts;

      const hierarchyByName = new Map<string, UnitHierarchyItem>();
      hierarchySource.forEach((unit) => {
        hierarchyByName.set(normalizeOrgUnitLookupName(unit.name), unit);
      });
      const getUnitPath = (unit: UnitHierarchyItem, seen = new Set<string>()): string[] => {
        const unitKey = normalizeOrgUnitLookupName(unit.name);
        if (seen.has(unitKey)) {
          const fallbackParts = unit.name.split(/\s*\/\s*/).filter(Boolean);
          return [fallbackParts[fallbackParts.length - 1] || unit.name];
        }
        seen.add(unitKey);

        // Current data stores full paths; older data may store a leaf and parentName.
        const storedParts = unit.name
          .split(/\s*\/\s*/)
          .map((part) => part.trim())
          .filter(Boolean);
        if (storedParts.length > 1) return storedParts;
        if (!unit.parentName) return [unit.name];

        const parent = hierarchyByName.get(normalizeOrgUnitLookupName(unit.parentName));
        return parent ? [...getUnitPath(parent, seen), unit.name] : [unit.name];
      };

      const leafKey = lookupParts[lookupParts.length - 1] ?? '';
      const leafCandidates = hierarchySource.filter((unit) => {
        const path = getUnitPath(unit);
        return normalizeOrgUnitLookupName(path[path.length - 1] ?? unit.name) === leafKey;
      });
      const matchingUnits = leafCandidates.filter((unit) => {
        if (lookupParts.length === 1) return true;
        const candidatePath = getUnitPath(unit).map(normalizeOrgUnitLookupName);
        return (
          candidatePath.length === lookupParts.length &&
          candidatePath.every((part, index) => part === lookupParts[index])
        );
      });

      if (matchingUnits.length === 1) {
        resolvedGroup = matchingUnits[0].name;
        unitDisplay = getUnitPath(matchingUnits[0]).join(' / ');
      } else if (matchingUnits.length > 1) {
        rowErrors.push(
          'Đường dẫn đơn vị “' +
            group +
            '” khớp với nhiều đơn vị trong hệ thống. Vui lòng nhập rõ đơn vị cha.'
        );
      } else if (leafCandidates.length > 0 && lookupParts.length > 1) {
        const availablePaths = leafCandidates.map((unit) => getUnitPath(unit).join(' / '));
        rowErrors.push(
          'Đường dẫn “' +
            group +
            '” không khớp cây đơn vị. Đường dẫn hiện có: ' +
            availablePaths.join('; ') +
            '.'
        );
      } else {
        rowErrors.push('Không tồn tại đơn vị trong hệ thống: “' + group + '”');
      }
    }

    if (!allowedStatuses.includes(status)) rowErrors.push('Trạng thái không đúng danh mục');

    const candidate: Omit<SubjectRecord, 'id' | 'changes'> = {
      subjectCode,
      militaryCode: '',
      name,
      rank: level,
      orgLevel: '',
      position: posOrLead || '—',
      group: resolvedGroup,
      joined: '',
      status,
      note,
    };

    if (!rowErrors.length) {
      const key = duplicateKey(candidate);
      if (existingKeys.has(key)) {
        rowErrors.push(
          'Hồ sơ quân nhân đã tồn tại trong hệ thống (trùng tên, cấp bậc, chức vụ và đơn vị)'
        );
      } else if (importedKeys.has(key)) {
        rowErrors.push('Bị trùng với một dòng khác trong file Excel');
      } else {
        importedKeys.add(key);
      }
    }

    rows.push({ rowNumber, cells, errors: rowErrors, unitDisplay });
    if (!rowErrors.length) preview.push(candidate);
  });

  return { preview, rows };
}
