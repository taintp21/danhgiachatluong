import React, { useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  FileSpreadsheet,
  MinusCircle,
  Printer,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import { Layout } from '../components/Layout';
import { getRouteLabel, useAppData } from '../context/AppDataContext';
import { AVAILABLE_MONTHS } from '../data/initialData';

export function ReportPage() {
  const [isExportingExcel, setIsExportingExcel] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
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
          classification: classifyScore(sc.finalScore, subj.type, sc.article14Violation),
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
        const cls = classifyScore(sc.finalScore, subj.type, sc.article14Violation);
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
      await exportClassificationReportExcel({
        selectedMonth,
        selectedMonthShort,
        records: savedRecords.map((r) => ({
          militaryCode:
            (r.subject.militaryCode !== undefined ? r.subject.militaryCode : r.subject.id) || '—',
          name: r.subject.name,
          type: r.subject.type,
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
      showToast(`Đã xuất tệp báo cáo xếp loại Tháng ${selectedMonthShort} (.xlsx).`);
    } catch {
      showToast('Không thể xuất tệp Excel. Vui lòng thử lại.');
    } finally {
      setIsExportingExcel(false);
    }
  };

  const handleExportPdf = async () => {
    if (isExportingPdf) return;
    setIsExportingPdf(true);
    try {
      const { exportClassificationReportPdf } = await import('../utils/exportReportPdf');
      await exportClassificationReportPdf({
        selectedMonth,
        selectedMonthShort,
        monthComparison,
        unitComparison,
        summaryRows: summaryRows.map((row) => ({
          label: row.label,
          count: row.count,
          pct: row.pct,
          names: row.names,
        })),
        records: savedRecords.map((r) => ({
          militaryCode:
            (r.subject.militaryCode !== undefined ? r.subject.militaryCode : r.subject.id) || '—',
          name: r.subject.name,
          type: r.subject.type,
          unit: r.subject.group,
          score: r.score,
          classificationLabel: r.classification.label,
        })),
      });
      showToast(`Đã xuất tệp báo cáo xếp loại Tháng ${selectedMonthShort} (.pdf).`);
    } catch {
      showToast('Không thể xuất tệp PDF. Vui lòng thử lại.');
    } finally {
      setIsExportingPdf(false);
    }
  };

  const backTarget = previousRoute ?? 'classification';

  return (
    <Layout
      title="Xếp loại nhiệm vụ / Báo cáo xếp loại"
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
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface font-label text-[13px] font-medium hover:bg-surface-container-low transition-colors whitespace-nowrap disabled:opacity-60"
          >
            <FileSpreadsheet className="w-4 h-4 text-on-surface-variant" />
            <span>{isExportingExcel ? 'Đang xuất...' : 'Xuất Excel'}</span>
          </button>
          <button
            type="button"
            onClick={handleExportPdf}
            disabled={isExportingPdf}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary text-on-primary font-label text-[13px] font-semibold hover:opacity-90 transition-opacity whitespace-nowrap disabled:opacity-60"
          >
            <Printer className="w-4 h-4" />
            <span>{isExportingPdf ? 'Đang xuất...' : 'Xuất PDF'}</span>
          </button>
        </div>
      </section>

      {/* Comparison Row */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <article className="lg:col-span-6 bg-surface-container-lowest border border-outline-variant rounded-xl p-5 sm:p-6 flex flex-col gap-5">
          <div>
            <h2 className="font-title text-[15.5px] font-semibold text-on-surface">
              So sánh tỷ lệ giữa các tháng
            </h2>
            <p className="font-body text-[13px] text-on-surface-variant mt-0.5">
              Tỷ lệ % đối tượng đạt mức Hoàn thành tốt trở lên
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
              So sánh xếp loại theo đơn vị (Tháng {selectedMonthShort})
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
                  <tr key={row.unit} className="hover:bg-surface-container-low/40 transition-colors">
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
            Bảng tổng hợp chi tiết kết quả xếp loại Tháng {selectedMonthShort}
          </h2>
          <span className="font-body text-[13px] text-on-surface-variant whitespace-nowrap tabular-nums">
            {savedRecords.length} kết quả đã lưu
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
    </Layout>
  );
}
