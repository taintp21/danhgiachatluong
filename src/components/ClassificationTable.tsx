import { Award, ArrowDown, ArrowUp, ArrowUpDown, CheckCircle2, Clock, MinusCircle, TrendingUp, XCircle } from 'lucide-react';
import { Pagination } from './Pagination';
import { useAppData } from '../context/AppDataContext';
import type { ThresholdTone } from '../types/emulation';
import { getToneTextClasses } from '../utils/thresholdUtils';

type ClassificationSortField = 'rank' | 'name' | 'level' | 'org' | 'score';

export interface ClassificationRecord {
  subjectId: string;
  name: string;
  level: string;
  org: string;
  score: number;
  article14Violation: boolean;
  status: string;
  rank: number | null;
  period: string;
}

interface ClassificationTableProps {
  pageSlice: ClassificationRecord[];
  hiddenTopLevelUnit: string | null;
  filteredCount: number;
  periodMode: 'month' | 'quarter' | 'half-year' | 'year';
  sortField: ClassificationSortField | null;
  sortDirection: 'asc' | 'desc';
  onToggleSort: (field: ClassificationSortField) => void;
  safePage: number;
  totalPages: number;
  pageSize: number;
  onPageChange: (page: number) => void;
}

function getToneIcon(tone: ThresholdTone) {
  if (tone === 'success') return Award;
  if (tone === 'primary') return CheckCircle2;
  if (tone === 'info') return TrendingUp;
  if (tone === 'warning') return MinusCircle;
  return XCircle;
}

export function ClassificationTable({
  pageSlice,
  hiddenTopLevelUnit,
  filteredCount,
  periodMode,
  sortField,
  sortDirection,
  onToggleSort,
  safePage,
  totalPages,
  pageSize,
  onPageChange,
}: ClassificationTableProps) {
  const { classifyScore, navigate } = useAppData();

  const sortHeader = (field: ClassificationSortField, label: string, align = '') => {
    const SortIcon = sortField !== field
      ? ArrowUpDown
      : sortDirection === 'asc'
        ? ArrowUp
        : ArrowDown;

    return (
      <button
        type="button"
        onClick={() => onToggleSort(field)}
        className={`inline-flex items-center gap-1.5 hover:text-on-surface ${align}`}
        aria-label={`Sắp xếp theo ${label}: ${sortField !== field ? 'chưa sắp xếp' : sortDirection === 'asc' ? 'tăng dần' : 'giảm dần'}`}
        title={`Sắp xếp theo ${label}`}
      >
        <span>{label}</span>
        <SortIcon className={`w-3.5 h-3.5 ${sortField === field ? 'text-primary' : ''}`} />
      </button>
    );
  };

  return (
      <section className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] text-left border-collapse">
            <thead className="bg-surface-container-low/50 border-b border-outline-variant">
              <tr>
                <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant">{sortHeader('rank', 'Hạng')}</th>
                <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant">{sortHeader('name', 'Quân nhân')}</th>
                <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant">{sortHeader('level', 'Cấp bậc')}</th>
                <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant">{sortHeader('org', 'Đơn vị')}</th>
                <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant text-right">{sortHeader('score', 'Điểm tổng kết', 'justify-end')}</th>
                <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant">
                  Xếp loại hoàn thành
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant">
                  Trạng thái
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant">
                  Kỳ đánh giá
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant text-right">
                  Thao tác
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {filteredCount === 0 ? (
                <tr>
                  <td
                    colSpan={9}
                    className="px-4 py-12 text-center font-body text-[14px] text-on-surface-variant"
                  >
                    Không có kết quả xếp loại phù hợp trong kỳ này.
                  </td>
                </tr>
              ) : (
                pageSlice.map((r) => {
                  const isSaved = r.status === 'Đã lưu';
                  const clsInfo = classifyScore(r.score, r.article14Violation);
                  const ToneIcon = getToneIcon(clsInfo.tone);

                  return (
                    <tr key={r.subjectId} className="hover:bg-surface-container-low/50 transition-colors">
                      <td className="px-4 py-3 font-mono text-[13.5px] font-medium text-on-surface-variant tabular-nums">
                        {r.rank ? `#${r.rank}` : '—'}
                      </td>
                      <td className="px-4 py-3 font-body text-[13.5px] text-on-surface font-medium whitespace-nowrap">
                        {r.name}
                      </td>
                      <td className="px-4 py-3 font-body text-[13px] text-on-surface-variant whitespace-nowrap">
                        {r.level}
                      </td>
                      <td className="px-4 py-3 font-body text-[13px] text-on-surface-variant whitespace-nowrap">
                        {hiddenTopLevelUnit && r.org.startsWith(`${hiddenTopLevelUnit} / `)
                          ? r.org.slice(hiddenTopLevelUnit.length + 3)
                          : r.org}
                      </td>
                      <td className="px-4 py-3 font-mono text-[13.5px] text-on-surface font-semibold text-right tabular-nums">
                        {r.score.toFixed(1)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 font-label text-[12.5px] font-semibold ${getToneTextClasses(clsInfo.tone)}`} style={{ color: clsInfo.colorHex }}
                        >
                          <ToneIcon className="w-3.5 h-3.5 shrink-0" />
                          <span>{clsInfo.label}</span>
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 font-label text-[12.5px] font-medium ${
                            periodMode !== 'month' || r.status === 'Đã lưu' ? 'text-success' : 'text-on-surface-variant'
                          }`}
                        >
                          {periodMode !== 'month' ? (
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          ) : isSaved ? (
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          ) : (
                            <Clock className="w-3.5 h-3.5 shrink-0" />
                          )}
                          <span>{periodMode !== 'month' ? 'Đã tổng hợp' : r.status}</span>
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-[13px] text-outline tabular-nums">
                        {r.period}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        {periodMode !== 'month' ? (
                          <span className="text-on-surface-variant">—</span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => navigate(!isSaved ? 'scoring' : 'personnel-detail', { subjectId: r.subjectId })}
                            className="font-label text-[12.5px] font-medium text-primary hover:underline"
                          >
                            {isSaved ? 'Chi tiết' : 'Chấm điểm'}
                          </button>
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
          itemLabel="quân nhân"
        />
      </section>
  );
}
