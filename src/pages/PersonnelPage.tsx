import React, { useEffect, useMemo, useRef, useState } from 'react';
import type ExcelJS from 'exceljs';
import {
  ArrowRightLeft,
  ArrowUpDown,
  Award,
  BadgeCheck,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Download,
  Filter,
  LoaderCircle,
  FileEdit,
  Footprints,
  Pencil,
  Search,
  Upload,
  User,
  Users,
  UserPlus,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { Layout } from '../components/Layout';
import { Pagination } from '../components/Pagination';
import { Modal } from '../components/Modal';
import { useAppData } from '../context/AppDataContext';
import { INDIVIDUAL_SUBJECT_CODES, MILITARY_RANKS } from '../data/initialData';
import type { SubjectRecord, SubjectStatus, SubjectType } from '../types/emulation';
import { normalizeOrgUnitLookupName } from '../utils/textFormat';
import { apiGetOrgUnitHierarchy } from '../utils/apiClient';

function formatDateVN(iso: string): string {
  if (!iso || !iso.includes('-')) return iso || '';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

function getMainSubjectCode(p: SubjectRecord): string {
  if (p.subjectCode) return p.subjectCode;
  if (p.type === 'Tập thể' || p.id.startsWith('TT-')) return 'TT';
  if (p.id.startsWith('HSQ-BS')) return 'HSQ-BS';
  if (p.id.startsWith('QNCN')) return 'QNCN';
  return 'SQ';
}

function getDisplayMilitaryCode(p: SubjectRecord): string {
  return p.militaryCode ?? '';
}

export function PersonnelPage() {
  const {
    subjects,
    orgUnits,
    currentUser,
    isAdmin,
    addSubject,
    transferSubject,
    archiveSubject,
    deleteSubject,
    deleteSubjects,
    navigate,
    showToast,
  } = useAppData();

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [isSearchLoading, setIsSearchLoading] = useState(false);

  // Chỉ bắt đầu tìm kiếm sau khi người dùng ngừng nhập một khoảng ngắn.
  // Hiện trạng thái loading sau thời gian chờ, rồi mới cập nhật kết quả.
  useEffect(() => {
    if (search === debouncedSearch) {
      setIsSearchLoading(false);
      return;
    }
    let loadingTimer: number | undefined;
    const debounceTimer = window.setTimeout(() => {
      setIsSearchLoading(true);
      loadingTimer = window.setTimeout(() => {
        setDebouncedSearch(search);
        setIsSearchLoading(false);
      }, 180);
    }, 350);
    return () => {
      window.clearTimeout(debounceTimer);
      if (loadingTimer !== undefined) window.clearTimeout(loadingTimer);
    };
  }, [search, debouncedSearch]);
  const [typeFilter, setTypeFilter] = useState('all');
  const [codeFilter, setCodeFilter] = useState('all');
  const [groupFilter, setGroupFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortField, setSortField] = useState<'id' | 'name'>('id');
  const [sortAsc, setSortAsc] = useState(true);
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [collapsedUnits, setCollapsedUnits] = useState<Record<string, boolean>>({});
  const [unitHierarchy, setUnitHierarchy] = useState<Array<{ name: string; parentName: string | null }>>([]);

  useEffect(() => {
    let active = true;
    apiGetOrgUnitHierarchy()
      .then((items) => { if (active) setUnitHierarchy(items); })
      .catch(() => { if (active) setUnitHierarchy(orgUnits.map((name) => ({ name, parentName: null }))); });
    return () => { active = false; };
  }, [orgUnits]);
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);
  const [draftTypeFilter, setDraftTypeFilter] = useState('all');
  const [draftCodeFilter, setDraftCodeFilter] = useState('all');
  const [draftGroupFilter, setDraftGroupFilter] = useState('all');
  const [draftStatusFilter, setDraftStatusFilter] = useState('all');
  const [importHelpOpen, setImportHelpOpen] = useState(false);
  const [importLoading, setImportLoading] = useState<'reading' | 'saving' | null>(null);
  const [importProgress, setImportProgress] = useState<{ current: number; total: number; imported: number; failed: number } | null>(null);
  const [pendingImport, setPendingImport] = useState<Array<Omit<SubjectRecord, 'id' | 'changes'>>>([]);
  const [importFileName, setImportFileName] = useState('');
  const [importRows, setImportRows] = useState<Array<{ rowNumber: number; cells: string[]; errors: string[]; unitDisplay?: string }>>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!filterDrawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFilterDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [filterDrawerOpen]);

  const activeFilterCount = [typeFilter, codeFilter, groupFilter, statusFilter].filter(
    (v) => v !== 'all',
  ).length;

  const openFilterDrawer = () => {
    setDraftTypeFilter(typeFilter);
    setDraftCodeFilter(codeFilter);
    setDraftGroupFilter(groupFilter);
    setDraftStatusFilter(statusFilter);
    setFilterDrawerOpen(true);
  };

  const handleApplyFilters = () => {
    setTypeFilter(draftTypeFilter);
    setCodeFilter(draftCodeFilter);
    setGroupFilter(draftGroupFilter);
    setStatusFilter(draftStatusFilter);
    setFilterDrawerOpen(false);
  };

  const handleResetDraftFilters = () => {
    setDraftTypeFilter('all');
    setDraftCodeFilter('all');
    setDraftGroupFilter('all');
    setDraftStatusFilter('all');
  };

  // Transfer Modal state
  const [transferTarget, setTransferTarget] = useState<SubjectRecord | null>(null);
  const [trDate, setTrDate] = useState('2026-11-30');
  const [trDest, setTrDest] = useState('');
  const [trReason, setTrReason] = useState('');

  // Archive Modal state
  const [archiveTarget, setArchiveTarget] = useState<SubjectRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SubjectRecord | null>(null);
  const [selectedSubjectIds, setSelectedSubjectIds] = useState<string[]>([]);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);

  const scopedSubjects = useMemo(() => {
    if (isAdmin) return subjects;
    const allowed = new Set((currentUser?.scope ?? '').split(',').map((v) => v.trim().toLocaleLowerCase('vi')).filter(Boolean));
    return subjects.filter((subject) => allowed.has((subject.group ?? '').trim().toLocaleLowerCase('vi')));
  }, [subjects, currentUser?.scope, isAdmin]);

  const kpis = useMemo(() => {
    const indivSubjects = scopedSubjects.filter((s) => s.type === 'Cá nhân');
    const isSubjectActive = (s: SubjectRecord) =>
      s.status === 'Đang hoạt động' || s.status === 'Mới tiếp nhận';
    const sqList = indivSubjects.filter((s) => getMainSubjectCode(s) === 'SQ');
    const qncnList = indivSubjects.filter((s) => getMainSubjectCode(s) === 'QNCN');
    const hsqList = indivSubjects.filter((s) => getMainSubjectCode(s) === 'HSQ-BS');

    return {
      totalCount: scopedSubjects.length,
      totalActive: scopedSubjects.filter(isSubjectActive).length,
      sqCount: sqList.length,
      sqActive: sqList.filter(isSubjectActive).length,
      qncnCount: qncnList.length,
      qncnActive: qncnList.filter(isSubjectActive).length,
      hsqCount: hsqList.length,
      hsqActive: hsqList.filter(isSubjectActive).length,
    };
  }, [scopedSubjects]);

  const filtered = useMemo(() => {
    const q = debouncedSearch.toLowerCase().trim();
    return scopedSubjects
      .filter((p) => {
        const mainCode = getMainSubjectCode(p);
        const displayCode = getDisplayMilitaryCode(p);
        const matchQ =
          !q ||
          displayCode.toLowerCase().includes(q) ||
          mainCode.toLowerCase().includes(q) ||
          p.name.toLowerCase().includes(q) ||
          (p.position || '').toLowerCase().includes(q);
        const matchT = typeFilter === 'all' || p.type === typeFilter;
        const matchC = codeFilter === 'all' || mainCode === codeFilter;
        const matchG = groupFilter === 'all' || p.group === groupFilter;
        const matchS = statusFilter === 'all' || p.status === statusFilter;
        return matchQ && matchT && matchC && matchG && matchS;
      })
      .sort((a, b) => {
        const valA =
          sortField === 'id'
            ? getDisplayMilitaryCode(a) || getMainSubjectCode(a)
            : a[sortField] || '';
        const valB =
          sortField === 'id'
            ? getDisplayMilitaryCode(b) || getMainSubjectCode(b)
            : b[sortField] || '';
        return sortAsc ? valA.localeCompare(valB, 'vi') : valB.localeCompare(valA, 'vi');
      });
  }, [scopedSubjects, debouncedSearch, typeFilter, codeFilter, groupFilter, statusFilter, sortField, sortAsc]);

  const selectedSubjectsForDelete = selectedSubjectIds
    .map((id) => subjects.find((subject) => subject.id === id))
    .filter((subject): subject is SubjectRecord => Boolean(subject));
  const allFilteredSelected = filtered.length > 0 && filtered.every((subject) => selectedSubjectIds.includes(subject.id));
  const toggleSelectAllFiltered = (checked: boolean) => {
    const filteredIds = new Set(filtered.map((subject) => subject.id));
    setSelectedSubjectIds((prev) => checked
      ? [...new Set([...prev, ...filteredIds])]
      : prev.filter((id) => !filteredIds.has(id)));
  };
  const toggleSubjectSelection = (id: string, checked: boolean) => {
    setSelectedSubjectIds((prev) => checked
      ? (prev.includes(id) ? prev : [...prev, id])
      : prev.filter((selectedId) => selectedId !== id));
  };

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  useEffect(() => { setPage(1); }, [debouncedSearch, typeFilter, codeFilter, groupFilter, statusFilter]);

  useEffect(() => {
    const currentIds = new Set(subjects.map((subject) => subject.id));
    setSelectedSubjectIds((prev) => {
      const next = prev.filter((id) => currentIds.has(id));
      return next.length === prev.length ? prev : next;
    });
  }, [subjects]);

  const groupedUnits = useMemo(() => {
    const directItems = new Map<string, SubjectRecord[]>();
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

    // Keep each unit that contains current-page personnel, plus every ancestor
    // needed to show the full parent > child > grandchild path.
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
    children.forEach((names) => names.sort((a, b) => a.localeCompare(b, 'vi')));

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
    // Defensive fallback for malformed/cyclic hierarchy data.
    hierarchyMap.forEach((_, name) => {
      if (!visited.has(name)) {
        visited.add(name);
        if (relevant.has(name)) ordered.push({ unitName: name, depth: 0 });
        append(name, 1);
      }
    });

    const visible: Array<{ unitName: string; items: SubjectRecord[]; depth: number; totalItems: number }> = [];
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
      const totalItems = items.length + Array.from(descendantNames).reduce(
        (sum, child) => sum + (directItems.get(child)?.length ?? 0), 0,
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
  }, [pageItems, orgUnits, unitHierarchy, collapsedUnits]);

  const toggleUnitCollapse = (unitName: string) => {
    setCollapsedUnits((prev) => ({
      ...prev,
      [unitName]: !prev[unitName],
    }));
  };

  const openAdd = () => {
    navigate('personnel-form');
  };

  const handleExportExcel = async () => {
    const ExcelJS = (await import('exceljs')).default;
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Danh sách quân nhân');
    ws.columns = [
      { header: 'Loại đối tượng', key: 'type', width: 16 },
      { header: 'Đối tượng', key: 'subjectCode', width: 14 },
      { header: 'Họ và tên', key: 'name', width: 28 },
      { header: 'Cấp bậc', key: 'level', width: 22 },
      { header: 'Chức vụ', key: 'position', width: 24 },
      { header: 'Đơn vị', key: 'group', width: 24 },
      { header: 'Trạng thái', key: 'status', width: 20 },
      { header: 'Ghi chú', key: 'note', width: 30 },
    ];
    const headerRow = ws.getRow(1);
    headerRow.height = 24;
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF217346' } };
    headerRow.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    headerRow.eachCell((cell) => { cell.border = { bottom: { style: 'medium', color: { argb: 'FF185C37' } } }; });
    filtered.forEach((p) => {
      const row = ws.addRow({
        type: p.type,
        subjectCode: getMainSubjectCode(p),
        name: p.name,
        level: p.type === 'Tập thể' ? '' : p.rank,
        position: p.type === 'Tập thể' ? p.collectiveLead || '' : p.position,
        group: p.group,
        status: p.status,
        note: p.note || '',
      });
      row.eachCell((cell) => {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: row.number % 2 === 0 ? 'FFEAF3ED' : 'FFFFFFFF' } };
        cell.border = { bottom: { style: 'hair', color: { argb: 'FFD5E5DA' } } };
        cell.alignment = { vertical: 'middle', wrapText: true };
      });
    });
    const buffer = await wb.xlsx.writeBuffer();
    const blob = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'danh-sach-quan-nhan.xlsx';
    a.click();
    URL.revokeObjectURL(url);
    showToast(
      `Đã xuất ${filtered.length} đối tượng. Tệp đã được tải xuống thư mục Downloads.`,
      'success',
    );
  };

  const handleImportExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImportLoading('reading');
    setImportHelpOpen(true);
    try {
      const importHierarchy = unitHierarchy.length
        ? unitHierarchy
        : await apiGetOrgUnitHierarchy().catch(() => []);
      const ExcelJS = (await import('exceljs')).default;
      const buffer = await file.arrayBuffer();
      const wb = new ExcelJS.Workbook();
      await wb.xlsx.load(buffer);
      const ws = wb.worksheets[0];
      if (!ws) {
        showToast('File Excel không có dữ liệu.', 'error');
        return;
      }
      const preview: Array<Omit<SubjectRecord, 'id' | 'changes'>> = [];
      const rows: Array<{ rowNumber: number; cells: string[]; errors: string[] }> = [];
      // So sánh theo thông tin nhận diện nghiệp vụ, không dùng ID Excel hoặc ID DB.
      const normalizeDuplicateField = (value: unknown) => String(value ?? '')
        .normalize('NFC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('vi-VN');
      const duplicateKey = (subject: Pick<SubjectRecord, 'type' | 'subjectCode' | 'name' | 'rank' | 'position' | 'collectiveLead' | 'group'>) =>
        [subject.type, subject.subjectCode, subject.name, subject.rank,
          subject.type === 'Cá nhân' ? subject.position : subject.collectiveLead,
          normalizeOrgUnitLookupName(subject.group)]
          .map(normalizeDuplicateField).join('|');
      const existingKeys = new Set(subjects.map(duplicateKey));
      const importedKeys = new Set<string>();
      const allowedTypes = ['Cá nhân', 'Tập thể'];
      const allowedStatuses: SubjectStatus[] = ['Đang hoạt động', 'Mới tiếp nhận', 'Đã chuyển công tác', 'Ngừng quản lý'];
      const codeMap: Record<string, string> = {
        'SQ': 'SQ', 'SĨ QUAN (SQ)': 'SQ', 'SĨ QUAN': 'SQ',
        'QNCN': 'QNCN', 'QUÂN NHÂN CHUYÊN NGHIỆP (QNCN)': 'QNCN', 'QUÂN NHÂN CHUYÊN NGHIỆP': 'QNCN',
        'HSQ-BS': 'HSQ-BS', 'HẠ SĨ QUAN - BINH SĨ (HSQ-BS)': 'HSQ-BS', 'HẠ SĨ QUAN - BINH SĨ': 'HSQ-BS',
        'TT': 'TT', 'TẬP THỂ': 'TT',
      };
      ws.eachRow((row, rowNumber) => {
        if (rowNumber === 1) return;
        const cells = Array.from({ length: 8 }, (_, index) => String(row.getCell(index + 1).text || '').trim());
        if (cells.every((value) => !value)) return;
        const [typeRaw, codeValue, name, level, posOrLead, group, statusRaw, note] = cells;
        const type = allowedTypes.includes(typeRaw) ? typeRaw as SubjectType : null;
        const codeRaw = codeValue.toLocaleUpperCase('vi-VN');
        const subjectCode = codeMap[codeRaw] || '';
        const status = (statusRaw || 'Đang hoạt động') as SubjectStatus;
        const rowErrors: string[] = [];
        if (!type) rowErrors.push('Loại đối tượng phải là Cá nhân hoặc Tập thể');
        if (!name) rowErrors.push('Thiếu Họ và tên');
        if (!subjectCode || (type === 'Cá nhân' && !['SQ','QNCN','HSQ-BS'].includes(subjectCode)) || (type === 'Tập thể' && subjectCode !== 'TT')) rowErrors.push('Đối tượng không đúng danh mục');
        if (type === 'Cá nhân' && !MILITARY_RANKS.includes(level as typeof MILITARY_RANKS[number])) rowErrors.push('Cấp bậc không nằm trong danh mục');
        let resolvedGroup = group;
        let unitDisplay = group;
        if (!group) {
          rowErrors.push('Thiếu thông tin đơn vị');
        } else {
          // Chấp nhận đường dẫn cha/con như "Tiểu đoàn 93 / Đại đội 1".
          // Chuẩn hóa dấu phân cách và tên để không phụ thuộc khoảng trắng, dấu câu hay kiểu chữ.
          const pathParts = group.split(/\s*(?:\/|>|›|→)\s*/).map((part) => part.trim()).filter(Boolean);
          const hierarchySource = importHierarchy.length
            ? importHierarchy
            : orgUnits.map((name) => ({ name, parentName: null as string | null }));
          // Nếu toàn hệ thống chỉ có một gốc cây, cho phép người dùng bỏ qua tên đơn vị cấp cao nhất.
          const rootUnits = hierarchySource.filter((unit) => !unit.parentName);
          const singleRoot = rootUnits.length === 1 ? rootUnits[0] : null;
          const normalizedParts = pathParts.map(normalizeOrgUnitLookupName);
          const normalizedRoot = singleRoot ? normalizeOrgUnitLookupName(singleRoot.name) : '';
          const lookupParts = singleRoot && normalizedParts[0] !== normalizedRoot
            ? [normalizedRoot, ...normalizedParts]
            : normalizedParts;
          const hierarchyByName = new Map<string, { name: string; parentName: string | null }[]>();
          hierarchySource.forEach((unit) => {
            const key = normalizeOrgUnitLookupName(unit.name);
            const entries = hierarchyByName.get(key) ?? [];
            entries.push(unit);
            hierarchyByName.set(key, entries);
          });
          const getUnitPath = (unit: { name: string; parentName: string | null }): string[] => {
            const path: string[] = [];
            const seen = new Set<string>();
            let current: { name: string; parentName: string | null } | undefined = unit;
            while (current) {
              const key = normalizeOrgUnitLookupName(current.name);
              if (seen.has(key)) break;
              seen.add(key);
              path.unshift(current.name);
              if (!current.parentName) break;
              const parentEntries = hierarchyByName.get(normalizeOrgUnitLookupName(current.parentName)) ?? [];
              current = parentEntries.find((entry) => entry.name === current?.parentName) ?? parentEntries[0];
            }
            return path;
          };
          const leafKey = lookupParts[lookupParts.length - 1] ?? '';
          const leafCandidates = hierarchySource.filter((unit) => normalizeOrgUnitLookupName(unit.name) === leafKey);
          const matchingUnits = leafCandidates.filter((unit) => {
            if (lookupParts.length === 1) return true;
            const candidatePath = getUnitPath(unit).map(normalizeOrgUnitLookupName);
            return candidatePath.length === lookupParts.length
              && candidatePath.every((part, index) => part === lookupParts[index]);
          });
          if (matchingUnits.length === 1) {
            resolvedGroup = matchingUnits[0].name;
            unitDisplay = getUnitPath(matchingUnits[0]).join(' / ');
          } else if (matchingUnits.length > 1) {
            rowErrors.push(`Đường dẫn đơn vị “${group}” khớp với nhiều đơn vị trong hệ thống. Vui lòng nhập rõ đơn vị cha.`);
          } else if (leafCandidates.length > 0 && lookupParts.length > 1) {
            const availablePaths = leafCandidates.map((unit) => getUnitPath(unit).join(' / '));
            rowErrors.push(`Đường dẫn “${group}” không khớp cây đơn vị. Đường dẫn hiện có: ${availablePaths.join('; ')}.`);
          } else {
            rowErrors.push(`Không tồn tại đơn vị trong hệ thống: “${group}”`);
          }
        }
        if (!allowedStatuses.includes(status)) rowErrors.push('Trạng thái không đúng danh mục');
        const candidate: Omit<SubjectRecord, 'id' | 'changes'> = {
          subjectCode, militaryCode: '', type: type!, name,
          rank: type === 'Cá nhân' ? level : '', orgLevel: '',
          position: type === 'Cá nhân' ? posOrLead || '—' : '—',
          collectiveLead: type === 'Tập thể' ? posOrLead : '',
          group: resolvedGroup, joined: '', status, note,
        };
        if (!rowErrors.length) {
          const key = duplicateKey(candidate);
          if (existingKeys.has(key)) {
            rowErrors.push('Đối tượng đã tồn tại trong hệ thống (trùng loại đối tượng, tên, cấp bậc, chức vụ và đơn vị)');
          } else if (importedKeys.has(key)) {
            rowErrors.push('Bị trùng với một dòng khác trong file Excel');
          } else {
            importedKeys.add(key);
          }
        }
        rows.push({ rowNumber, cells, errors: rowErrors, unitDisplay });
        if (rowErrors.length) return;
        preview.push(candidate);
      });
      setImportFileName(file.name);
      setImportRows(rows);
      setPendingImport(preview);
      const errorCount = rows.filter((row) => row.errors.length > 0).length;
      if (errorCount) showToast(`Đã đọc ${rows.length} dòng: ${preview.length} hợp lệ, ${errorCount} dòng lỗi. Xem chi tiết trong bảng xem trước.`, 'error');
      else if (!preview.length) showToast('File không có dòng dữ liệu để nhập.', 'error');
    } catch {
      showToast('Không thể đọc file Excel. Vui lòng kiểm tra đúng định dạng .xlsx.', 'error');
      setImportHelpOpen(false);
    } finally {
      setImportLoading(null);
    }
  };

  const clearSelectedImportFile = () => {
    setPendingImport([]);
    setImportRows([]);
    setImportFileName('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const confirmImportExcel = async () => {
    const total = pendingImport.length;
    setImportLoading('saving');
    setImportProgress({ current: 0, total, imported: 0, failed: 0 });
    let imported = 0;
    let failed = 0;
    try {
      for (let index = 0; index < total; index += 1) {
        const res = await addSubject(pendingImport[index], { suppressLoading: true });
        if (res.ok) imported += 1;
        else failed += 1;
        setImportProgress({ current: index + 1, total, imported, failed });
      }
      const summary = imported
        ? 'Đã nhập ' + imported + ' đối tượng từ file Excel' + (failed ? ', ' + failed + ' dòng không nhập được' : '') + '.'
        : 'Không có dòng hợp lệ nào được nhập từ file Excel.';
      showToast(summary, imported ? 'success' : 'error');
      setPendingImport([]);
      setImportRows([]);
      setImportFileName('');
      setImportHelpOpen(false);
    } finally {
      setImportLoading(null);
      setImportProgress(null);
    }
  };

  const openEdit = (p: SubjectRecord) => {
    navigate('personnel-form', { subjectId: p.id });
  };

  const openTransfer = (p: SubjectRecord) => {
    setTransferTarget(p);
    const otherOrgs = orgUnits.filter((o) => o !== p.group);
    setTrDest(otherOrgs[0] || '__EXTERNAL__');
    setTrDate('2026-11-30');
    setTrReason('');
  };

  const handleConfirmTransfer = () => {
    if (!transferTarget) return;
    if (!trReason.trim()) {
      showToast('Vui lòng nhập lý do chuyển.', 'error');
      return;
    }
    transferSubject(transferTarget.id, formatDateVN(trDate), trDest, trReason.trim());
    if (trDest === '__EXTERNAL__') {
      showToast(
        `Đã chuyển công tác ${transferTarget.name}. Lịch sử điểm vẫn được giữ nguyên.`,
      );
    } else {
      showToast(
        `Đã điều chuyển ${transferTarget.name} sang ${trDest}. Lịch sử cũ được bảo toàn.`,
      );
    }
    setTransferTarget(null);
  };

  const handleConfirmArchive = () => {
    if (!archiveTarget) return;
    archiveSubject(archiveTarget.id);
    showToast(`Đã chuyển ${archiveTarget.name} sang trạng thái Ngừng quản lý.`);
    setArchiveTarget(null);
  };

  const statusTextCls = (st: SubjectStatus) => {
    if (st === 'Đang hoạt động') return 'text-success';
    if (st === 'Mới tiếp nhận') return 'text-primary';
    if (st === 'Đã chuyển công tác') return 'text-warning';
    return 'text-on-surface-variant';
  };

  const renderStatusIcon = (st: SubjectStatus) => {
    if (st === 'Đang hoạt động') return <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />;
    if (st === 'Mới tiếp nhận') return <UserPlus className="w-3.5 h-3.5 shrink-0" />;
    if (st === 'Đã chuyển công tác') return <ArrowRightLeft className="w-3.5 h-3.5 shrink-0" />;
    return <XCircle className="w-3.5 h-3.5 shrink-0" />;
  };

  return (
    <Layout title="Danh sách quân nhân">
      {/* Personnel quick filters */}
      <section aria-label="Quân số theo đối tượng" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
        <button
          type="button"
          onClick={() => {
            setCodeFilter('all'); 
            setTypeFilter('all');
          }}
          className={`group h-full text-left bg-surface-container-lowest border rounded-xl p-5 flex flex-col justify-between gap-3 shadow-xs transition-all duration-200 ease-out hover:-translate-y-1 hover:border-primary/70 hover:bg-surface-container-low/60 hover:shadow-lg active:translate-y-0 active:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
            codeFilter === 'all' && typeFilter === 'all'
              ? 'border-primary ring-1 ring-primary/20'
              : 'border-outline-variant'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-label text-[12px] font-medium text-on-surface-variant group-hover:text-primary transition-colors">Tất cả</span>
            <div className="w-8 h-8 rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0 transition-all duration-200 group-hover:scale-110"><Users className="w-4 h-4" /></div>
          </div>
          <p className="font-display text-[32px] leading-[38px] font-bold text-on-surface tabular-nums tracking-tight">{kpis.totalCount}</p>
          <p className="font-body text-[12px] text-on-surface-variant">{kpis.totalActive} đang hoạt động</p>
        </button>
        <button
          type="button"
          onClick={() => {
            setCodeFilter((prev) => (prev === 'SQ' ? 'all' : 'SQ')); 
            setTypeFilter('all');
          }}
          className={`group h-full text-left bg-surface-container-lowest border rounded-xl p-5 flex flex-col justify-between gap-3 shadow-xs transition-all duration-200 ease-out hover:-translate-y-1 hover:border-primary/70 hover:bg-surface-container-low/60 hover:shadow-lg active:translate-y-0 active:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
            codeFilter === 'SQ'
              ? 'border-primary ring-1 ring-primary/20'
              : 'border-outline-variant'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-label text-[12px] font-medium text-on-surface-variant group-hover:text-primary transition-colors">Sĩ quan (SQ)</span>
            <div className="w-8 h-8 rounded-lg bg-red-500/10 flex items-center justify-center shrink-0 transition-all duration-200 group-hover:scale-110"><svg className="w-4 h-4 text-amber-500 fill-amber-500" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" /></svg></div>
          </div>
          <p className="font-display text-[32px] leading-[38px] font-bold text-on-surface tabular-nums tracking-tight">{kpis.sqCount}</p>
          <p className="font-body text-[12px] text-on-surface-variant">{kpis.sqActive} đang hoạt động</p>
        </button>
        <button
          type="button"
          onClick={() => {
            setCodeFilter((prev) => (prev === 'QNCN' ? 'all' : 'QNCN')); 
            setTypeFilter('all');
          }}
          className={`group h-full text-left bg-surface-container-lowest border rounded-xl p-5 flex flex-col justify-between gap-3 shadow-xs transition-all duration-200 ease-out hover:-translate-y-1 hover:border-primary/70 hover:bg-surface-container-low/60 hover:shadow-lg active:translate-y-0 active:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
            codeFilter === 'QNCN'
              ? 'border-primary ring-1 ring-primary/20'
              : 'border-outline-variant'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-label text-[12px] font-medium text-on-surface-variant group-hover:text-primary transition-colors">Quân nhân chuyên nghiệp (QNCN)</span>
            <div className="w-8 h-8 rounded-lg bg-sky-500/10 flex items-center justify-center shrink-0 transition-all duration-200 group-hover:scale-110"><BadgeCheck className="w-4 h-4 text-sky-600 dark:text-sky-400" aria-hidden="true" /></div>
          </div>
          <p className="font-display text-[32px] leading-[38px] font-bold text-on-surface tabular-nums tracking-tight">{kpis.qncnCount}</p>
          <p className="font-body text-[12px] text-on-surface-variant">{kpis.qncnActive} đang hoạt động</p>
        </button>
        <button
          type="button"
          onClick={() => {
            setCodeFilter((prev) => (prev === 'HSQ-BS' ? 'all' : 'HSQ-BS')); 
            setTypeFilter('all');
          }}
          className={`group h-full text-left bg-surface-container-lowest border rounded-xl p-5 flex flex-col justify-between gap-3 shadow-xs transition-all duration-200 ease-out hover:-translate-y-1 hover:border-primary/70 hover:bg-surface-container-low/60 hover:shadow-lg active:translate-y-0 active:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
            codeFilter === 'HSQ-BS'
              ? 'border-primary ring-1 ring-primary/20'
              : 'border-outline-variant'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-label text-[12px] font-medium text-on-surface-variant group-hover:text-primary transition-colors">Hạ sĩ quan - Binh sĩ (HSQ-BS)</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 transition-all duration-200 group-hover:scale-110"><Footprints className="w-4 h-4" aria-hidden="true" /></div>
          </div>
          <p className="font-display text-[32px] leading-[38px] font-bold text-on-surface tabular-nums tracking-tight">{kpis.hsqCount}</p>
          <p className="font-body text-[12px] text-on-surface-variant">{kpis.hsqActive} đang hoạt động</p>
        </button>

      </section>

      {/* Search & Filter Toolbar */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4 shadow-xs">
        <div className="flex-1 min-w-[220px] max-w-md w-full">
          <label
            htmlFor="person-search"
            className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
          >
            Tìm kiếm đối tượng
          </label>
          <div className="relative">
            <Search className="w-4 h-4 text-outline absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              id="person-search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
              }}
              placeholder="Mã số, họ và tên, chức vụ..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13px] text-on-surface focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5 w-full sm:w-auto shrink-0 pt-2 border-t border-outline-variant/60 sm:pt-0 sm:border-t-0">
          {isAdmin && selectedSubjectIds.length > 0 && (
            <button
              type="button"
              onClick={() => setBulkDeleteOpen(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-error/40 bg-error/10 text-error font-label text-[13px] font-semibold hover:bg-error/15 transition-colors whitespace-nowrap"
            >
              <Trash2 className="w-4 h-4" />
              <span>Xóa đã chọn ({selectedSubjectIds.length})</span>
            </button>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx"
            onChange={handleImportExcel}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => { clearSelectedImportFile(); setImportHelpOpen(true); }}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#1D4ED8] bg-[#2563EB] text-white font-label text-[13px] font-semibold hover:bg-[#1D4ED8] hover:border-[#1E40AF] shadow-xs transition-colors whitespace-nowrap"
          >
            <Upload className="w-4 h-4 shrink-0" />
            <span>Nhập Excel</span>
          </button>
          <button
            type="button"
            onClick={handleExportExcel}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#185C37] bg-[#217346] text-white font-label text-[13px] font-semibold hover:bg-[#185C37] hover:border-[#13452A] shadow-xs transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>Xuất Excel</span>
          </button>
          <button
            type="button"
            onClick={openFilterDrawer}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-amber-500 bg-amber-400 text-amber-950 font-label text-[13px] font-semibold hover:bg-amber-500 shadow-xs transition-colors whitespace-nowrap"
          >
            <Filter className="w-4 h-4 shrink-0" />
            <span>Lọc</span>
            {activeFilterCount > 0 && (
              <span className="font-mono text-[12px] font-semibold tabular-nums">
                ({activeFilterCount})
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-[13px] font-medium hover:opacity-95 shadow-xs transition-all whitespace-nowrap"
          >
            <UserPlus className="w-4 h-4" />
            <span>Thêm mới</span>
          </button>
        </div>
      </section>

      {/* Personnel Table */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-surface-container-low/70 border-b border-outline-variant">
              <tr>
                {isAdmin && (
                  <th className="w-10 px-3 py-3 text-center">
                    <input
                      type="checkbox"
                      aria-label="Chọn tất cả hồ sơ trong kết quả lọc"
                      title="Chọn tất cả hồ sơ trong kết quả lọc"
                      checked={allFilteredSelected}
                      onChange={(event) => toggleSelectAllFiltered(event.target.checked)}
                      className="h-4 w-4 accent-primary cursor-pointer"
                    />
                  </th>
                )}
                <th className="px-4 py-3 font-label text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => {
                      if (sortField === 'id') setSortAsc((p) => !p);
                      else {
                        setSortField('id');
                        setSortAsc(true);
                      }
                    }}
                    className="inline-flex items-center gap-1 hover:text-on-surface"
                  >
                    <span>Đối tượng</span>
                    <ArrowUpDown className="w-3.5 h-3.5" />
                  </button>
                </th>
                <th className="px-4 py-3 font-label text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => {
                      if (sortField === 'name') setSortAsc((p) => !p);
                      else {
                        setSortField('name');
                        setSortAsc(true);
                      }
                    }}
                    className="inline-flex items-center gap-1 hover:text-on-surface"
                  >
                    <span>Họ và tên</span>
                    <ArrowUpDown className="w-3.5 h-3.5" />
                  </button>
                </th>
                <th className="px-4 py-3 font-label text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider whitespace-nowrap">
                  Loại đối tượng
                </th>
                <th className="px-4 py-3 font-label text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider whitespace-nowrap">
                  Cấp bậc
                </th>
                <th className="px-4 py-3 font-label text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider whitespace-nowrap">
                  Chức vụ
                </th>
                <th className="px-4 py-3 font-label text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider whitespace-nowrap">
                  Đơn vị
                </th>
                <th className="px-4 py-3 font-label text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider whitespace-nowrap">
                  Trạng thái
                </th>
                <th className="px-4 py-3 font-label text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider text-right whitespace-nowrap">
                  Thao tác
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/70">
              {isSearchLoading ? (
                <tr>
                  <td colSpan={isAdmin ? 9 : 8} className="px-4 py-12 text-center">
                    <div className="inline-flex items-center justify-center gap-2.5 text-[13px] text-on-surface-variant" role="status" aria-live="polite">
                      <LoaderCircle className="w-4 h-4 text-primary animate-spin" />
                      <span>Đang tìm kiếm quân nhân…</span>
                    </div>
                  </td>
                </tr>
              ) : groupedUnits.length === 0 ? (
                <tr>
                  <td
                    colSpan={isAdmin ? 9 : 8}
                    className="px-4 py-12 text-center font-body text-[14px] text-on-surface-variant"
                  >
                    Không có đối tượng nào khớp với điều kiện tìm kiếm.
                  </td>
                </tr>
              ) : (
                groupedUnits.map(({ unitName, items, depth, totalItems }) => {
                  const isCollapsed = Boolean(collapsedUnits[unitName]);
                  return (
                    <React.Fragment key={unitName}>
                      <tr className="bg-surface-container-low/80 border-t border-outline-variant/80 first:border-t-0">
                        <td colSpan={isAdmin ? 9 : 8} className="px-4 py-2.5">
                          <button
                            type="button"
                            onClick={() => toggleUnitCollapse(unitName)}
                            aria-expanded={!isCollapsed}
                            className="w-full flex items-center justify-between gap-3 text-left group"
                          >
                            <div className="inline-flex items-center gap-2 min-w-0" style={{ paddingLeft: depth * 22 }}>
                              {isCollapsed ? (
                                <ChevronRight className="w-4 h-4 text-on-surface-variant shrink-0" />
                              ) : (
                                <ChevronDown className="w-4 h-4 text-on-surface-variant shrink-0" />
                              )}
                              <Building2 className="w-4 h-4 text-primary shrink-0" />
                              <span className="font-title text-[13.5px] font-semibold text-on-surface group-hover:text-primary transition-colors truncate">
                                {unitName}
                              </span>
                            </div>
                            <span className="font-mono text-[12px] font-medium text-on-surface-variant tabular-nums shrink-0">
                              {totalItems} đối tượng
                            </span>
                          </button>
                        </td>
                      </tr>
                      {!isCollapsed &&
                        items.map((p) => {
                          const isArchived =
                            p.status === 'Đã chuyển công tác' || p.status === 'Ngừng quản lý';
                          const levelDisplay = p.type === 'Tập thể' ? '' : p.rank;
                          const detailRoute =
                            p.type === 'Tập thể' ? 'subject-detail' : 'personnel-detail';
                          return (
                            <tr
                              key={p.id}
                              className={`transition-colors duration-100 ${selectedSubjectIds.includes(p.id) ? 'bg-primary/5 hover:bg-primary/10' : 'hover:bg-surface-container-low/60'}`}
                            >
                              {isAdmin && (
                                <td className="px-3 py-3.5 text-center">
                                  <input
                                    type="checkbox"
                                    aria-label={`Chọn hồ sơ ${p.name}`}
                                    checked={selectedSubjectIds.includes(p.id)}
                                    onChange={(event) => toggleSubjectSelection(p.id, event.target.checked)}
                                    className="h-4 w-4 accent-primary cursor-pointer"
                                  />
                                </td>
                              )}
                              <td className="px-4 py-3.5 whitespace-nowrap">
                                <div className="inline-flex items-center gap-1.5">
                                  <span className="font-mono text-[11px] font-semibold text-primary">
                                    {getMainSubjectCode(p)}
                                  </span>
                                </div>
                              </td>
                              <td className="px-4 py-3.5 font-body text-[14px] text-on-surface font-medium whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => navigate(detailRoute, { subjectId: p.id })}
                                  className="hover:text-primary text-left transition-colors"
                                >
                                  {p.name}
                                </button>
                              </td>
                              <td className="px-4 py-3.5 whitespace-nowrap">
                                <span
                                  className={`font-body text-[13px] ${
                                    p.type === 'Tập thể'
                                      ? 'font-medium text-on-surface'
                                      : 'text-on-surface-variant'
                                  }`}
                                >
                                  {p.type}
                                </span>
                              </td>
                              <td className="px-4 py-3.5 font-body text-[13px] text-on-surface-variant whitespace-nowrap">
                                {levelDisplay}
                              </td>
                              <td className="px-4 py-3.5 font-body text-[13px] text-on-surface-variant whitespace-nowrap">
                                {p.position || '—'}
                              </td>
                              <td className="px-4 py-3.5 font-body text-[13px] text-on-surface-variant whitespace-nowrap">
                                {p.group}
                              </td>
                              <td className="px-4 py-3.5 whitespace-nowrap">
                                <span
                                  className={`inline-flex items-center gap-1.5 font-label text-[12px] font-medium ${statusTextCls(
                                    p.status,
                                  )}`}
                                >
                                  {renderStatusIcon(p.status)}
                                  <span>{p.status}</span>
                                </span>
                              </td>
                              <td className="px-4 py-3.5 text-right whitespace-nowrap">
                                <div className="inline-flex items-center justify-end gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => navigate('scoring', { subjectId: p.id })}
                                    disabled={isArchived}
                                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 font-label text-[11px] font-semibold text-info hover:text-info/80 transition-colors disabled:opacity-40 disabled:pointer-events-none"
                                    title="Chấm điểm thi đua cho đối tượng này"
                                  >
                                    <FileEdit className="w-3.5 h-3.5" />
                                    Chấm điểm
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => openEdit(p)}
                                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 font-label text-[11px] font-semibold text-amber-700 hover:text-amber-600 dark:text-amber-400 dark:hover:text-amber-300 transition-colors"
                                    title="Sửa hồ sơ quân nhân"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                    Sửa
                                  </button>
                                  {isAdmin && (
                                    <button
                                      type="button"
                                      onClick={() => setDeleteTarget(p)}
                                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 font-label text-[11px] font-semibold text-error hover:text-error/80 transition-colors"
                                      title="Xóa hồ sơ và dữ liệu chấm điểm liên quan"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                      Xóa
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {filtered.length > 0 && (
          <>
            <Pagination currentPage={safePage} totalPages={totalPages} totalItems={filtered.length} pageSize={pageSize} onPageChange={setPage} itemLabel="quân nhân" />
            <div className="px-4 py-3 border-t border-outline-variant bg-surface-container-low/40 flex flex-wrap items-center justify-between gap-2 text-[12.5px] font-body text-on-surface-variant">
            <span>
              Đã gom theo{' '}
              <span className="font-mono font-semibold text-on-surface">
                {groupedUnits.length}
              </span>{' '}
              nhóm đơn vị
            </span>
            <span>
              Tổng cộng{' '}
              <span className="font-mono font-semibold text-on-surface">
                {filtered.length}
              </span>{' '}
              đối tượng
            </span>
            </div>
          </>
        )}
      </section>

      {/* Transfer Modal */}
      <Modal
        open={transferTarget !== null}
        onClose={() => setTransferTarget(null)}
        title="Điều chuyển đơn vị / Chuyển công tác"
        subtitle="Chuyển cá nhân sang đơn vị đang hoạt động khác hoặc chuyển ra ngoài hệ thống. Toàn bộ lịch sử điểm thi đua vẫn được giữ nguyên."
        maxWidthClass="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setTransferTarget(null)}
              className="px-4 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface font-label text-[13px] font-medium hover:bg-surface-container-low transition-colors"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={handleConfirmTransfer}
              className="px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-[13px] font-medium hover:opacity-95 shadow-xs transition-all"
            >
              Xác nhận chuyển công tác
            </button>
          </>
        }
      >
        {transferTarget && (
          <div className="flex flex-col gap-4">
            <div className="bg-surface-container-low border border-outline-variant/60 rounded-lg p-3">
              <p className="font-label text-[12px] text-on-surface-variant">
                Cá nhân thực hiện
              </p>
              <p className="font-title text-[14px] font-semibold text-on-surface mt-0.5">
                {transferTarget.name} — Hiện tại: {transferTarget.group}
              </p>
            </div>
            <div>
              <label
                htmlFor="tr-date"
                className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
              >
                Ngày chuyển <span className="text-error">*</span>
              </label>
              <input
                type="date"
                id="tr-date"
                value={trDate}
                onChange={(e) => setTrDate(e.target.value)}
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[14px] py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
              />
            </div>
            <div>
              <label
                htmlFor="tr-dest"
                className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
              >
                Đơn vị tiếp nhận <span className="text-error">*</span>
              </label>
              <select
                id="tr-dest"
                value={trDest}
                onChange={(e) => setTrDest(e.target.value)}
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[14px] py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
              >
                {orgUnits.filter((o) => o !== transferTarget.group).map((o) => (
                  <option key={o} value={o}>
                    Điều chuyển nội bộ sang: {o}
                  </option>
                ))}
                <option value="__EXTERNAL__">Chuyển công tác ra ngoài hệ thống</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="tr-reason"
                className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
              >
                Lý do chuyển công tác <span className="text-error">*</span>
              </label>
              <textarea
                id="tr-reason"
                rows={2}
                value={trReason}
                onChange={(e) => setTrReason(e.target.value)}
                placeholder="Nhập lý do điều chuyển..."
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[14px] p-2.5 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
              />
            </div>
          </div>
        )}
      </Modal>

      {/* Archive ("Ngừng quản lý") Modal */}
      <Modal
        open={archiveTarget !== null}
        onClose={() => setArchiveTarget(null)}
        title="Xác nhận ngừng quản lý?"
        maxWidthClass="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setArchiveTarget(null)}
              className="px-4 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface font-label text-[13px] font-medium hover:bg-surface-container-low transition-colors"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={handleConfirmArchive}
              className="px-4 py-2 rounded-lg bg-error text-on-error font-label text-[13px] font-medium hover:opacity-95 shadow-xs transition-all"
            >
              Xác nhận ngừng quản lý
            </button>
          </>
        }
      >
        {archiveTarget && (
          <p className="font-body text-[14px] leading-relaxed text-on-surface-variant">
            Hồ sơ của {archiveTarget.name} sẽ chuyển sang trạng thái
            &quot;Ngừng quản lý&quot; và không hiển thị trong danh sách chấm điểm kỳ tới. Dữ
            liệu lịch sử vẫn được giữ nguyên.
          </p>
        )}
      </Modal>

      {/* Bulk Delete Confirmation Modal */}
      <Modal
        open={bulkDeleteOpen}
        onClose={() => setBulkDeleteOpen(false)}
        title="Xóa các hồ sơ đã chọn?"
        subtitle="Thao tác này không thể hoàn tác."
        maxWidthClass="max-w-lg"
        footer={
          <>
            <button type="button" onClick={() => setBulkDeleteOpen(false)} className="px-4 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface font-label text-[13px] font-medium hover:bg-surface-container-low transition-colors">Hủy</button>
            <button
              type="button"
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') e.preventDefault(); }}
              onClick={async (e) => {
                if (e.detail === 0) return;
                const ids = [...selectedSubjectIds];
                const result = await deleteSubjects(ids);
                if (result.ok) {
                  showToast(`Đã xóa ${ids.length} hồ sơ cùng dữ liệu chấm điểm liên quan.`);
                  setSelectedSubjectIds([]);
                  setBulkDeleteOpen(false);
                }
              }}
              className="px-4 py-2 rounded-lg bg-error text-on-error font-label text-[13px] font-semibold hover:opacity-95 shadow-xs transition-all"
            >Xác nhận xóa {selectedSubjectIds.length} hồ sơ</button>
          </>
        }
      >
        <div className="space-y-3 text-[13.5px] leading-relaxed text-on-surface-variant">
          <p>Bạn đang chọn <strong className="text-on-surface">{selectedSubjectsForDelete.length} hồ sơ</strong> sau đây:</p>
          <div className="max-h-56 overflow-y-auto rounded-lg border border-outline-variant bg-surface-container-low/50 divide-y divide-outline-variant/70">
            {selectedSubjectsForDelete.map((subject, index) => (
              <div key={subject.id} className="flex items-start gap-3 px-3 py-2.5">
                <span className="mt-0.5 w-6 shrink-0 text-right font-mono text-[11px] text-on-surface-variant">{index + 1}.</span>
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-on-surface">{subject.name}</p>
                  <p className="mt-0.5 text-[11px] text-on-surface-variant">
                    {[subject.rank, subject.position, subject.group].filter(Boolean).join(' · ') || 'Chưa có thông tin bổ sung'}
                  </p>
                </div>
              </div>
            ))}
          </div>
          <p>Toàn bộ hồ sơ trong danh sách, kết quả chấm điểm và lịch sử điểm gắn với từng hồ sơ sẽ bị xóa. Nhật ký hệ thống ghi nhận từng thao tác xóa vẫn được giữ lại.</p>
          <p className="text-error font-medium">Không thể khôi phục dữ liệu sau khi xác nhận.</p>
        </div>
      </Modal>

      {/* Permanent Delete Confirmation Modal */}
      <Modal
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        title="Xóa hồ sơ quân nhân?"
        subtitle="Thao tác này không thể hoàn tác."
        maxWidthClass="max-w-md"
        footer={
          <>
            <button type="button" onClick={() => setDeleteTarget(null)} className="px-4 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface font-label text-[13px] font-medium hover:bg-surface-container-low transition-colors">Hủy</button>
            <button
              type="button"
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') e.preventDefault(); }}
              onClick={async (e) => {
                if (e.detail === 0 || !deleteTarget) return;
                const target = deleteTarget;
                const result = await deleteSubject(target.id);
                if (result.ok) {
                  showToast(`Đã xóa hồ sơ ${target.name} cùng dữ liệu chấm điểm liên quan.`);
                  setDeleteTarget(null);
                }
              }}
              className="px-4 py-2 rounded-lg bg-error text-on-error font-label text-[13px] font-semibold hover:opacity-95 shadow-xs transition-all"
            >Xác nhận xóa</button>
          </>
        }
      >
        {deleteTarget && (
          <div className="space-y-3 text-[13.5px] leading-relaxed text-on-surface-variant">
            <p>Bạn sắp xóa hồ sơ <strong className="text-on-surface">{deleteTarget.name}</strong>.</p>
            <p>Toàn bộ kết quả chấm điểm và lịch sử điểm gắn với hồ sơ này cũng sẽ bị xóa. Nhật ký hệ thống ghi nhận thao tác xóa vẫn được giữ lại.</p>
          </div>
        )}
      </Modal>

      {/* Excel import guide and preview */}
      <Modal
        open={importHelpOpen}
        onClose={() => { setImportHelpOpen(false); clearSelectedImportFile(); }}
        title={importRows.length ? 'Xem trước dữ liệu Excel' : 'Hướng dẫn nhập file Excel'}
        subtitle={importRows.length ? importFileName : 'File .xlsx cần có đúng thứ tự cột như mẫu dưới đây. Dòng đầu tiên là tiêu đề.'}
        maxWidthClass="max-w-[calc(100vw-2rem)]"
        heightClass={importLoading ? "h-[calc(100vh-2rem)]" : ""}
        maxHeightClass="max-h-[calc(100vh-2rem)]"
        dismissible={!importLoading}
        footer={
          importLoading ? null : <>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => fileInputRef.current?.click()} className="px-4 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface text-[13px] font-medium hover:bg-surface-container-low">
                {importRows.length ? 'Thay file Excel' : 'Chọn file Excel'}
              </button>
              {importFileName && (
                <button type="button" onClick={clearSelectedImportFile} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-error text-[13px] font-medium hover:bg-error/10 transition-colors">
                  <Trash2 className="w-4 h-4" />
                  Xóa file đã chọn
                </button>
              )}
            </div>
            {pendingImport.length > 0 && <button type="button" onClick={confirmImportExcel} className="px-4 py-2 rounded-lg bg-primary text-on-primary text-[13px] font-semibold">Xác nhận nhập {pendingImport.length} dòng</button>}
          </>
        }
      >
        {importLoading === 'saving' && importProgress ? (
          <div className="min-h-64 flex flex-col items-center justify-center gap-5 px-4 text-center" role="status" aria-live="polite">
            <div className="w-full max-w-md space-y-3">
              <div className="flex items-end justify-between gap-3">
                <div className="text-left space-y-1">
                  <p className="text-[14px] font-semibold text-on-surface">Đang nhập dữ liệu vào hệ thống…</p>
                  <p className="text-[12.5px] text-on-surface-variant">Đang xử lý từng bản ghi, vui lòng không đóng cửa sổ.</p>
                </div>
                <span className="shrink-0 font-mono text-[20px] font-bold tabular-nums text-primary">{importProgress.current}/{importProgress.total}</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-container-high" role="progressbar" aria-valuemin={0} aria-valuemax={importProgress.total} aria-valuenow={importProgress.current}>
                <div className="h-full rounded-full bg-primary transition-[width] duration-150 ease-out" style={{ width: `${importProgress.total ? (importProgress.current / importProgress.total) * 100 : 0}%` }} />
              </div>
              <div className="flex items-center justify-between gap-3 text-[12px]">
                <span className="text-success">Thành công: {importProgress.imported}</span>
                <span className="text-error">Thất bại: {importProgress.failed}</span>
                <span className="text-on-surface-variant tabular-nums">{importProgress.total ? Math.round((importProgress.current / importProgress.total) * 100) : 0}%</span>
              </div>
            </div>
          </div>
        ) : importLoading === 'reading' ? (
          <div className="min-h-64 flex flex-col items-center justify-center gap-4 text-center" role="status" aria-live="polite">
            <LoaderCircle className="w-9 h-9 text-primary animate-spin" />
            <div className="space-y-1">
              <p className="text-[14px] font-semibold text-on-surface">Đang đọc và kiểm tra file Excel…</p>
              <p className="text-[12.5px] text-on-surface-variant">Vui lòng giữ cửa sổ này mở trong khi xử lý.</p>
            </div>
          </div>
        ) : importRows.length > 0 ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
              <span className="text-on-surface-variant">Đã đọc {importRows.length} dòng dữ liệu từ Excel</span>
              <div className="flex items-center gap-3">
                <span className="font-semibold text-success">{pendingImport.length} hợp lệ</span>
                <span className="font-semibold text-error">{importRows.filter((row) => row.errors.length > 0).length} lỗi</span>
              </div>
            </div>
            <div className="max-h-[55vh] overflow-auto rounded-lg border border-outline-variant">
              <table className="w-max min-w-[1050px] text-left text-[12px]">
                <thead className="sticky top-0 z-10 bg-surface-container text-on-surface-variant">
                  <tr>{['Dòng Excel','Loại đối tượng','Đối tượng','Họ và tên','Cấp bậc','Chức vụ','Đơn vị','Trạng thái','Ghi chú','Kết quả'].map((v) => <th key={v} className="px-3 py-2 font-semibold whitespace-nowrap">{v}</th>)}</tr>
                </thead>
                <tbody className="divide-y divide-outline-variant">
                  {importRows.map((row) => (
                    <tr key={row.rowNumber} className={row.errors.length ? 'bg-error/5' : ''}>
                      <td className="px-3 py-2 tabular-nums">{row.rowNumber}</td>
                      {row.cells.map((cell, index) => <td key={index} className="px-3 py-2 whitespace-nowrap">{index === 5 ? (row.unitDisplay || cell || '—') : (cell || '—')}</td>)}
                      <td className="px-3 py-2 min-w-[220px]">
                        {row.errors.length ? (
                          <ul className="space-y-1 text-error">
                            {row.errors.map((error, index) => (
                              <li key={index} className="flex items-start gap-1.5 leading-4">
                                <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                                <span>{error}</span>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-success">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Hợp lệ
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-[11px] text-on-surface-variant">Số dòng hiển thị là số dòng thực tế trong Excel, bao gồm dòng tiêu đề. Các dòng lỗi được giữ lại để đối chiếu nhưng sẽ không được nhập.</p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="overflow-x-auto rounded-lg border border-outline-variant">
              <table className="w-full text-left text-[12px] min-w-[760px]">
                <thead className="bg-surface-container text-on-surface-variant"><tr>{['Cột','Tên trường','Giới hạn dữ liệu'].map((v) => <th key={v} className="px-3 py-2 font-semibold">{v}</th>)}</tr></thead>
                <tbody className="divide-y divide-outline-variant">
                  {[
                    ['A','Loại đối tượng','Cá nhân; Tập thể'],
                    ['B','Đối tượng','Sĩ quan (SQ); Quân nhân chuyên nghiệp (QNCN); Hạ sĩ quan - Binh sĩ (HSQ-BS); Tập thể (TT)'],
                    ['C','Họ và tên','Nhập họ tên đầy đủ'],
                    ['D','Cấp bậc',`Cấp bậc cá nhân: ${MILITARY_RANKS.join(', ')}`],
                    ['E','Chức vụ','Tên chức vụ hoặc người đại diện'],
                    ['F','Đơn vị',orgUnits.join('; ')],
                    ['G','Trạng thái','Đang hoạt động; Mới tiếp nhận; Đã chuyển công tác; Ngừng quản lý'],
                    ['H','Ghi chú','Nội dung tự do'],
                  ].map((r) => <tr key={r[0]}><td className="px-3 py-2 font-mono">{r[0]}</td>{r.slice(1).map((v,i)=><td key={i} className="px-3 py-2">{v || '—'}{(r[0] === 'G' || r[0] === 'H') && i === 1 && <span className="block mt-1 text-[11px] text-on-surface-variant">(Có thể để trống)</span>}</td>)}</tr>)}
                </tbody>
              </table>
            </div>
            <p className="text-[12px] text-on-surface-variant">Các trường phải dùng đúng giá trị trong danh mục giới hạn ở trên. Có thể nhập tên đơn vị hoặc đường dẫn từ đơn vị cha đến đơn vị con, ví dụ: Tiểu đoàn 93 / Đại đội 1. Nếu hệ thống chỉ có một đơn vị cấp cao nhất, không cần nhập tên đơn vị đó ở đầu đường dẫn; hệ thống sẽ tự bổ sung và hiển thị đường dẫn đầy đủ trong bảng xem trước. Nếu có nhiều đơn vị cấp cao nhất, cần nhập rõ đường dẫn để tránh nhầm lẫn.</p>
          </div>
        )}
      </Modal>

      <AnimatePresence>
        {filterDrawerOpen && (
          <motion.div
            key="personnel-filter-drawer-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="fixed inset-0 z-50 flex justify-end"
            onClick={(e) => {
              if (e.target === e.currentTarget) setFilterDrawerOpen(false);
            }}
          >
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-labelledby="filter-drawer-title"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="w-full max-w-sm h-full bg-surface-container-lowest border-l border-outline-variant shadow-2xl flex flex-col"
            >
              <header className="px-5 py-4 border-b border-outline-variant flex items-start justify-between gap-3 shrink-0">
                <div>
                  <h2 id="filter-drawer-title" className="font-title text-[16px] font-semibold text-on-surface">
                    Bộ lọc đối tượng
                  </h2>
                  <p className="font-body text-[12.5px] text-on-surface-variant mt-0.5">
                    Chọn điều kiện lọc rồi nhấn Lưu để áp dụng
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setFilterDrawerOpen(false)}
                  aria-label="Đóng bộ lọc"
                  className="p-1.5 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low transition-colors shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </header>

              <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-4">
                <div>
                  <label
                    htmlFor="person-type-filter"
                    className="block font-label text-[12.5px] font-medium text-on-surface-variant mb-1.5"
                  >
                    Loại đối tượng
                  </label>
                  <select
                    id="person-type-filter"
                    value={draftTypeFilter}
                    onChange={(e) => setDraftTypeFilter(e.target.value)}
                    className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] text-on-surface py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
                  >
                    <option value="all">Tất cả loại</option>
                    <option value="Cá nhân">Cá nhân</option>
                    <option value="Tập thể">Tập thể</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="person-code-filter"
                    className="block font-label text-[12.5px] font-medium text-on-surface-variant mb-1.5"
                  >
                    Đối tượng
                  </label>
                  <select
                    id="person-code-filter"
                    value={draftCodeFilter}
                    onChange={(e) => setDraftCodeFilter(e.target.value)}
                    className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] text-on-surface py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
                  >
                    <option value="all">Tất cả đối tượng</option>
                    {INDIVIDUAL_SUBJECT_CODES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.label}
                      </option>
                    ))}
                    <option value="TT">TT – Tập thể / Đơn vị</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="person-group-filter"
                    className="block font-label text-[12.5px] font-medium text-on-surface-variant mb-1.5"
                  >
                    Đơn vị
                  </label>
                  <select
                    id="person-group-filter"
                    value={draftGroupFilter}
                    onChange={(e) => setDraftGroupFilter(e.target.value)}
                    className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] text-on-surface py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
                  >
                    <option value="all">Tất cả đơn vị</option>
                    {orgUnits.map((unit) => (
                      <option key={unit} value={unit}>
                        {unit}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="person-status-filter"
                    className="block font-label text-[12.5px] font-medium text-on-surface-variant mb-1.5"
                  >
                    Trạng thái
                  </label>
                  <select
                    id="person-status-filter"
                    value={draftStatusFilter}
                    onChange={(e) => setDraftStatusFilter(e.target.value)}
                    className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] text-on-surface py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
                  >
                    <option value="all">Tất cả (bao gồm lưu trữ)</option>
                    <option value="Đang hoạt động">Đang hoạt động</option>
                    <option value="Mới tiếp nhận">Mới tiếp nhận</option>
                    <option value="Đã chuyển công tác">Đã chuyển công tác</option>
                    <option value="Ngừng quản lý">Ngừng quản lý</option>
                  </select>
                </div>
              </div>

              <footer className="px-5 py-4 border-t border-outline-variant bg-surface-container-low/40 flex items-center justify-between gap-3 shrink-0">
                <button
                  type="button"
                  onClick={handleResetDraftFilters}
                  disabled={
                    draftTypeFilter === 'all' &&
                    draftCodeFilter === 'all' &&
                    draftGroupFilter === 'all' &&
                    draftStatusFilter === 'all'
                  }
                  className="px-3 py-2 rounded-lg font-label text-[13px] font-medium text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low disabled:opacity-40 disabled:pointer-events-none transition-colors"
                >
                  Đặt lại mặc định
                </button>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setFilterDrawerOpen(false)}
                    className="px-4 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface font-label text-[13px] font-medium hover:bg-surface-container-low transition-colors"
                  >
                    Hủy
                  </button>
                  <button
                    type="button"
                    onClick={handleApplyFilters}
                    className="px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-[13px] font-medium hover:opacity-95 shadow-xs transition-all"
                  >
                    Lưu
                  </button>
                </div>
              </footer>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </Layout>
  );
}
