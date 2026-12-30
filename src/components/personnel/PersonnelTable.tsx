import React from 'react';
import { ArrowRightLeft, ArrowUpDown, Building2, CheckCircle2, ChevronDown, ChevronRight, FileEdit, LoaderCircle, Pencil, Trash2, UserPlus, XCircle } from 'lucide-react';
import { Pagination } from '../Pagination';
import { useAppData } from '../../context/AppDataContext';
import { getMainSubjectCode } from '../../utils/subjectUtils';
import { formatOrgUnitDisplayName } from '../../utils/orgUnitDisplay';
import type { SubjectRecord, SubjectStatus } from '../../types/emulation';
import type { GroupedPersonnelUnit } from '../../utils/personnelGrouping';
import type { Dispatch, SetStateAction } from 'react';

type PersonnelSortField = 'id' | 'name';
type PersonnelSortMode = 'unit' | 'asc' | 'desc';

interface PersonnelTableProps {
  isSearchLoading: boolean;
  groupedUnits: GroupedPersonnelUnit[];
  collapsedUnits: Record<string, boolean>;
  filteredCount: number;
  safePage: number;
  totalPages: number;
  pageSize: number;
  onPageChange: Dispatch<SetStateAction<number>>;
  sortField: PersonnelSortField;
  setSortField: Dispatch<SetStateAction<PersonnelSortField>>;
  sortMode: PersonnelSortMode;
  setSortMode: Dispatch<SetStateAction<PersonnelSortMode>>;
  selectedSubjectIds: string[];
  allFilteredSelected: boolean;
  onToggleSelectAllFiltered: (checked: boolean) => void;
  onToggleSubjectSelection: (id: string, checked: boolean) => void;
  onToggleUnitCollapse: (unitName: string) => void;
  onDeleteSubject: (subject: SubjectRecord) => void;
  hiddenTopLevelUnit: string | null;
}

function SortDirectionIcon({ direction }: { direction: 'asc' | 'desc' }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-3.5 h-3.5 text-primary"
    >
      {direction === 'asc' ? (
        <>
          <path d="m8 8 4-4 4 4" />
          <path d="M12 4v16" />
        </>
      ) : (
        <>
          <path d="m8 16 4 4 4-4" />
          <path d="M12 20V4" />
        </>
      )}
    </svg>
  );
}

function statusTextCls(status: SubjectStatus) {
  if (status === 'Đang hoạt động') return 'text-success';
  if (status === 'Mới tiếp nhận') return 'text-primary';
  if (status === 'Đã chuyển công tác') return 'text-warning';
  return 'text-on-surface-variant';
}

function renderStatusIcon(status: SubjectStatus) {
  if (status === 'Đang hoạt động') return <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />;
  if (status === 'Mới tiếp nhận') return <UserPlus className="w-3.5 h-3.5 shrink-0" />;
  if (status === 'Đã chuyển công tác') return <ArrowRightLeft className="w-3.5 h-3.5 shrink-0" />;
  return <XCircle className="w-3.5 h-3.5 shrink-0" />;
}

export function PersonnelTable({
  isSearchLoading,
  groupedUnits,
  collapsedUnits,
  filteredCount,
  safePage,
  totalPages,
  pageSize,
  onPageChange,
  sortField,
  setSortField,
  sortMode,
  setSortMode,
  selectedSubjectIds,
  allFilteredSelected,
  onToggleSelectAllFiltered,
  onToggleSubjectSelection,
  onToggleUnitCollapse,
  onDeleteSubject,
  hiddenTopLevelUnit,
}: PersonnelTableProps) {
  const { isAdmin, navigate } = useAppData();

  return (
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
                      onChange={(event) => onToggleSelectAllFiltered(event.target.checked)}
                      className="h-4 w-4 accent-primary cursor-pointer"
                    />
                  </th>
                )}
                <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => {
                      if (sortField !== 'id') {
                        setSortField('id');
                        setSortMode('unit');
                      } else {
                        setSortMode((mode) => mode === 'unit' ? 'asc' : mode === 'asc' ? 'desc' : 'unit');
                      }
                    }}
                    className="inline-flex items-center gap-1 hover:text-on-surface"
                  >
                    <span>Nhóm</span>
                    {sortField !== 'id' || sortMode === 'unit' ? (
                      <ArrowUpDown className="w-3.5 h-3.5" />
                    ) : sortMode === 'asc' ? (
                      <SortDirectionIcon direction="asc" />
                    ) : (
                      <SortDirectionIcon direction="desc" />
                    )}
                  </button>
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => {
                      if (sortField !== 'name') {
                        setSortField('name');
                        setSortMode('asc');
                      } else {
                        setSortMode((mode) => mode === 'unit' ? 'asc' : mode === 'asc' ? 'desc' : 'unit');
                      }
                    }}
                    className="inline-flex items-center gap-1 hover:text-on-surface"
                  >
                    <span>Họ và tên</span>
                    {sortField !== 'name' || sortMode === 'unit' ? (
                      <ArrowUpDown className="w-3.5 h-3.5" />
                    ) : sortMode === 'asc' ? (
                      <SortDirectionIcon direction="asc" />
                    ) : (
                      <SortDirectionIcon direction="desc" />
                    )}
                  </button>
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant whitespace-nowrap">
                  Cấp bậc
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant whitespace-nowrap">
                  Chức vụ
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant whitespace-nowrap">
                  Đơn vị
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant whitespace-nowrap">
                  Trạng thái
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant text-right whitespace-nowrap">
                  Thao tác
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/70">
              {isSearchLoading ? (
                <tr>
                  <td colSpan={isAdmin ? 8 : 7} className="px-4 py-12 text-center">
                    <div className="inline-flex items-center justify-center gap-2.5 text-[13px] text-on-surface-variant" role="status" aria-live="polite">
                      <LoaderCircle className="w-4 h-4 text-primary animate-spin" />
                      <span>Đang tìm kiếm quân nhân…</span>
                    </div>
                  </td>
                </tr>
              ) : groupedUnits.length === 0 ? (
                <tr>
                  <td
                    colSpan={isAdmin ? 8 : 7}
                    className="px-4 py-12 text-center font-body text-[14px] text-on-surface-variant"
                  >
                    Không có hồ sơ quân nhân nào khớp với điều kiện tìm kiếm.
                  </td>
                </tr>
              ) : (
                groupedUnits.map(({ unitName, items, depth, totalItems }) => {
                  const isCollapsed = Boolean(collapsedUnits[unitName]);
                  return (
                    <React.Fragment key={unitName}>
                      {unitName && <tr className="bg-surface-container-low/80 border-t border-outline-variant/80 first:border-t-0">
                        <td colSpan={isAdmin ? 8 : 7} className="px-4 py-2.5">
                          <button
                            type="button"
                            onClick={() => onToggleUnitCollapse(unitName)}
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
                                {formatOrgUnitDisplayName(unitName, hiddenTopLevelUnit)}
                              </span>
                            </div>
                            <span className="font-mono text-[12px] font-medium text-on-surface-variant tabular-nums shrink-0">
                              {totalItems} quân nhân
                            </span>
                          </button>
                        </td>
                      </tr>}
                      {!isCollapsed &&
                        items.map((p) => {
                          const isArchived =
                            p.status === 'Đã chuyển công tác' || p.status === 'Ngừng quản lý';
                          const levelDisplay = p.rank;
                          const detailRoute = 'personnel-detail';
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
                                    onChange={(event) => onToggleSubjectSelection(p.id, event.target.checked)}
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
                              <td className="px-4 py-3.5 font-body text-[13px] text-on-surface-variant whitespace-nowrap">
                                {levelDisplay}
                              </td>
                              <td className="px-4 py-3.5 font-body text-[13px] text-on-surface-variant whitespace-nowrap">
                                {p.position || '—'}
                              </td>
                              <td className="px-4 py-3.5 font-body text-[13px] text-on-surface-variant whitespace-nowrap">
                                {p.group ? formatOrgUnitDisplayName(p.group, hiddenTopLevelUnit) : '—'}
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
                                    title="Chấm điểm thi đua cho quân nhân này"
                                  >
                                    <FileEdit className="w-3.5 h-3.5" />
                                    Chấm điểm
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => navigate('personnel-form', { subjectId: p.id })}
                                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 font-label text-[11px] font-semibold text-amber-700 hover:text-amber-600 dark:text-amber-400 dark:hover:text-amber-300 transition-colors"
                                    title="Sửa hồ sơ quân nhân"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                    Sửa
                                  </button>
                                  {isAdmin && (
                                    <button
                                      type="button"
                                      onClick={() => onDeleteSubject(p)}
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

        {filteredCount > 0 && (
          <>
            <Pagination currentPage={safePage} totalPages={totalPages} totalItems={filteredCount} pageSize={pageSize} onPageChange={onPageChange} itemLabel="quân nhân" />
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
                {filteredCount}
              </span>{' '}
              quân nhân
            </span>
            </div>
          </>
        )}
      </section>
  );
}
