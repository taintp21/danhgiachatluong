import React, { useDeferredValue, useEffect, useMemo, useState } from 'react';

import {
  BadgeCheck,
  Download,
  Search,
  Users,
  UserPlus,
  Trash2,
} from 'lucide-react';
import { Layout } from '../components/Layout';
import { useAppData } from '../context/AppDataContext';
import type { SubjectRecord } from '../types/emulation';
import { apiGetOrgUnitHierarchy } from '../utils/apiClient';
import { buildPersonnelUnitGroups } from '../utils/personnelGrouping';
import { usePersonnelFilters } from '../hooks/usePersonnelFilters';
import { exportPersonnelToExcel } from '../utils/personnelExcelExport';
import { PersonnelImportAction } from '../components/personnel/PersonnelImportAction';
import { PersonnelTable } from '../components/personnel/PersonnelTable';
import { PersonnelActionModals } from '../components/personnel/PersonnelActionModals';
import { PersonnelFilterControl } from '../components/personnel/PersonnelFilterControl';

function formatDateVN(iso: string): string {
  if (!iso || !iso.includes('-')) return iso || '';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

export function PersonnelPage() {
  const {
    subjects,
    orgUnits,
    currentUser,
    isAdmin,
    transferSubject,
    archiveSubject,
    navigate,
    showToast,
  } = useAppData();

  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search);
  const isSearchLoading = search !== deferredSearch;
  const [codeFilter, setCodeFilter] = useState('all');
  const [groupFilter, setGroupFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortField, setSortField] = useState<'id' | 'name'>('id');
  const [sortMode, setSortMode] = useState<'unit' | 'asc' | 'desc'>('unit');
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

  const { kpis, filtered } = usePersonnelFilters({
    subjects,
    isAdmin,
    scope: currentUser?.scope,
    deferredSearch,
    codeFilter,
    groupFilter,
    statusFilter,
    sortField,
    sortMode,
    unitHierarchy,
    orgUnits,
  });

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

  useEffect(() => { setPage(1); }, [deferredSearch, codeFilter, groupFilter, statusFilter, sortField, sortMode]);

  useEffect(() => {
    const currentIds = new Set(subjects.map((subject) => subject.id));
    setSelectedSubjectIds((prev) => {
      const next = prev.filter((id) => currentIds.has(id));
      return next.length === prev.length ? prev : next;
    });
  }, [subjects]);

  const groupedUnits = useMemo(
    () => buildPersonnelUnitGroups(pageItems, sortMode, unitHierarchy, orgUnits, collapsedUnits),
    [pageItems, sortMode, unitHierarchy, orgUnits, collapsedUnits],
  );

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
    await exportPersonnelToExcel(filtered);
    showToast(
      `Đã xuất ${filtered.length} quân nhân. Tệp đã được tải xuống thư mục Downloads.`,
      'success',
    );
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



  return (
    <Layout title="Danh sách quân nhân">
      {/* Personnel quick filters */}
      <section aria-label="Quân số quân nhân" className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-stretch">
        <button
          type="button"
          onClick={() => {
            setCodeFilter('all'); 
            
          }}
          className={`group h-full text-left bg-surface-container-lowest border rounded-xl p-5 flex flex-col justify-between gap-3 shadow-xs transition-all duration-200 ease-out hover:-translate-y-1 hover:border-primary/70 hover:bg-surface-container-low/60 hover:shadow-lg active:translate-y-0 active:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
            codeFilter === 'all'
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


      </section>

      {/* Search & Filter Toolbar */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4 shadow-xs">
        <div className="flex-1 min-w-[220px] max-w-md w-full">
          <label
            htmlFor="person-search"
            className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
          >
            Tìm kiếm quân nhân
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
          <PersonnelImportAction
            subjects={subjects}
            unitHierarchy={unitHierarchy}
            orgUnits={orgUnits}
          />
          <button
            type="button"
            onClick={handleExportExcel}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#185C37] bg-[#217346] text-white font-label text-[13px] font-semibold hover:bg-[#185C37] hover:border-[#13452A] shadow-xs transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>Xuất Excel</span>
          </button>
          <PersonnelFilterControl
            codeFilter={codeFilter}
            setCodeFilter={setCodeFilter}
            groupFilter={groupFilter}
            setGroupFilter={setGroupFilter}
            statusFilter={statusFilter}
            setStatusFilter={setStatusFilter}
            orgUnits={orgUnits}
          />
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

      <PersonnelTable
        isSearchLoading={isSearchLoading}
        groupedUnits={groupedUnits}
        collapsedUnits={collapsedUnits}
        filteredCount={filtered.length}
        safePage={safePage}
        totalPages={totalPages}
        pageSize={pageSize}
        onPageChange={setPage}
        sortField={sortField}
        setSortField={setSortField}
        sortMode={sortMode}
        setSortMode={setSortMode}
        selectedSubjectIds={selectedSubjectIds}
        allFilteredSelected={allFilteredSelected}
        onToggleSelectAllFiltered={toggleSelectAllFiltered}
        onToggleSubjectSelection={toggleSubjectSelection}
        onToggleUnitCollapse={toggleUnitCollapse}
        onDeleteSubject={setDeleteTarget}
      />

      <PersonnelActionModals
        orgUnits={orgUnits}
        transferTarget={transferTarget}
        setTransferTarget={setTransferTarget}
        trDate={trDate}
        setTrDate={setTrDate}
        trDest={trDest}
        setTrDest={setTrDest}
        trReason={trReason}
        setTrReason={setTrReason}
        onConfirmTransfer={handleConfirmTransfer}
        archiveTarget={archiveTarget}
        setArchiveTarget={setArchiveTarget}
        onConfirmArchive={handleConfirmArchive}
        bulkDeleteOpen={bulkDeleteOpen}
        setBulkDeleteOpen={setBulkDeleteOpen}
        selectedSubjectIds={selectedSubjectIds}
        setSelectedSubjectIds={setSelectedSubjectIds}
        selectedSubjectsForDelete={selectedSubjectsForDelete}
        deleteTarget={deleteTarget}
        setDeleteTarget={setDeleteTarget}
      />


    </Layout>
  );
}
