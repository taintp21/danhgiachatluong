import { Eye, EyeOff, Pencil } from 'lucide-react';
import { Pagination } from './Pagination';
import { useAppData } from '../context/AppDataContext';
import { hasSystemWideScope } from '../utils/scopeUtils';
import type { CriterionItem } from '../types/emulation';

interface CriteriaTableProps {
  pageSlice: CriterionItem[];
  filteredCount: number;
  safePage: number;
  totalPages: number;
  pageSize: number;
  onPageChange: (page: number) => void;
}

export function CriteriaTable({
  pageSlice,
  filteredCount,
  safePage,
  totalPages,
  pageSize,
  onPageChange,
}: CriteriaTableProps) {
  const { currentUser, navigate, toggleCriterion, showToast } = useAppData();
  const canManageCriteria = hasSystemWideScope(currentUser?.scope);

  return (
      <section className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left border-collapse">
            <thead className="bg-surface-container-low/50 border-b border-outline-variant">
              <tr>
                <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant whitespace-nowrap">
                  TT
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant min-w-[240px]">
                  Nội dung đánh giá / Tiêu chí
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant whitespace-nowrap">
                  Nhóm
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant text-right whitespace-nowrap">
                  Điểm tối đa
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant whitespace-nowrap">
                  Trạng thái
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant text-right whitespace-nowrap">
                  Thao tác
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {filteredCount === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-12 text-center font-body text-[14px] text-on-surface-variant"
                  >
                    Không tìm thấy tiêu chí phù hợp.
                  </td>
                </tr>
              ) : (
                pageSlice.map((c) => {
                  const isMain = c.cat === 'Tiêu chí chính';
                  const catTextCls =
                    c.cat === 'Tiêu chí chính'
                      ? 'text-primary font-semibold'
                      : c.cat === 'Điểm cộng'
                        ? 'text-success font-medium'
                        : c.cat === 'Điểm trừ'
                          ? 'text-error font-medium'
                          : 'text-on-surface-variant';
                  return (
                    <tr
                      key={c.id}
                      className={
                        isMain
                          ? 'bg-surface-container-low/40 hover:bg-surface-container-low/70 transition-colors'
                          : 'hover:bg-surface-container-low/40 transition-colors'
                      }
                    >
                      <td className="px-4 py-3.5 font-mono text-[13px] font-semibold text-on-surface tabular-nums whitespace-nowrap align-top">
                        {c.code}
                      </td>
                      <td className="px-4 py-3.5">
                        <p
                          className={`font-body text-[13.5px] ${
                            isMain ? 'font-semibold text-on-surface' : 'font-medium text-on-surface'
                          }`}
                        >
                          {c.name}
                        </p>
                        {c.desc && c.desc !== c.name && (
                          <p className="font-body text-[12.5px] text-on-surface-variant mt-0.5 leading-relaxed">
                            {c.desc}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap align-top">
                        <span className={`font-label text-[12.5px] ${catTextCls}`}>
                          {c.cat}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-[13px] font-semibold text-on-surface text-right tabular-nums whitespace-nowrap align-top">
                        {c.rangeLabel ? c.rangeLabel : c.max}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap align-top">
                        <span
                          className={`inline-flex items-center gap-1.5 font-label text-[12.5px] font-medium ${
                            c.active ? 'text-success' : 'text-on-surface-variant'
                          }`}
                        >
                          {c.active ? (
                            <Eye className="w-3.5 h-3.5 shrink-0" />
                          ) : (
                            <EyeOff className="w-3.5 h-3.5 shrink-0" />
                          )}
                          <span>{c.active ? 'Đang hiện' : 'Đang ẩn'}</span>
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap align-top">
                        {canManageCriteria ? (
                          <div className="inline-flex items-center justify-end gap-3">
                            <button
                              type="button"
                              onClick={() => navigate('criterion-form', { subjectId: c.id })}
                              className="inline-flex items-center gap-1 font-label text-[12.5px] font-medium text-primary hover:underline whitespace-nowrap"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              <span>Sửa</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                toggleCriterion(c.id);
                                showToast(
                                  c.active
                                    ? `Đã ẩn tiêu chí "${c.code}. ${c.name}" khỏi chấm điểm.`
                                    : `Đã hiện lại tiêu chí "${c.code}. ${c.name}" trong chấm điểm.`,
                                );
                              }}
                              title={
                                c.active
                                  ? 'Ẩn tiêu chí này khỏi biểu mẫu chấm điểm'
                                  : 'Hiện lại tiêu chí này trong biểu mẫu chấm điểm'
                              }
                              className={`inline-flex items-center gap-1 font-label text-[12.5px] font-medium hover:underline whitespace-nowrap ${
                                c.active ? 'text-on-surface-variant hover:text-error' : 'text-primary'
                              }`}
                            >
                              {c.active ? (
                                <>
                                  <EyeOff className="w-3.5 h-3.5" />
                                  <span>Ẩn</span>
                                </>
                              ) : (
                                <>
                                  <Eye className="w-3.5 h-3.5" />
                                  <span>Hiện</span>
                                </>
                              )}
                            </button>
                          </div>
                        ) : (
                          <span className="font-label text-[12.5px] text-on-surface-variant">
                            Chỉ xem
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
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
          itemLabel="tiêu chí"
        />
      </section>
  );
}
