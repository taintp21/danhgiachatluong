import React, { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { invoke } from '@tauri-apps/api/core';
import {
  Award,
  CheckCircle2,
  FileSpreadsheet,
  MinusCircle,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import { Layout } from '../components/Layout';
import { ReportComparisonSections } from '../components/ReportComparisonSections';
import { getRouteLabel, useAppData } from '../context/AppDataContext';
import { AVAILABLE_MONTHS } from '../data/initialData';
import { apiGetOrgUnitHierarchy } from '../utils/apiClient';
import { calculateQuarterlyScore, getCompletedQuarterOptions } from '../utils/quarterlyScoring';
import { calculateAnnualScore, getCompletedAnnualOptions } from '../utils/annualScoring';
import { calculateSixMonthScore, getCompletedSixMonthOptions } from '../utils/sixMonthScoring';
import { formatOrgUnitDisplayName, getHiddenSingleTopLevelUnit } from '../utils/orgUnitDisplay';

type ReportMode = 'month' | 'quarter' | 'half-year' | 'year';

interface ReportNavigationState {
  reportMode?: ReportMode;
  reportMonth?: string;
  reportQuarter?: string;
  reportSixMonth?: string;
  reportAnnual?: string;
}

export function ReportPage() {
  const location = useLocation();
  const navigationState = (location.state ?? {}) as ReportNavigationState;
  const [periodMode, setPeriodMode] = useState<ReportMode>(navigationState.reportMode ?? 'month');
  const [reportMonth, setReportMonth] = useState(navigationState.reportMonth ?? '');
  const [selectedQuarter, setSelectedQuarter] = useState(navigationState.reportQuarter ?? '');
  const [selectedSixMonth, setSelectedSixMonth] = useState(navigationState.reportSixMonth ?? '');
  const [selectedAnnual, setSelectedAnnual] = useState(navigationState.reportAnnual ?? '');
  const [isExportingExcel, setIsExportingExcel] = useState(false);
  const [unitHierarchy, setUnitHierarchy] = useState<
    Array<{ name: string; parentName: string | null }>
  >([]);
  const {
    subjects,
    scores,
    orgUnits,
    selectedMonth,
    selectedMonthShort,
    previousRoute,
    classifyScore,
    goBack,
    showToast,
  } = useAppData();

  useEffect(() => {
    let active = true;
    apiGetOrgUnitHierarchy()
      .then((items) => {
        if (active) setUnitHierarchy(items);
      })
      .catch(() => {
        if (active) setUnitHierarchy(orgUnits.map((name) => ({ name, parentName: null })));
      });
    return () => {
      active = false;
    };
  }, [orgUnits]);

  const hiddenTopLevelUnit = useMemo(
    () => getHiddenSingleTopLevelUnit(orgUnits, unitHierarchy),
    [unitHierarchy, orgUnits]
  );

  const effectiveMonth = reportMonth || selectedMonth;
  const monthOptions = useMemo(() => {
    const periods = Array.from(new Set([effectiveMonth, ...scores.map((score) => score.period)]));
    return periods
      .sort((a, b) => b.localeCompare(a))
      .map((value) => {
        const [year, month] = value.split('-');
        return { value, label: `Tháng ${month}/${year}` };
      });
  }, [scores, effectiveMonth]);

  const quarterOptions = useMemo(
    () => getCompletedQuarterOptions(scores.map((score) => score.period)),
    [scores]
  );
  const activeQuarter =
    quarterOptions.find((option) => option.value === selectedQuarter) ?? quarterOptions[0];
  const sixMonthOptions = useMemo(
    () => getCompletedSixMonthOptions(scores.map((score) => score.period)),
    [scores]
  );
  const activeSixMonth =
    sixMonthOptions.find((option) => option.value === selectedSixMonth) ?? sixMonthOptions[0];
  const annualOptions = useMemo(
    () => getCompletedAnnualOptions(scores.map((score) => score.period)),
    [scores]
  );
  const activeAnnual =
    annualOptions.find((option) => option.value === selectedAnnual) ?? annualOptions[0];
  const monthShort =
    monthOptions.find((option) => option.value === effectiveMonth)?.label.replace('Tháng ', '') ??
    selectedMonthShort;
  const periodKey =
    periodMode === 'month'
      ? effectiveMonth
      : periodMode === 'quarter'
        ? (activeQuarter?.value ?? '')
        : periodMode === 'half-year'
          ? (activeSixMonth?.value ?? '')
          : (activeAnnual?.value ?? '');
  const periodLabel =
    periodMode === 'month'
      ? `Tháng ${monthShort}`
      : periodMode === 'quarter'
        ? (activeQuarter?.label ?? 'Chưa có quý đã kết thúc')
        : periodMode === 'half-year'
          ? (activeSixMonth?.label ?? 'Chưa có kỳ 6 tháng đã kết thúc')
          : (activeAnnual?.label ?? 'Chưa có năm đánh giá đã kết thúc');

  const savedRecords = useMemo(() => {
    if (periodMode === 'month') {
      return scores
        .filter((score) => score.period === effectiveMonth && score.status === 'Đã lưu')
        .map((score) => {
          const subject = subjects.find((item) => item.id === score.subjectId);
          if (!subject) return null;
          return {
            subject,
            score: score.finalScore,
            classification: classifyScore(score.finalScore, score.article14Violation),
          };
        })
        .filter((item): item is NonNullable<typeof item> => item !== null);
    }

    if (periodMode === 'quarter') {
      if (!activeQuarter) return [];
      const { year, quarter } = activeQuarter;
      return subjects.flatMap((subject) => {
        const monthlyScores = scores.filter(
          (score) => score.subjectId === subject.id && score.status === 'Đã lưu'
        );
        const firstMonth = (quarter - 1) * 3 + 1;
        const quarterScores = monthlyScores.filter((score) => {
          const [scoreYear, scoreMonth] = score.period.split('-').map(Number);
          return scoreYear === year && scoreMonth >= firstMonth && scoreMonth < firstMonth + 3;
        });
        if (quarterScores.length === 0) return [];
        const summary = calculateQuarterlyScore(quarterScores, year, quarter);
        return [
          {
            subject,
            score: summary.score,
            classification: classifyScore(summary.score, summary.article14Violation),
          },
        ];
      });
    }

    if (periodMode === 'half-year') {
      if (!activeSixMonth) return [];
      return subjects.flatMap((subject) => {
        const sixMonthScores = scores.filter(
          (score) =>
            score.subjectId === subject.id &&
            score.status === 'Đã lưu' &&
            score.period >= activeSixMonth.startPeriod &&
            score.period <= activeSixMonth.endPeriod
        );
        if (sixMonthScores.length === 0) return [];
        const summary = calculateSixMonthScore(
          sixMonthScores,
          activeSixMonth.startYear,
          activeSixMonth.half
        );
        return [
          {
            subject,
            score: summary.score,
            classification: classifyScore(summary.score, summary.article14Violation),
          },
        ];
      });
    }

    if (!activeAnnual) return [];
    return subjects.flatMap((subject) => {
      const annualScores = scores.filter(
        (score) =>
          score.subjectId === subject.id &&
          score.status === 'Đã lưu' &&
          score.period >= `${activeAnnual.startYear}-11` &&
          score.period <= `${activeAnnual.endYear}-10`
      );
      if (annualScores.length === 0) return [];
      const summary = calculateAnnualScore(annualScores, activeAnnual.startYear);
      return [
        {
          subject,
          score: summary.score,
          classification: classifyScore(summary.score, summary.article14Violation),
        },
      ];
    });
  }, [
    periodMode,
    effectiveMonth,
    activeQuarter,
    activeSixMonth,
    activeAnnual,
    scores,
    subjects,
    classifyScore,
  ]);

  const monthComparison = useMemo(() => {
    return AVAILABLE_MONTHS.map((month) => {
      const monthSaved = scores.filter(
        (score) => score.period === month.value && score.status === 'Đã lưu'
      );
      let goodOrAbove = 0;
      monthSaved.forEach((score) => {
        const subject = subjects.find((item) => item.id === score.subjectId);
        if (!subject) return;
        const classification = classifyScore(score.finalScore, score.article14Violation);
        if (classification.key === 'xs' || classification.key === 'tot') goodOrAbove += 1;
      });
      const total = monthSaved.length;
      return {
        label: `Tháng ${month.short}`,
        pct: total > 0 ? (goodOrAbove / total) * 100 : 0,
        goodOrAbove,
        total,
      };
    });
  }, [scores, subjects, classifyScore]);

  const unitComparison = useMemo(() => {
    return orgUnits.map((unit) => {
      const unitItems = savedRecords.filter(
        (record) => record.subject.group === unit || record.subject.name === unit
      );
      const counts = { xs: 0, tot: 0, kha: 0, ht: 0, kht: 0 };
      unitItems.forEach((record) => {
        counts[record.classification.key] += 1;
      });
      return { unit: formatOrgUnitDisplayName(unit, hiddenTopLevelUnit), ...counts };
    });
  }, [orgUnits, savedRecords, hiddenTopLevelUnit]);

  const summaryRows = useMemo(() => {
    const total = savedRecords.length;
    const groups: Array<{
      key: 'xs' | 'tot' | 'kha' | 'ht' | 'kht';
      label: string;
      textCls: string;
      icon: React.ComponentType<{ className?: string }>;
    }> = [
      { key: 'xs', label: 'Hoàn thành xuất sắc nhiệm vụ', textCls: 'text-success', icon: Award },
      { key: 'tot', label: 'Hoàn thành tốt nhiệm vụ', textCls: 'text-primary', icon: CheckCircle2 },
      { key: 'kha', label: 'Hoàn thành khá nhiệm vụ', textCls: 'text-info', icon: TrendingUp },
      { key: 'ht', label: 'Hoàn thành nhiệm vụ', textCls: 'text-warning', icon: MinusCircle },
      { key: 'kht', label: 'Không hoàn thành', textCls: 'text-on-surface-variant', icon: XCircle },
    ];
    return groups.map((group) => {
      const matched = savedRecords.filter((record) => record.classification.key === group.key);
      return {
        ...group,
        count: matched.length,
        pct: total > 0 ? `${((matched.length / total) * 100).toFixed(1)}%` : '0.0%',
        names:
          matched.length > 0
            ? matched
                .slice(0, 6)
                .map((item) => item.subject.name)
                .join(', ')
            : '—',
      };
    });
  }, [savedRecords]);

  const handleExportExcel = async () => {
    if (isExportingExcel || !periodKey) return;
    setIsExportingExcel(true);
    try {
      const { exportClassificationReportExcel } = await import('../utils/exportReportExcel');
      const savedPath = await exportClassificationReportExcel({
        periodKey,
        periodLabel,
        records: savedRecords.map((record) => ({
          militaryCode:
            (record.subject.militaryCode !== undefined
              ? record.subject.militaryCode
              : record.subject.id) || '—',
          name: record.subject.name,
          unit: formatOrgUnitDisplayName(record.subject.group, hiddenTopLevelUnit),
          score: record.score,
          classificationLabel: record.classification.label,
        })),
        unitComparison,
        summaryRows: summaryRows.map((row) => ({
          label: row.label,
          count: row.count,
          pct: row.pct,
          names: row.names,
        })),
      });
      showToast(
        savedPath
          ? `Đã xuất tệp báo cáo xếp loại ${periodLabel} (.xlsx) tại: ${savedPath}`
          : `Đã xuất tệp báo cáo xếp loại ${periodLabel} (.xlsx).`,
        'success',
        savedPath
          ? {
              label: 'Mở thư mục tải xuống',
              onClick: () =>
                invoke('open_downloads_folder').catch((error) => {
                  console.error('Không thể mở thư mục tải xuống:', error);
                  showToast('Không thể mở thư mục tải xuống.', 'error');
                }),
            }
          : undefined
      );
    } catch {
      showToast('Không thể xuất tệp Excel. Vui lòng thử lại.');
    } finally {
      setIsExportingExcel(false);
    }
  };

  const backTarget = previousRoute ?? 'classification';

  return (
    <Layout
      title="Xếp loại hoàn thành nhiệm vụ / Báo cáo xếp loại"
      subtitle={periodLabel}
      backAction={{
        label: `Quay lại ${getRouteLabel(backTarget)}`,
        onClick: () => goBack('classification'),
      }}
    >
      <section className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_auto] items-start gap-3 bg-surface-container-lowest border border-outline-variant rounded-xl px-5 py-3.5 no-print">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPeriodMode('month')}
              aria-pressed={periodMode === 'month'}
              className={`rounded-lg px-3 py-2 text-[13px] font-semibold ${periodMode === 'month' ? 'bg-primary text-white' : 'border border-outline-variant text-on-surface-variant'}`}
            >
              Theo tháng
            </button>
            <button
              type="button"
              onClick={() => setPeriodMode('quarter')}
              aria-pressed={periodMode === 'quarter'}
              className={`rounded-lg px-3 py-2 text-[13px] font-semibold ${periodMode === 'quarter' ? 'bg-primary text-white' : 'border border-outline-variant text-on-surface-variant'}`}
            >
              Theo quý
            </button>
            <button
              type="button"
              onClick={() => setPeriodMode('half-year')}
              aria-pressed={periodMode === 'half-year'}
              className={`rounded-lg px-3 py-2 text-[13px] font-semibold ${periodMode === 'half-year' ? 'bg-primary text-white' : 'border border-outline-variant text-on-surface-variant'}`}
            >
              6 tháng
            </button>
            <button
              type="button"
              onClick={() => setPeriodMode('year')}
              aria-pressed={periodMode === 'year'}
              className={`rounded-lg px-3 py-2 text-[13px] font-semibold ${periodMode === 'year' ? 'bg-primary text-white' : 'border border-outline-variant text-on-surface-variant'}`}
            >
              Theo năm
            </button>
          </div>
          <p className="w-full text-[11px] text-on-surface-variant">
            {periodMode === 'month'
              ? 'Điểm tháng = max(0, Tổng điểm tiêu chí + min(Điểm cộng, 5) − Điểm trừ)'
              : periodMode === 'quarter'
                ? 'Điểm quý = (Tổng điểm 3 tháng) / 3'
                : periodMode === 'half-year'
                  ? 'Điểm 6 tháng = (Tổng điểm 6 tháng) / 6'
                  : 'Điểm năm = (Tổng điểm 12 tháng) / 12'}
          </p>
          {periodMode === 'month' ? (
            <select
              aria-label="Chọn tháng báo cáo"
              value={effectiveMonth}
              onChange={(event) => setReportMonth(event.target.value)}
              className="rounded-lg border border-outline-variant bg-surface-container-low/60 text-[13px] py-2 px-3"
            >
              {monthOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          ) : periodMode === 'quarter' ? (
            <select
              aria-label="Chọn quý báo cáo"
              value={activeQuarter?.value ?? ''}
              onChange={(event) => setSelectedQuarter(event.target.value)}
              disabled={quarterOptions.length === 0}
              className="rounded-lg border border-outline-variant bg-surface-container-low/60 text-[13px] py-2 px-3 disabled:opacity-60"
            >
              {quarterOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          ) : periodMode === 'half-year' ? (
            <select
              aria-label="Chọn kỳ 6 tháng"
              value={activeSixMonth?.value ?? ''}
              onChange={(event) => setSelectedSixMonth(event.target.value)}
              disabled={sixMonthOptions.length === 0}
              className="rounded-lg border border-outline-variant bg-surface-container-low/60 text-[13px] py-2 px-3 disabled:opacity-60"
            >
              {sixMonthOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          ) : (
            <select
              aria-label="Chọn năm báo cáo"
              value={activeAnnual?.value ?? ''}
              onChange={(event) => setSelectedAnnual(event.target.value)}
              disabled={annualOptions.length === 0}
              className="rounded-lg border border-outline-variant bg-surface-container-low/60 text-[13px] py-2 px-3 disabled:opacity-60"
            >
              {annualOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          )}
        </div>
        <div className="flex min-w-0 flex-wrap items-center justify-end gap-3 lg:justify-self-end lg:whitespace-nowrap">
          <div className="flex min-w-0 flex-wrap items-center gap-2 font-body text-[13.5px] text-on-surface-variant">
            <span className="font-semibold text-on-surface">Kỳ báo cáo: {periodLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{savedRecords.length} hồ sơ</span>
          </div>
          <button
            type="button"
            onClick={handleExportExcel}
            disabled={isExportingExcel || !periodKey}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#185C37] bg-[#217346] text-white font-label text-[13px] font-semibold hover:bg-[#185C37] shadow-xs transition-colors whitespace-nowrap disabled:opacity-60"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>{isExportingExcel ? 'Đang xuất...' : 'Xuất Excel'}</span>
          </button>
        </div>
      </section>

      <ReportComparisonSections
        monthComparison={monthComparison}
        unitComparison={unitComparison}
        summaryRows={summaryRows}
        periodLabel={periodLabel}
        savedCount={savedRecords.length}
      />
    </Layout>
  );
}
