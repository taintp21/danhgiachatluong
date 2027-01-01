import React, { useDeferredValue, useEffect, useMemo, useState } from 'react';

import { Layout } from '../components/Layout';
import { useAppData } from '../context/AppDataContext';
import type { SubjectRecord } from '../types/emulation';
import { apiGetOrgUnitHierarchy } from '../utils/apiClient';
import { buildPersonnelUnitGroups } from '../utils/personnelGrouping';
import { getHiddenSingleTopLevelUnit } from '../utils/orgUnitDisplay';
import { usePersonnelFilters } from '../hooks/usePersonnelFilters';
import { exportPersonnelToExcel } from '../utils/personnelExcelExport';
import { PersonnelTable } from '../components/personnel/PersonnelTable';
import { PersonnelActionModals } from '../components/personnel/PersonnelActionModals';
import { PersonnelOverviewCards } from '../components/personnel/PersonnelOverviewCards';
import { PersonnelToolbar } from '../components/personnel/PersonnelToolbar';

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
  const [unitHierarchy, setUnitHierarchy] = useState<
    Array<{ name: string; parentName: string | null }>
  >([]);

  useEffect(() => {
    let active = true;
    apiGetOrgUnitHierarchy()
      .then((items) => {
        if (active) setUnitHierarchy(items);
      })
      .catch(() => {
        if (active) setUnitHierarchy(orgUnits.map((name) => ({ name, parentName: null })));
      });
    return () => {
      active = false;
    };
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
  const allFilteredSelected =
    filtered.length > 0 && filtered.every((subject) => selectedSubjectIds.includes(subject.id));
  const toggleSelectAllFiltered = (checked: boolean) => {
    const filteredIds = new Set(filtered.map((subject) => subject.id));
    setSelectedSubjectIds((prev) =>
      checked ? [...new Set([...prev, ...filteredIds])] : prev.filter((id) => !filteredIds.has(id))
    );
  };
  const toggleSubjectSelection = (id: string, checked: boolean) => {
    setSelectedSubjectIds((prev) =>
      checked
        ? prev.includes(id)
          ? prev
          : [...prev, id]
        : prev.filter((selectedId) => selectedId !== id)
    );
  };

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  useEffect(() => {
    setPage(1);
  }, [deferredSearch, codeFilter, groupFilter, statusFilter, sortField, sortMode]);

  useEffect(() => {
    const currentIds = new Set(subjects.map((subject) => subject.id));
    setSelectedSubjectIds((prev) => {
      const next = prev.filter((id) => currentIds.has(id));
      return next.length === prev.length ? prev : next;
    });
  }, [subjects]);

  const hiddenTopLevelUnit = useMemo(
    () => getHiddenSingleTopLevelUnit(orgUnits, unitHierarchy),
    [orgUnits, unitHierarchy]
  );

  const groupedUnits = useMemo(
    () => buildPersonnelUnitGroups(pageItems, sortMode, unitHierarchy, orgUnits, collapsedUnits),
    [pageItems, sortMode, unitHierarchy, orgUnits, collapsedUnits]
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
      'success'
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
      showToast(`Đã chuyển công tác ${transferTarget.name}. Lịch sử điểm vẫn được giữ nguyên.`);
    } else {
      showToast(`Đã điều chuyển ${transferTarget.name} sang ${trDest}. Lịch sử cũ được bảo toàn.`);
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
      <PersonnelOverviewCards kpis={kpis} codeFilter={codeFilter} setCodeFilter={setCodeFilter} />

      <PersonnelToolbar
        search={search}
        onSearchChange={setSearch}
        isAdmin={isAdmin}
        selectedSubjectIds={selectedSubjectIds}
        onDeleteSelected={() => setBulkDeleteOpen(true)}
        subjects={subjects}
        unitHierarchy={unitHierarchy}
        orgUnits={orgUnits}
        onExport={handleExportExcel}
        codeFilter={codeFilter}
        setCodeFilter={setCodeFilter}
        groupFilter={groupFilter}
        setGroupFilter={setGroupFilter}
        statusFilter={statusFilter}
        setStatusFilter={setStatusFilter}
        onAdd={openAdd}
      />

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
        hiddenTopLevelUnit={hiddenTopLevelUnit}
      />

      <PersonnelActionModals
        orgUnits={orgUnits}
        hiddenTopLevelUnit={hiddenTopLevelUnit}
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
