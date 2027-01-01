import { Pagination } from '../Pagination';
import type { SystemLogEntry } from '../../types/emulation';
import {
  getCategoryTextClass,
  normalizeLogAction,
  normalizeLogCategory,
  normalizeLogDetail,
} from '../../utils/systemLogUtils';

interface SystemLogTableProps {
  pageSlice: SystemLogEntry[];
  filteredCount: number;
  safePage: number;
  totalPages: number;
  pageSize: number;
  onPageChange: (page: number) => void;
}

export function SystemLogTable({
  pageSlice,
  filteredCount,
  safePage,
  totalPages,
  pageSize,
  onPageChange,
}: SystemLogTableProps) {
  return (
    <section className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[820px] text-left border-collapse">
          <thead className="bg-surface-container-low/50 border-b border-outline-variant">
            <tr>
              <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant">
                Thời gian
              </th>
              <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant">
                Danh mục
              </th>
              <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant">
                Thao tác
              </th>
              <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant">
                Quân nhân tác động
              </th>
              <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant">
                Chi tiết thay đổi
              </th>
              <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant">
                Người thực hiện
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant">
            {pageSlice.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-12 text-center font-body text-[14px] text-on-surface-variant"
                >
                  Không có bản ghi nhật ký hệ thống nào phù hợp.
                </td>
              </tr>
            ) : (
              pageSlice.map((entry) => (
                <tr key={entry.id} className="hover:bg-surface-container-low/50 transition-colors">
                  <td className="px-4 py-3.5 font-mono text-[12.5px] text-outline tabular-nums whitespace-nowrap">
                    {entry.time}
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <span
                      className={`font-label text-[12.5px] font-semibold ${getCategoryTextClass(normalizeLogCategory(entry.category))}`}
                    >
                      {normalizeLogCategory(entry.category)}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 font-body text-[13.5px] font-medium text-on-surface whitespace-nowrap">
                    {normalizeLogAction(entry.action)}
                  </td>
                  <td className="px-4 py-3.5 font-body text-[13px] text-on-surface">
                    {entry.target}
                  </td>
                  <td className="px-4 py-3.5 font-body text-[13px] text-on-surface-variant max-w-md min-w-[220px]">
                    {normalizeLogDetail(entry.detail)}
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <p className="font-body text-[13px] text-on-surface font-medium">
                      {entry.actor}
                    </p>
                    <p className="font-body text-[11.5px] text-on-surface-variant">
                      {entry.actorRole}
                    </p>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <Pagination
        currentPage={safePage}
        totalPages={totalPages}
        totalItems={filteredCount}
        pageSize={pageSize}
        onPageChange={onPageChange}
        itemLabel="nhật ký"
      />
    </section>
  );
}
