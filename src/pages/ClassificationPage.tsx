import React, { useEffect, useMemo, useState } from 'react';
import { Layout } from '../components/Layout';
import { ClassificationTable } from '../components/ClassificationTable';
import { ClassificationControlsPanel } from '../components/ClassificationControlsPanel';
import { useAppData } from '../context/AppDataContext';
import { CURRENT_MONTH_VALUE } from '../data/initialData';
import { apiGetOrgUnitHierarchy } from '../utils/apiClient';
import { calculateQuarterlyScore, getCompletedQuarterOptions } from '../utils/quarterlyScoring';
import { calculateAnnualScore, getCompletedAnnualOptions } from '../utils/annualScoring';
import { calculateSixMonthScore, getCompletedSixMonthOptions } from '../utils/sixMonthScoring';
import {
  formatTierRangeCompact,
  getNormalizedTiers,
} from '../utils/thresholdUtils';

export function ClassificationPage() {
  const { subjects, scores, orgUnits, thresholds, classifyScore, navigate } =
    useAppData();

  const [periodMode, setPeriodMode] = useState<'month' | 'quarter' | 'half-year' | 'year'>('month');
  const [unitHierarchy, setUnitHierarchy] = useState<Array<{ name: string; parentName: string | null }>>([]);

  useEffect(() => {
    let active = true;
    apiGetOrgUnitHierarchy()
      .then((items) => { if (active) setUnitHierarchy(items); })
      .catch(() => {
        if (active) setUnitHierarchy(orgUnits.map((name) => ({ name, parentName: null })));
      });
    return () => { active = false; };
  }, [orgUnits]);

  const topLevelUnits = useMemo(() => {
    const hierarchy = new Map(unitHierarchy.map(({ name, parentName }) => [name, parentName]));
    orgUnits.forEach((name) => { if (!hierarchy.has(name)) hierarchy.set(name, null); });
    return Array.from(hierarchy.entries())
      .filter(([, parentName]) => !parentName || !hierarchy.has(parentName))
      .map(([name]) => name);
  }, [unitHierarchy, orgUnits]);
  const hiddenTopLevelUnit = topLevelUnits.length === 1 ? topLevelUnits[0] : null;

  // Keep the filter options in the same parent -> child order as the unit tree.
  const orderedOrgUnits = useMemo(() => {
    const parentByName = new Map(unitHierarchy.map(({ name, parentName }) => [name, parentName]));
    orgUnits.forEach((name) => {
      if (!parentByName.has(name)) parentByName.set(name, null);
    });

    const originalOrder = new Map(orgUnits.map((name, index) => [name, index]));
    const childrenByParent = new Map<string | null, string[]>();
    parentByName.forEach((parentName, name) => {
      const parent = parentName && parentByName.has(parentName) ? parentName : null;
      const children = childrenByParent.get(parent) ?? [];
      children.push(name);
      childrenByParent.set(parent, children);
    });
    childrenByParent.forEach((children) => {
      children.sort((a, b) => (originalOrder.get(a) ?? 0) - (originalOrder.get(b) ?? 0));
    });

    const ordered: string[] = [];
    const visited = new Set<string>();
    const appendBranch = (name: string) => {
      if (visited.has(name)) return;
      visited.add(name);
      ordered.push(name);
      (childrenByParent.get(name) ?? []).forEach(appendBranch);
    };

    (childrenByParent.get(null) ?? []).forEach(appendBranch);
    // Preserve any remaining entries if malformed or cyclic hierarchy data is returned.
    orgUnits.forEach(appendBranch);
    return ordered;
  }, [unitHierarchy, orgUnits]);
  const quarterOptions = useMemo(() => getCompletedQuarterOptions(scores.map((score) => score.period)), [scores]);
  const sixMonthOptions = useMemo(() => getCompletedSixMonthOptions(scores.map((score) => score.period)), [scores]);
  const annualOptions = useMemo(() => getCompletedAnnualOptions(scores.map((score) => score.period)), [scores]);
  const [selectedSixMonth, setSelectedSixMonth] = useState(() => getCompletedSixMonthOptions([])[0]?.value ?? '');
  const [selectedAnnual, setSelectedAnnual] = useState(() => getCompletedAnnualOptions([])[0]?.value ?? '');
  const [selectedQuarter, setSelectedQuarter] = useState(() => {
    const options = getCompletedQuarterOptions([]);
    return options[0]?.value ?? '';
  });
  const [month, setMonth] = useState(CURRENT_MONTH_VALUE);
  const selectedSixMonthOption = sixMonthOptions.find((option) => option.value === selectedSixMonth) ?? sixMonthOptions[0];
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
  const selectedQuarterOption = quarterOptions.find((option) => option.value === selectedQuarter) ?? quarterOptions[0];
  const selectedAnnualOption = annualOptions.find((option) => option.value === selectedAnnual) ?? annualOptions[0];
  const periodLabel = periodMode === 'month'
    ? `Tháng ${monthShort}`
    : periodMode === 'quarter'
      ? selectedQuarterOption?.label ?? 'Chưa có quý đã kết thúc'
      : periodMode === 'half-year'
        ? selectedSixMonthOption?.label ?? 'Chưa có kỳ 6 tháng đã kết thúc'
        : selectedAnnualOption?.label ?? 'Chưa có năm đánh giá đã kết thúc';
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

  const sixMonthRecords = useMemo(() => {
    if (!selectedSixMonthOption) return [];
    const { startYear, half, label } = selectedSixMonthOption;
    const records = subjects.map((subject) => {
      const monthlyScores = scores.filter((score) => score.subjectId === subject.id);
      const summary = calculateSixMonthScore(monthlyScores, startYear, half);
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
  }, [subjects, scores, selectedSixMonthOption]);

  const annualRecords = useMemo(() => {
    if (!selectedAnnualOption) return [];
    const records = subjects.map((subject) => {
      const monthlyScores = scores.filter((score) => score.subjectId === subject.id);
      const summary = calculateAnnualScore(monthlyScores, selectedAnnualOption.startYear);
      return {
        subjectId: subject.id,
        name: subject.name,
        level: subject.rank,
        org: subject.group,
        score: summary.score,
        article14Violation: summary.article14Violation,
        status: 'Đã tổng hợp',
        rank: null as number | null,
        period: selectedAnnualOption.label,
      };
    });
    const sorted = [...records].sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, 'vi'));
    const rankMap = new Map(sorted.map((record, index) => [record.subjectId, index + 1]));
    return records.map((record) => ({ ...record, rank: rankMap.get(record.subjectId) ?? null }));
  }, [subjects, scores, selectedAnnualOption]);

  const records = periodMode === 'month'
    ? monthRecords
    : periodMode === 'quarter'
      ? quarterRecords
      : periodMode === 'half-year'
        ? sixMonthRecords
        : annualRecords;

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



  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageSlice = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const stats = useMemo(() => {
    const saved = filtered.filter((r) => periodMode !== 'month' || r.status === 'Đã lưu');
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
      <ClassificationControlsPanel
        stats={stats}
        periodMode={periodMode}
        setPeriodMode={setPeriodMode}
        month={month}
        setMonth={setMonth}
        selectedQuarter={selectedQuarterOption?.value ?? ''}
        setSelectedQuarter={setSelectedQuarter}
        quarterOptions={quarterOptions}
        selectedSixMonth={selectedSixMonthOption?.value ?? ''}
        setSelectedSixMonth={setSelectedSixMonth}
        sixMonthOptions={sixMonthOptions}
        selectedAnnual={selectedAnnualOption?.value ?? ''}
        setSelectedAnnual={setSelectedAnnual}
        annualOptions={annualOptions}
        monthOptions={monthOptions}
        orgFilter={orgFilter}
        setOrgFilter={setOrgFilter}
        orgUnits={orderedOrgUnits}
        hiddenTopLevelUnit={hiddenTopLevelUnit}
        search={search}
        setSearch={setSearch}
        onFilterChange={() => setPage(1)}
        onReport={() => navigate('report', {
          reportMode: periodMode,
          reportMonth: month,
          reportQuarter: selectedQuarterOption?.value ?? '',
          reportSixMonth: selectedSixMonthOption?.value ?? '',
          reportAnnual: selectedAnnualOption?.value ?? '',
        })}
      />

      <ClassificationTable
        pageSlice={pageSlice}
        hiddenTopLevelUnit={hiddenTopLevelUnit}
        filteredCount={filtered.length}
        periodMode={periodMode}
        sortField={sortField}
        sortDirection={sortDirection}
        onToggleSort={toggleSort}
        safePage={safePage}
        totalPages={totalPages}
        pageSize={pageSize}
        onPageChange={setPage}
      />

    </Layout>
  );
}
