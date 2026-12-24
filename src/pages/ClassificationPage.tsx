import React, { useMemo, useState } from 'react';
import {
  Award,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CheckCircle2,
  Clock,
  FileBarChart2,
  MinusCircle,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import { Layout } from '../components/Layout';
import { Pagination } from '../components/Pagination';
import { useAppData } from '../context/AppDataContext';
import { CURRENT_MONTH_VALUE } from '../data/initialData';
import { calculateQuarterlyScore, getCompletedQuarterOptions } from '../utils/quarterlyScoring';
import type { ThresholdTone } from '../types/emulation';
import {
  formatTierRangeCompact,
  getNormalizedTiers,
  getToneTextClasses,
} from '../utils/thresholdUtils';

function getToneIcon(tone: ThresholdTone) {
  if (tone === 'success') return Award;
  if (tone === 'primary') return CheckCircle2;
  if (tone === 'info') return TrendingUp;
  if (tone === 'warning') return MinusCircle;
  return XCircle;
}

export function ClassificationPage() {
  const { subjects, scores, orgUnits, thresholds, classifyScore, navigate } =
    useAppData();

  const [periodMode, setPeriodMode] = useState<'month' | 'quarter'>('month');
  const quarterOptions = useMemo(() => getCompletedQuarterOptions(scores.map((score) => score.period)), [scores]);
  const [selectedQuarter, setSelectedQuarter] = useState(() => {
    const options = getCompletedQuarterOptions([]);
    return options[0]?.value ?? '';
  });
  const [month, setMonth] = useState(CURRENT_MONTH_VALUE);
  const [orgFilter, setOrgFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [sortField, setSortField] = useState<'rank' | 'name' | 'level' | 'org' | 'score' | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const pageSize = 8;

  const monthOptions = useMemo(() => {
    const periods = Array.from(new Set([CURRENT_MONTH_VALUE, ...scores.map((score) => score.period)]));
    return periods.sort((a, b) => b.localeCompare(a)).map((value) => {
      const [year, monthNumber] = value.split('-');
      const short = `${monthNumber}/${year}`;
      return { value, short, label: `Tháng ${short}` };
    });
  }, [scores]);

  const monthShort =
    monthOptions.find((m) => m.value === month)?.short ?? monthOptions[0]?.short ?? '';
  const periodLabel = periodMode === 'month' ? `Tháng ${monthShort}` : selectedQuarterOption?.label ?? 'Chưa có quý đã kết thúc';

  const selectedQuarterOption = quarterOptions.find((option) => option.value === selectedQuarter) ?? quarterOptions[0];
  const monthRecords = useMemo(() => {
    const monthScores = scores.filter((score) => score.period === month);
    const sortedSaved = monthScores
      .filter((score) => score.status === 'Đã lưu')
      .sort((a, b) => b.finalScore - a.finalScore);
    const rankMap = new Map(sortedSaved.map((score, index) => [score.subjectId, index + 1]));

    return monthScores
      .map((score) => {
        const subject = subjects.find((item) => item.id === score.subjectId);
        if (!subject) return null;
        return {
          subjectId: subject.id,
          name: subject.name,
          level: subject.rank,
          org: subject.group,
          score: score.finalScore,
          article14Violation: Boolean(score.article14Violation),
          status: score.status,
          rank: score.status === 'Đã lưu' ? rankMap.get(subject.id) ?? null : null,
          period: monthShort,
        };
      })
      .filter((record): record is NonNullable<typeof record> => record !== null);
  }, [subjects, scores, month, monthShort]);

  const quarterRecords = useMemo(() => {
    if (!selectedQuarterOption) return [];
    const { year, quarter, label } = selectedQuarterOption;
    const records = subjects.map((subject) => {
      const monthlyScores = scores.filter((score) => score.subjectId === subject.id);
      const summary = calculateQuarterlyScore(monthlyScores, year, quarter);
      return {
        subjectId: subject.id,
        name: subject.name,
        level: subject.rank,
        org: subject.group,
        score: summary.score,
        article14Violation: summary.article14Violation,
        status: 'Đã tổng hợp',
        rank: null as number | null,
        period: label,
      };
    });
    const sorted = [...records].sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, 'vi'));
    const rankMap = new Map(sorted.map((record, index) => [record.subjectId, index + 1]));
    return records.map((record) => ({ ...record, rank: rankMap.get(record.subjectId) ?? null }));
  }, [subjects, scores, selectedQuarterOption]);

  const records = periodMode === 'month' ? monthRecords : quarterRecords;

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    const result = records.filter(
      (r) =>
        (orgFilter === 'all' || r.org === orgFilter || r.name === orgFilter) &&
        (!q || r.name.toLowerCase().includes(q)),
    );

    if (!sortField) return result;

    return result.sort((a, b) => {
      let comparison = 0;
      if (sortField === 'rank') {
        if (a.rank === null && b.rank !== null) return 1;
        if (b.rank === null && a.rank !== null) return -1;
        comparison = (a.rank ?? 0) - (b.rank ?? 0);
      } else if (sortField === 'score') {
        comparison = a.score - b.score;
      } else {
        const aValue = String(a[sortField] ?? '');
        const bValue = String(b[sortField] ?? '');
        comparison = aValue.localeCompare(bValue, 'vi', { numeric: true, sensitivity: 'base' });
      }
      return sortDirection === 'asc' ? comparison : -comparison;
    });
  }, [records, orgFilter, search, sortField, sortDirection]);

  const toggleSort = (field: Exclude<typeof sortField, null>) => {
    if (sortField !== field) {
      setSortField(field);
      setSortDirection('asc');
    } else if (sortDirection === 'asc') {
      setSortDirection('desc');
    } else {
      setSortField(null);
      setSortDirection('asc');
    }
    setPage(1);
  };

  const sortHeader = (field: Exclude<typeof sortField, null>, label: string, align = '') => {
    const SortIcon = sortField !== field
      ? ArrowUpDown
      : sortDirection === 'asc'
        ? ArrowUp
        : ArrowDown;

    return (
      <button
        type="button"
        onClick={() => toggleSort(field)}
        className={`inline-flex items-center gap-1.5 hover:text-on-surface ${align}`}
        aria-label={`Sắp xếp theo ${label}: ${sortField !== field ? 'chưa sắp xếp' : sortDirection === 'asc' ? 'tăng dần' : 'giảm dần'}`}
        title={`Sắp xếp theo ${label}`}
      >
        <span>{label}</span>
        <SortIcon className={`w-3.5 h-3.5 ${sortField === field ? 'text-primary' : ''}`} />
      </button>
    );
  };

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageSlice = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const stats = useMemo(() => {
    const saved = filtered.filter((r) => periodMode === 'quarter' || r.status === 'Đã lưu');
    const counts = { xs: 0, tot: 0, kha: 0, ht: 0, kht: 0 };
    saved.forEach((r) => {
      const cls = classifyScore(r.score, r.article14Violation);
      counts[cls.key] += 1;
    });
    const total = saved.length;
    const pct = (n: number) => (total ? `${((n / total) * 100).toFixed(1)}%` : '0.0%');
    const widthPct = (n: number) => (total ? (n / total) * 100 : 0);

    return { savedCount: total, counts, pct, widthPct };
  }, [filtered, classifyScore, periodMode]);

  const activeTiersDesc = getNormalizedTiers(thresholds.individual);
  const compactThresholdSummary = [...activeTiersDesc]
    .reverse()
    .map((tier) => {
      const idx = activeTiersDesc.findIndex((t) => t.id === tier.id);
      return formatTierRangeCompact(activeTiersDesc, idx);
    })
    .join(' · ');

  return (
    <Layout title="Xếp loại hoàn thành nhiệm vụ" subtitle={periodLabel}>
      {/* Scope Tabs + Filter Bar */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 sm:p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-outline-variant">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('report')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#1D4ED8] bg-[#2563EB] text-white font-label text-[13px] font-semibold hover:bg-[#1D4ED8] shadow-xs transition-colors whitespace-nowrap"
            >
              <FileBarChart2 className="w-4 h-4 text-white" />
              <span>Báo cáo xếp loại</span>
            </button></div>
        </div>

      {/* Summary KPI Cards */}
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
          <span className="font-label text-[12px] font-medium text-primary">
            Hoàn thành tốt
          </span>
          <p className="font-display text-[30px] leading-9 font-bold text-primary tabular-nums">
            {stats.counts.tot}
          </p>
          <span className="font-mono text-[12.5px] text-on-surface-variant tabular-nums">
            {stats.pct(stats.counts.tot)}
          </span>
        </article>

        <article className="h-full bg-surface-container-lowest border border-outline-variant rounded-xl p-4 flex flex-col justify-between gap-2">
          <span className="font-label text-[12px] font-medium text-info">
            Hoàn thành khá
          </span>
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
            onClick={() => { setPeriodMode('month'); setPage(1); }}
            aria-pressed={periodMode === 'month'}
            className={`rounded-lg px-3.5 py-2 text-[13px] font-semibold transition-colors ${periodMode === 'month' ? 'bg-primary text-white' : 'border border-outline-variant text-on-surface-variant hover:bg-surface-container-low'}`}
          >
            Theo tháng
          </button>
          <button
            type="button"
            onClick={() => { setPeriodMode('quarter'); setPage(1); }}
            aria-pressed={periodMode === 'quarter'}
            className={`rounded-lg px-3.5 py-2 text-[13px] font-semibold transition-colors ${periodMode === 'quarter' ? 'bg-primary text-white' : 'border border-outline-variant text-on-surface-variant hover:bg-surface-container-low'}`}
          >
            Theo quý
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {periodMode === 'month' ? (
            <div>
              <label htmlFor="cls-month" className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5">
                Tháng thi đua
              </label>
              <select
                id="cls-month"
                value={month}
                onChange={(event) => { setMonth(event.target.value); setPage(1); }}
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
              >
                {monthOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            </div>
          ) : (
            <div>
              <label htmlFor="cls-quarter" className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5">
                Quý đánh giá
              </label>
              <select
                id="cls-quarter"
                value={selectedQuarterOption?.value ?? ''}
                onChange={(event) => { setSelectedQuarter(event.target.value); setPage(1); }}
                disabled={quarterOptions.length === 0}
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] py-2 px-3 disabled:opacity-60 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
              >
                {quarterOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
              {quarterOptions.length === 0 && <p className="mt-1.5 text-xs text-on-surface-variant">Chưa có quý nào kết thúc.</p>}
            </div>
          )}

          <div>
            <label htmlFor="cls-org" className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5">Đơn vị</label>
            <select
              id="cls-org"
              value={orgFilter}
              onChange={(event) => { setOrgFilter(event.target.value); setPage(1); }}
              className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
            >
              <option value="all">Tất cả đơn vị</option>
              {orgUnits.map((unit) => <option key={unit} value={unit}>{unit}</option>)}
            </select>
          </div>

          <div>
            <label htmlFor="cls-search" className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5">Tìm quân nhân</label>
            <input
              type="search"
              id="cls-search"
              value={search}
              onChange={(event) => { setSearch(event.target.value); setPage(1); }}
              placeholder="Nhập họ và tên..."
              className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* Classification Table */}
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
              {filtered.length === 0 ? (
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
                        {r.org}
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
                            periodMode === 'quarter' || r.status === 'Đã lưu' ? 'text-success' : 'text-on-surface-variant'
                          }`}
                        >
                          {periodMode === 'quarter' ? (
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          ) : isSaved ? (
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          ) : (
                            <Clock className="w-3.5 h-3.5 shrink-0" />
                          )}
                          <span>{periodMode === 'quarter' ? 'Đã tổng hợp' : r.status}</span>
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-[13px] text-outline tabular-nums">
                        {r.period}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        {periodMode === 'quarter' ? (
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
          totalItems={filtered.length}
          pageSize={pageSize}
          onPageChange={setPage}
          itemLabel="quân nhân"
        />
      </section>
    </Layout>
  );
}
