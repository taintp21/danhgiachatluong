import { FileBarChart2 } from 'lucide-react';
import { OrgUnitSelect } from './OrgUnitSelect';

export interface ClassificationStats {
  savedCount: number;
  counts: { xs: number; tot: number; kha: number; ht: number; kht: number };
  pct: (count: number) => string;
}

interface PeriodOption {
  value: string;
  short?: string;
  label: string;
}

interface ClassificationControlsPanelProps {
  stats: ClassificationStats;
  periodMode: 'month' | 'quarter' | 'half-year' | 'year';
  setPeriodMode: (value: 'month' | 'quarter' | 'half-year' | 'year') => void;
  month: string;
  setMonth: (value: string) => void;
  selectedQuarter: string;
  setSelectedQuarter: (value: string) => void;
  quarterOptions: PeriodOption[];
  selectedSixMonth: string;
  setSelectedSixMonth: (value: string) => void;
  sixMonthOptions: PeriodOption[];
  selectedAnnual: string;
  setSelectedAnnual: (value: string) => void;
  annualOptions: PeriodOption[];
  monthOptions: PeriodOption[];
  orgFilter: string;
  setOrgFilter: (value: string) => void;
  orgUnits: string[];
  hiddenTopLevelUnit: string | null;
  search: string;
  setSearch: (value: string) => void;
  onFilterChange: () => void;
  onReport: () => void;
}

export function ClassificationControlsPanel({
  stats,
  periodMode,
  setPeriodMode,
  month,
  setMonth,
  selectedQuarter,
  setSelectedQuarter,
  quarterOptions,
  selectedSixMonth,
  setSelectedSixMonth,
  sixMonthOptions,
  selectedAnnual,
  setSelectedAnnual,
  annualOptions,
  monthOptions,
  orgFilter,
  setOrgFilter,
  orgUnits,
  hiddenTopLevelUnit,
  search,
  setSearch,
  onFilterChange,
  onReport,
}: ClassificationControlsPanelProps) {
  const updatePeriodMode = (value: 'month' | 'quarter' | 'half-year' | 'year') => {
    setPeriodMode(value);
    onFilterChange();
  };

  return (
    <section className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 sm:p-5 flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-outline-variant">
        <button
          type="button"
          onClick={onReport}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-primary/20 bg-primary/10 text-primary font-label text-[13px] font-semibold hover:bg-primary/15 transition-colors whitespace-nowrap"
        >
          <FileBarChart2 className="w-4 h-4" />
          <span>Báo cáo xếp loại</span>
        </button>
      </div>

      <section className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3.5 items-stretch">
        <article className="col-span-2 sm:col-span-1 h-full bg-surface-container-lowest border border-outline-variant rounded-xl p-4 flex flex-col justify-between gap-2">
          <span className="font-label text-[12px] font-medium text-on-surface-variant">
            Tổng xếp loại
          </span>
          <p className="font-display text-[30px] leading-9 font-bold text-on-surface tabular-nums">
            {stats.savedCount}
          </p>
        </article>
        <article className="h-full bg-surface-container-lowest border border-outline-variant rounded-xl p-4 flex flex-col justify-between gap-2">
          <span className="font-label text-[12px] font-medium text-success">
            Hoàn thành xuất sắc
          </span>
          <p className="font-display text-[30px] leading-9 font-bold text-success tabular-nums">
            {stats.counts.xs}
          </p>
          <span className="font-mono text-[12.5px] text-on-surface-variant tabular-nums">
            {stats.pct(stats.counts.xs)}
          </span>
        </article>
        <article className="h-full bg-surface-container-lowest border border-outline-variant rounded-xl p-4 flex flex-col justify-between gap-2">
          <span className="font-label text-[12px] font-medium text-primary">Hoàn thành tốt</span>
          <p className="font-display text-[30px] leading-9 font-bold text-primary tabular-nums">
            {stats.counts.tot}
          </p>
          <span className="font-mono text-[12.5px] text-on-surface-variant tabular-nums">
            {stats.pct(stats.counts.tot)}
          </span>
        </article>
        <article className="h-full bg-surface-container-lowest border border-outline-variant rounded-xl p-4 flex flex-col justify-between gap-2">
          <span className="font-label text-[12px] font-medium text-info">Hoàn thành khá</span>
          <p className="font-display text-[30px] leading-9 font-bold text-info tabular-nums">
            {stats.counts.kha}
          </p>
          <span className="font-mono text-[12.5px] text-on-surface-variant tabular-nums">
            {stats.pct(stats.counts.kha)}
          </span>
        </article>
        <article className="h-full bg-surface-container-lowest border border-outline-variant rounded-xl p-4 flex flex-col justify-between gap-2">
          <span className="font-label text-[12px] font-medium text-warning">
            Hoàn thành nhiệm vụ
          </span>
          <p className="font-display text-[30px] leading-9 font-bold text-warning tabular-nums">
            {stats.counts.ht}
          </p>
          <span className="font-mono text-[12.5px] text-on-surface-variant tabular-nums">
            {stats.pct(stats.counts.ht)}
          </span>
        </article>
        <article className="h-full bg-surface-container-lowest border border-outline-variant rounded-xl p-4 flex flex-col justify-between gap-2">
          <span className="font-label text-[12px] font-medium text-on-surface-variant">
            Không hoàn thành
          </span>
          <p className="font-display text-[30px] leading-9 font-bold text-on-surface-variant tabular-nums">
            {stats.counts.kht}
          </p>
          <span className="font-mono text-[12.5px] text-on-surface-variant tabular-nums">
            {stats.pct(stats.counts.kht)}
          </span>
        </article>
      </section>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => updatePeriodMode('month')}
          aria-pressed={periodMode === 'month'}
          className={`rounded-lg px-3.5 py-2 text-[13px] font-semibold transition-colors ${periodMode === 'month' ? 'bg-primary text-white' : 'border border-outline-variant text-on-surface-variant hover:bg-surface-container-low'}`}
        >
          Theo tháng
        </button>
        <button
          type="button"
          onClick={() => updatePeriodMode('quarter')}
          aria-pressed={periodMode === 'quarter'}
          className={`rounded-lg px-3.5 py-2 text-[13px] font-semibold transition-colors ${periodMode === 'quarter' ? 'bg-primary text-white' : 'border border-outline-variant text-on-surface-variant hover:bg-surface-container-low'}`}
        >
          Theo quý
        </button>
        <button
          type="button"
          onClick={() => updatePeriodMode('half-year')}
          aria-pressed={periodMode === 'half-year'}
          className={`rounded-lg px-3.5 py-2 text-[13px] font-semibold transition-colors ${periodMode === 'half-year' ? 'bg-primary text-white' : 'border border-outline-variant text-on-surface-variant hover:bg-surface-container-low'}`}
        >
          6 tháng
        </button>
        <button
          type="button"
          onClick={() => updatePeriodMode('year')}
          aria-pressed={periodMode === 'year'}
          className={`rounded-lg px-3.5 py-2 text-[13px] font-semibold transition-colors ${periodMode === 'year' ? 'bg-primary text-white' : 'border border-outline-variant text-on-surface-variant hover:bg-surface-container-low'}`}
        >
          Theo năm
        </button>
      </div>
      <p className="text-[11px] text-on-surface-variant">
        {periodMode === 'month'
          ? 'Điểm tháng = max(0, Tổng điểm tiêu chí + min(Điểm cộng, 5) − Điểm trừ)'
          : periodMode === 'quarter'
            ? 'Điểm quý = (Tổng điểm 3 tháng) / 3'
            : periodMode === 'half-year'
              ? 'Điểm 6 tháng = (Tổng điểm 6 tháng) / 6'
              : 'Điểm năm = (Tổng điểm 12 tháng) / 12'}
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {periodMode === 'month' ? (
          <div>
            <label
              htmlFor="cls-month"
              className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
            >
              Tháng thi đua
            </label>
            <select
              id="cls-month"
              value={month}
              onChange={(event) => {
                setMonth(event.target.value);
                onFilterChange();
              }}
              className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
            >
              {monthOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        ) : periodMode === 'quarter' ? (
          <div>
            <label
              htmlFor="cls-quarter"
              className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
            >
              Quý đánh giá
            </label>
            <select
              id="cls-quarter"
              value={selectedQuarter}
              onChange={(event) => {
                setSelectedQuarter(event.target.value);
                onFilterChange();
              }}
              disabled={quarterOptions.length === 0}
              className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] py-2 px-3 disabled:opacity-60 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
            >
              {quarterOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            {quarterOptions.length === 0 && (
              <p className="mt-1.5 text-xs text-on-surface-variant">Chưa có quý nào kết thúc.</p>
            )}
          </div>
        ) : periodMode === 'half-year' ? (
          <div>
            <label
              htmlFor="cls-six-month"
              className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
            >
              Kỳ 6 tháng
            </label>
            <select
              id="cls-six-month"
              value={selectedSixMonth}
              onChange={(event) => {
                setSelectedSixMonth(event.target.value);
                onFilterChange();
              }}
              disabled={sixMonthOptions.length === 0}
              className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] py-2 px-3 disabled:opacity-60 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
            >
              {sixMonthOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            {sixMonthOptions.length === 0 && (
              <p className="mt-1.5 text-xs text-on-surface-variant">
                Chưa có kỳ 6 tháng nào kết thúc.
              </p>
            )}
          </div>
        ) : (
          <div>
            <label
              htmlFor="cls-annual"
              className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
            >
              Năm đánh giá
            </label>
            <select
              id="cls-annual"
              value={selectedAnnual}
              onChange={(event) => {
                setSelectedAnnual(event.target.value);
                onFilterChange();
              }}
              disabled={annualOptions.length === 0}
              className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] py-2 px-3 disabled:opacity-60 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
            >
              {annualOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            {annualOptions.length === 0 && (
              <p className="mt-1.5 text-xs text-on-surface-variant">
                Chưa có năm đánh giá nào kết thúc.
              </p>
            )}
          </div>
        )}

        <div>
          <label
            htmlFor="cls-org"
            className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
          >
            Đơn vị
          </label>
          <OrgUnitSelect
            id="cls-org"
            value={orgFilter}
            onChange={(value) => {
              setOrgFilter(value);
              onFilterChange();
            }}
            orgUnits={orgUnits}
            hiddenTopLevelUnit={hiddenTopLevelUnit}
            allOptionLabel="Tất cả đơn vị"
            className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="cls-search"
            className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
          >
            Tìm quân nhân
          </label>
          <input
            type="search"
            id="cls-search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              onFilterChange();
            }}
            placeholder="Nhập họ và tên..."
            className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
          />
        </div>
      </div>
    </section>
  );
}
