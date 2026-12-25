import { Download, Search, Trash2, UserPlus } from 'lucide-react';
import { PersonnelImportAction } from './PersonnelImportAction';
import { PersonnelFilterControl } from './PersonnelFilterControl';
import { getHiddenSingleTopLevelUnit, getOrgUnitFilterOptions } from '../../utils/orgUnitDisplay';
import type { SubjectRecord } from '../../types/emulation';

interface PersonnelToolbarProps {
  search: string;
  onSearchChange: (value: string) => void;
  isAdmin: boolean;
  selectedSubjectIds: string[];
  onDeleteSelected: () => void;
  subjects: SubjectRecord[];
  unitHierarchy: Array<{ name: string; parentName: string | null }>;
  orgUnits: string[];
  onExport: () => void;
  codeFilter: string;
  setCodeFilter: (value: string) => void;
  groupFilter: string;
  setGroupFilter: (value: string) => void;
  statusFilter: string;
  setStatusFilter: (value: string) => void;
  onAdd: () => void;
}

export function PersonnelToolbar({
  search,
  onSearchChange,
  isAdmin,
  selectedSubjectIds,
  onDeleteSelected,
  subjects,
  unitHierarchy,
  orgUnits,
  onExport,
  codeFilter,
  setCodeFilter,
  groupFilter,
  setGroupFilter,
  statusFilter,
  setStatusFilter,
  onAdd,
}: PersonnelToolbarProps) {
  const hiddenTopLevelUnit = getHiddenSingleTopLevelUnit(orgUnits, unitHierarchy);
  const filterOrgUnits = getOrgUnitFilterOptions(orgUnits, hiddenTopLevelUnit);

  return (
    <section className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4 shadow-xs">
      <div className="flex-1 min-w-[220px] max-w-md w-full">
        <label htmlFor="person-search" className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5">
          Tìm kiếm quân nhân
        </label>
        <div className="relative">
          <Search className="w-4 h-4 text-outline absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            id="person-search"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Mã số, họ và tên, chức vụ..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13px] text-on-surface focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2.5 w-full sm:w-auto shrink-0 pt-2 border-t border-outline-variant/60 sm:pt-0 sm:border-t-0">
        {isAdmin && selectedSubjectIds.length > 0 && (
          <button
            type="button"
            onClick={onDeleteSelected}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-error/40 bg-error/10 text-error font-label text-[13px] font-semibold hover:bg-error/15 transition-colors whitespace-nowrap"
          >
            <Trash2 className="w-4 h-4" />
            <span>Xóa đã chọn ({selectedSubjectIds.length})</span>
          </button>
        )}
        <PersonnelImportAction subjects={subjects} unitHierarchy={unitHierarchy} orgUnits={orgUnits} />
        <button
          type="button"
          onClick={onExport}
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
          orgUnits={filterOrgUnits}
          displayUnitPrefix={hiddenTopLevelUnit ?? undefined}
        />
        <button
          type="button"
          onClick={onAdd}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-[13px] font-medium hover:opacity-95 shadow-xs transition-all whitespace-nowrap"
        >
          <UserPlus className="w-4 h-4" />
          <span>Thêm mới</span>
        </button>
      </div>
    </section>
  );
}
