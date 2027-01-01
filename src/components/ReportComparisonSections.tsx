import type { ComponentType } from 'react';

interface MonthComparisonRow {
  label: string;
  pct: number;
  goodOrAbove: number;
  total: number;
}

interface UnitComparisonRow {
  unit: string;
  xs: number;
  tot: number;
  kha: number;
  ht: number;
  kht: number;
}

interface ReportSummaryRow {
  key: string;
  icon: ComponentType<{ className?: string }>;
  textCls: string;
  label: string;
  count: number;
  pct: string;
  names: string;
}

interface ReportComparisonSectionsProps {
  monthComparison: MonthComparisonRow[];
  unitComparison: UnitComparisonRow[];
  summaryRows: ReportSummaryRow[];
  periodLabel: string;
  savedCount: number;
}

export function ReportComparisonSections({
  monthComparison,
  unitComparison,
  summaryRows,
  periodLabel,
  savedCount,
}: ReportComparisonSectionsProps) {
  return (
    <>
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <article className="lg:col-span-6 bg-surface-container-lowest border border-outline-variant rounded-xl p-5 sm:p-6 flex flex-col gap-5">
          <div>
            <h2 className="font-title text-[15.5px] font-semibold text-on-surface">
              So sánh tỷ lệ giữa các tháng
            </h2>
            <p className="font-body text-[13px] text-on-surface-variant mt-0.5">
              Tỷ lệ % quân nhân đạt mức Hoàn thành tốt trở lên
            </p>
          </div>

          <div className="flex flex-col gap-4">
            {monthComparison.map((m, idx) => (
              <div key={m.label}>
                <div className="flex justify-between font-body text-[13.5px] mb-1.5">
                  <span className="text-on-surface font-medium">{m.label}</span>
                  <span
                    className={`font-mono font-semibold tabular-nums ${
                      idx === 0
                        ? 'text-success'
                        : idx === 1
                          ? 'text-primary'
                          : 'text-on-surface-variant'
                    }`}
                  >
                    {m.pct.toFixed(1)}% ({m.goodOrAbove}/{m.total})
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-surface-container overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      idx === 0 ? 'bg-success' : idx === 1 ? 'bg-primary' : 'bg-secondary'
                    }`}
                    style={{ width: `${m.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </article>

        <article className="lg:col-span-6 bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden flex flex-col">
          <header className="px-5 sm:px-6 py-4 border-b border-outline-variant">
            <h2 className="font-title text-[15.5px] font-semibold text-on-surface">
              So sánh xếp loại theo đơn vị ({periodLabel})
            </h2>
          </header>
          <div className="overflow-x-auto flex-1">
            <table className="w-full min-w-[440px] text-left border-collapse">
              <thead className="bg-surface-container-low/50 border-b border-outline-variant">
                <tr>
                  <th className="px-5 py-2.5 font-label text-[12px] font-semibold text-on-surface-variant">
                    Đơn vị
                  </th>
                  <th className="px-3 py-2.5 font-label text-[12px] font-semibold text-on-surface-variant text-right">
                    Xuất sắc
                  </th>
                  <th className="px-3 py-2.5 font-label text-[12px] font-semibold text-on-surface-variant text-right">
                    Tốt
                  </th>
                  <th className="px-3 py-2.5 font-label text-[12px] font-semibold text-on-surface-variant text-right">
                    Khá
                  </th>
                  <th className="px-3 py-2.5 font-label text-[12px] font-semibold text-on-surface-variant text-right">
                    Hoàn thành
                  </th>
                  <th className="px-5 py-2.5 font-label text-[12px] font-semibold text-on-surface-variant text-right">
                    Không HT
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {unitComparison.map((row) => (
                  <tr
                    key={row.unit}
                    className="hover:bg-surface-container-low/40 transition-colors"
                  >
                    <td className="px-5 py-3 font-body text-[13.5px] text-on-surface font-medium">
                      {row.unit}
                    </td>
                    <td className="px-3 py-3 font-mono text-[13px] font-semibold text-success text-right tabular-nums">
                      {row.xs}
                    </td>
                    <td className="px-3 py-3 font-mono text-[13px] font-semibold text-primary text-right tabular-nums">
                      {row.tot}
                    </td>
                    <td className="px-3 py-3 font-mono text-[13px] font-semibold text-info text-right tabular-nums">
                      {row.kha}
                    </td>
                    <td className="px-3 py-3 font-mono text-[13px] font-semibold text-warning text-right tabular-nums">
                      {row.ht}
                    </td>
                    <td className="px-5 py-3 font-mono text-[13px] text-on-surface-variant text-right tabular-nums">
                      {row.kht}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>
      </section>

      {/* Detailed Summary Table */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden">
        <header className="px-5 py-4 bg-surface-container-low/50 border-b border-outline-variant flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-title text-[15px] font-semibold text-on-surface">
            Bảng tổng hợp chi tiết kết quả xếp loại {periodLabel}
          </h2>
          <span className="font-body text-[13px] text-on-surface-variant whitespace-nowrap tabular-nums">
            {savedCount} kết quả đã lưu
          </span>
        </header>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-left border-collapse">
            <thead className="bg-surface-container-low/40 border-b border-outline-variant">
              <tr>
                <th className="px-5 py-3 font-label text-[12px] font-semibold text-on-surface-variant">
                  Mức xếp loại
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant text-right">
                  Số lượng
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant text-right">
                  Tỷ lệ %
                </th>
                <th className="px-5 py-3 font-label text-[12px] font-semibold text-on-surface-variant">
                  Danh sách tiêu biểu
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {summaryRows.map((row) => {
                const Icon = row.icon;
                return (
                  <tr key={row.key} className="hover:bg-surface-container-low/40 transition-colors">
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 font-label text-[13px] font-semibold ${row.textCls}`}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span>{row.label}</span>
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-[14px] font-semibold text-on-surface text-right tabular-nums">
                      {row.count}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-[14px] text-on-surface text-right tabular-nums">
                      {row.pct}
                    </td>
                    <td className="px-5 py-3.5 font-body text-[13px] text-on-surface-variant">
                      {row.names}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
