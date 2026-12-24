import React, { useMemo, useState } from 'react';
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

export function ReportPage() {
  const [isExportingExcel, setIsExportingExcel] = useState(false);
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

  const savedRecords = useMemo(() => {
    return scores
      .filter((s) => s.period === selectedMonth && s.status === 'Đã lưu')
      .map((sc) => {
        const subj = subjects.find((s) => s.id === sc.subjectId);
        if (!subj) return null;
        return {
          subject: subj,
          score: sc.finalScore,
          classification: classifyScore(sc.finalScore, sc.article14Violation),
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [scores, subjects, selectedMonth, classifyScore]);

  const monthComparison = useMemo(() => {
    return AVAILABLE_MONTHS.map((m) => {
      const mSaved = scores.filter((s) => s.period === m.value && s.status === 'Đã lưu');
      let goodOrAbove = 0;
      mSaved.forEach((sc) => {
        const subj = subjects.find((s) => s.id === sc.subjectId);
        if (!subj) return;
        const cls = classifyScore(sc.finalScore, sc.article14Violation);
        if (cls.key === 'xs' || cls.key === 'tot') {
          goodOrAbove += 1;
        }
      });
      const total = mSaved.length;
      const pct = total > 0 ? (goodOrAbove / total) * 100 : 0;
      return {
        label: `Tháng ${m.short}`,
        pct,
        goodOrAbove,
        total,
      };
    });
  }, [scores, subjects, classifyScore]);

  const unitComparison = useMemo(() => {
    return orgUnits.map((unit) => {
      const unitItems = savedRecords.filter(
        (r) => r.subject.group === unit || r.subject.name === unit,
      );
      const counts = { xs: 0, tot: 0, kha: 0, ht: 0, kht: 0 };
      unitItems.forEach((r) => {
        counts[r.classification.key] += 1;
      });
      return { unit, ...counts };
    });
  }, [orgUnits, savedRecords]);

  const summaryRows = useMemo(() => {
    const total = savedRecords.length;
    const groups: Array<{
      key: 'xs' | 'tot' | 'kha' | 'ht' | 'kht';
      label: string;
      textCls: string;
      icon: React.ComponentType<{ className?: string }>;
    }> = [
      {
        key: 'xs',
        label: 'Hoàn thành xuất sắc nhiệm vụ',
        textCls: 'text-success',
        icon: Award,
      },
      {
        key: 'tot',
        label: 'Hoàn thành tốt nhiệm vụ',
        textCls: 'text-primary',
        icon: CheckCircle2,
      },
      {
        key: 'kha',
        label: 'Hoàn thành khá nhiệm vụ',
        textCls: 'text-info',
        icon: TrendingUp,
      },
      {
        key: 'ht',
        label: 'Hoàn thành nhiệm vụ',
        textCls: 'text-warning',
        icon: MinusCircle,
      },
      {
        key: 'kht',
        label: 'Không hoàn thành',
        textCls: 'text-on-surface-variant',
        icon: XCircle,
      },
    ];

    return groups.map((g) => {
      const matched = savedRecords.filter((r) => r.classification.key === g.key);
      const pct = total > 0 ? `${((matched.length / total) * 100).toFixed(1)}%` : '0.0%';
      const names =
        matched.length > 0
          ? matched
              .slice(0, 6)
              .map((m) => m.subject.name)
              .join(', ')
          : '—';
      return {
        ...g,
        count: matched.length,
        pct,
        names,
      };
    });
  }, [savedRecords]);

  const handleExportExcel = async () => {
    if (isExportingExcel) return;
    setIsExportingExcel(true);
    try {
      const { exportClassificationReportExcel } = await import('../utils/exportReportExcel');
      const savedPath = await exportClassificationReportExcel({
        selectedMonth,
        selectedMonthShort,
        records: savedRecords.map((r) => ({
          militaryCode:
            (r.subject.militaryCode !== undefined ? r.subject.militaryCode : r.subject.id) || '—',
          name: r.subject.name,
          unit: r.subject.group,
          score: r.score,
          classificationLabel: r.classification.label,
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
          ? `Đã xuất tệp báo cáo xếp loại Tháng ${selectedMonthShort} (.xlsx) tại: ${savedPath}`
          : `Đã xuất tệp báo cáo xếp loại Tháng ${selectedMonthShort} (.xlsx).`,
        'success',
        savedPath
          ? {
              label: 'Mở thư mục tải xuống',
              onClick: () => invoke('open_downloads_folder').catch((error) => {
                console.error('Không thể mở thư mục tải xuống:', error);
                showToast('Không thể mở thư mục tải xuống.', 'error');
              }),
            }
          : undefined,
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
      subtitle={`Tháng ${selectedMonthShort}`}
      backAction={{
        label: `Quay lại ${getRouteLabel(backTarget)}`,
        onClick: () => goBack('classification'),
      }}
    >
      {/* Report Action Bar */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="flex flex-wrap items-center gap-2 font-body text-[13.5px] text-on-surface-variant">
          <span className="font-semibold text-on-surface">
            Kỳ báo cáo: Tháng {selectedMonthShort}
          </span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{savedRecords.length} hồ sơ đã lưu</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportExcel}
            disabled={isExportingExcel}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#185C37] bg-[#217346] text-white font-label text-[13px] font-semibold hover:bg-[#185C37] hover:border-[#13452A] shadow-xs transition-colors whitespace-nowrap disabled:opacity-60"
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
        selectedMonthShort={selectedMonthShort}
        savedCount={savedRecords.length}
      />
    </Layout>
  );
}
