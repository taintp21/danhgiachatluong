import { useState } from 'react';
import { CheckCircle2, Clock } from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { getToneTextClasses } from '../../utils/thresholdUtils';
import type { ScoreEvent } from '../../types/emulation';

interface ScoringHistoryRecord {
  period: string;
  score: number | null;
  rank: number | null;
  article14Violation: boolean;
}

interface PersonnelScoringHistoryProps {
  monthlyRecords: ScoringHistoryRecord[];
  quarterlyRecords: ScoringHistoryRecord[];
  sixMonthRecords: ScoringHistoryRecord[];
  annualRecords: ScoringHistoryRecord[];
  allEvents: ScoreEvent[];
}

type HistoryPeriod = 'month' | 'quarter' | 'half-year' | 'year';

export function PersonnelScoringHistory({
  monthlyRecords,
  quarterlyRecords,
  sixMonthRecords,
  annualRecords,
  allEvents,
}: PersonnelScoringHistoryProps) {
  const { classifyScore } = useAppData();
  const [periodMode, setPeriodMode] = useState<HistoryPeriod>('month');
  const records =
    periodMode === 'month'
      ? monthlyRecords
      : periodMode === 'quarter'
        ? quarterlyRecords
        : periodMode === 'half-year'
          ? sixMonthRecords
          : annualRecords;

  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
      <article className="lg:col-span-7 bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden flex flex-col shadow-xs">
        <div className="px-5 py-4 border-b border-outline-variant flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-title text-[15px] font-semibold text-on-surface">
            Điểm thi đua &amp; thứ hạng
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['month', 'Theo tháng'],
                ['quarter', 'Theo quý'],
                ['half-year', '6 tháng'],
                ['year', 'Theo năm'],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setPeriodMode(value)}
                aria-pressed={periodMode === value}
                className={`rounded-lg px-2.5 py-1.5 font-label text-[11.5px] font-semibold transition-colors ${periodMode === value ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:bg-surface-container-low'}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto flex-1">
          <table className="w-full min-w-[440px] text-left border-collapse">
            <thead className="bg-surface-container-low/70 border-b border-outline-variant">
              <tr>
                <th className="px-5 py-2.5 font-label text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider">
                  Kỳ thi đua
                </th>
                <th className="px-5 py-2.5 font-label text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider text-right">
                  Điểm tổng kết
                </th>
                <th className="px-5 py-2.5 font-label text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider text-right">
                  Thứ hạng
                </th>
                <th className="px-5 py-2.5 font-label text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider">
                  Đánh giá
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/70">
              {records.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="px-5 py-8 text-center font-body text-[13px] text-on-surface-variant"
                  >
                    Chưa có dữ liệu trong kỳ đánh giá này.
                  </td>
                </tr>
              ) : (
                records.map((row, index) => (
                  <tr
                    key={row.period}
                    className="hover:bg-surface-container-low/60 transition-colors"
                  >
                    <td className="px-5 py-3 font-body text-[13px] text-on-surface">
                      {periodMode === 'month' ? `Tháng ${row.period}` : row.period}
                    </td>
                    <td
                      className={`px-5 py-3 font-mono text-[14px] text-right tabular-nums ${index === 0 ? 'text-primary font-semibold' : 'text-on-surface'}`}
                    >
                      {row.score !== null ? row.score.toFixed(1) : '—'}
                    </td>
                    <td className="px-5 py-3 font-mono text-[14px] text-on-surface text-right tabular-nums">
                      {row.score !== null && row.rank ? `#${row.rank}` : '—'}
                    </td>
                    <td className="px-5 py-3">
                      {row.score !== null ? (
                        (() => {
                          const classification = classifyScore(row.score, row.article14Violation);
                          return (
                            <span
                              className={`inline-flex items-center gap-1.5 font-label text-[12px] font-semibold ${getToneTextClasses(classification.tone)}`}
                            >
                              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                              <span>{classification.label}</span>
                            </span>
                          );
                        })()
                      ) : (
                        <span className="inline-flex items-center gap-1.5 font-label text-[12px] font-medium text-on-surface-variant">
                          <Clock className="w-3.5 h-3.5 shrink-0" />
                          <span>Chưa chấm</span>
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </article>

      <article className="lg:col-span-5 bg-surface-container-lowest border border-outline-variant rounded-xl p-5 flex flex-col gap-4 shadow-xs">
        <h3 className="font-title text-[15px] font-semibold text-on-surface">
          Lịch sử điểm cộng / điểm trừ
        </h3>
        {allEvents.length === 0 ? (
          <p className="font-body text-[13px] text-on-surface-variant">
            Chưa ghi nhận sự kiện điểm cộng hoặc điểm trừ nào.
          </p>
        ) : (
          <ul className="divide-y divide-outline-variant/70">
            {allEvents.map((event) => (
              <li key={event.id} className="py-3 flex items-center justify-between gap-3">
                <div>
                  <p className="font-body text-[14px] text-on-surface font-medium">{event.title}</p>
                  <p className="font-body text-[13px] text-on-surface-variant">
                    {event.date} · {event.type === 'bonus' ? 'Điểm cộng' : 'Điểm trừ'}
                  </p>
                </div>
                <span
                  className={`font-mono text-[14px] font-semibold tabular-nums ${event.type === 'bonus' ? 'text-success' : 'text-error'}`}
                >
                  {event.points >= 0 ? '+' : ''}
                  {event.points.toFixed(1)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </article>
    </section>
  );
}
