import React, { useMemo } from 'react';
import {
  ArrowRightLeft,
  Award,
  CheckCircle2,
  Clock,
  FileEdit,
  MinusCircle,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import { Layout } from '../components/Layout';
import { getRouteLabel, useAppData } from '../context/AppDataContext';
import { AVAILABLE_MONTHS } from '../data/initialData';
import type { ThresholdTone } from '../types/emulation';
import { getToneTextClasses } from '../utils/thresholdUtils';

function renderToneIcon(tone: ThresholdTone) {
  if (tone === 'success') return <Award className="w-3.5 h-3.5 shrink-0" />;
  if (tone === 'primary') return <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />;
  if (tone === 'info') return <TrendingUp className="w-3.5 h-3.5 shrink-0" />;
  if (tone === 'warning') return <MinusCircle className="w-3.5 h-3.5 shrink-0" />;
  return <XCircle className="w-3.5 h-3.5 shrink-0" />;
}

export function SubjectDetailPage() {
  const {
    subjects,
    scores,
    selectedSubjectId,
    previousRoute,
    navigate,
    goBack,
    classifyScore,
  } = useAppData();

  const subject = useMemo(() => {
    const found = subjects.find((s) => s.id === selectedSubjectId);
    if (found) return found;
    return subjects.find((s) => s.type === 'Tập thể') ?? subjects[0];
  }, [subjects, selectedSubjectId]);

  const periodHistory = useMemo(() => {
    return AVAILABLE_MONTHS.map((m) => {
      const sc = scores.find((s) => s.subjectId === subject.id && s.period === m.value);
      return {
        period: m.short,
        score: sc ? sc.finalScore : null,
        status: sc ? sc.status : 'Chưa chấm',
        events: sc ? sc.events : [],
      };
    });
  }, [scores, subject.id]);

  const members = useMemo(
    () =>
      subjects.filter(
        (s) => s.type === 'Cá nhân' && s.group === subject.name && s.status !== 'Ngừng quản lý',
      ),
    [subjects, subject.name],
  );

  const currentMonthScore = periodHistory[0]?.score;
  const currentClassification =
    currentMonthScore !== null ? classifyScore(currentMonthScore, subject.type) : null;

  const statusTextCls =
    subject.status === 'Đã chuyển công tác'
      ? 'text-warning'
      : subject.status === 'Ngừng quản lý'
        ? 'text-on-surface-variant'
        : 'text-success';

  const isScoreable =
    subject.status === 'Đang hoạt động' || subject.status === 'Mới tiếp nhận';
  const backTarget = previousRoute ?? 'personnel';

  return (
    <Layout
      title={`Đối tượng thi đua / ${subject.name}`}
      backAction={{
        label: `Quay lại ${getRouteLabel(backTarget)}`,
        onClick: () => goBack('personnel'),
      }}
    >
      {/* Identity Card */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 sm:p-6 flex flex-col gap-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center font-headline text-[16px] sm:text-[18px] font-semibold shrink-0">
              {subject.subjectCode || (subject.type === 'Tập thể' ? 'TT' : subject.id.split('-')[0])}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="font-headline text-[18px] sm:text-[20px] leading-7 font-semibold text-on-surface tracking-tight">
                  {subject.name}
                </h2>
                <span className={`inline-flex items-center gap-1 font-label text-[12px] font-medium ${statusTextCls}`}>
                  {subject.status === 'Đã chuyển công tác' ? (
                    <ArrowRightLeft className="w-3.5 h-3.5 shrink-0" />
                  ) : subject.status === 'Ngừng quản lý' ? (
                    <XCircle className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>{subject.status}</span>
                </span>
              </div>
              <p className="font-body text-[13px] sm:text-[14px] text-on-surface-variant mt-0.5">
                {(subject.militaryCode !== undefined ? subject.militaryCode : subject.id)
                  ? `Mã: ${subject.militaryCode !== undefined ? subject.militaryCode : subject.id} · `
                  : ''}
                {subject.type === 'Tập thể' ? 'Tập thể' : subject.rank} · Phụ trách:{' '}
                {subject.collectiveLead || 'Ban chỉ huy đơn vị'}
              </p>
            </div>
          </div>

          {isScoreable && (
            <button
              type="button"
              onClick={() => navigate('scoring', { subjectId: subject.id })}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-[13px] font-medium hover:opacity-95 shadow-xs transition-all whitespace-nowrap shrink-0"
            >
              <FileEdit className="w-4 h-4 shrink-0" />
              <span>Chấm điểm tháng này</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6 pt-4 border-t border-outline-variant/60">
          <div>
            <p className="font-label text-[12px] text-on-surface-variant">Đơn vị quản lý</p>
            <p className="font-title text-[14px] font-semibold text-on-surface mt-0.5">
              {subject.group}
            </p>
          </div>
          <div>
            <p className="font-label text-[12px] text-on-surface-variant">Ngày tiếp nhận</p>
            <p className="font-mono text-[14px] text-on-surface tabular-nums mt-0.5">
              {subject.joined}
            </p>
          </div>
          <div>
            <p className="font-label text-[12px] text-on-surface-variant">Điểm tháng {AVAILABLE_MONTHS[0].short.split("/")[0]}</p>
            <p className="font-mono text-[20px] font-semibold text-primary tabular-nums mt-0.5">
              {currentMonthScore !== null ? currentMonthScore.toFixed(1) : '—'}
            </p>
          </div>
        </div>
      </section>

      {/* Scores & Members */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <article className="lg:col-span-7 bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden flex flex-col shadow-xs">
          <div className="px-5 py-4 border-b border-outline-variant flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-title text-[15px] font-semibold text-on-surface">
              Kết quả thi đua các kỳ gần đây
            </h3>
            {currentClassification && (
              <span
                className={`inline-flex items-center gap-1.5 font-label text-[12px] font-semibold whitespace-nowrap ${getToneTextClasses(currentClassification.tone)}`}
              >
                {renderToneIcon(currentClassification.tone)}
                <span>{currentClassification.label}</span>
              </span>
            )}
          </div>

          <div className="overflow-x-auto flex-1">
            <table className="w-full min-w-[380px] text-left border-collapse">
              <thead className="bg-surface-container-low/70 border-b border-outline-variant">
                <tr>
                  <th className="px-5 py-2.5 font-label text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider">
                    Kỳ thi đua
                  </th>
                  <th className="px-5 py-2.5 font-label text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider text-right">
                    Điểm tổng kết
                  </th>
                  <th className="px-5 py-2.5 font-label text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider">
                    Trạng thái
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/70">
                {periodHistory.map((row) => (
                  <tr key={row.period} className="hover:bg-surface-container-low/60 transition-colors">
                    <td className="px-5 py-3 font-body text-[14px] text-on-surface">
                      Tháng {row.period}
                    </td>
                    <td className="px-5 py-3 font-mono text-[14px] font-semibold text-right tabular-nums text-on-surface">
                      {row.score !== null ? row.score.toFixed(1) : '—'}
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`inline-flex items-center gap-1.5 font-label text-[12px] font-medium ${
                          row.status === 'Đã lưu' ? 'text-success' : 'text-on-surface-variant'
                        }`}
                      >
                        {row.status === 'Đã lưu' ? (
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <Clock className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span>{row.status}</span>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>

        <article className="lg:col-span-5 bg-surface-container-lowest border border-outline-variant rounded-xl p-5 flex flex-col gap-4 shadow-xs">
          <h3 className="font-title text-[15px] font-semibold text-on-surface">
            Thành viên thuộc đơn vị ({members.length})
          </h3>
          {members.length === 0 ? (
            <p className="font-body text-[13px] text-on-surface-variant">
              Chưa có danh sách thành viên trực thuộc được gán cho đơn vị này.
            </p>
          ) : (
            <ul className="divide-y divide-outline-variant/70">
              {members.map((m) => (
                <li key={m.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-body text-[14px] font-medium text-on-surface">{m.name}</p>
                    <p className="font-body text-[12px] text-on-surface-variant">
                      {m.id} · {m.position}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('personnel-detail', { subjectId: m.id })}
                    className="font-label text-[12px] font-medium text-primary hover:underline"
                  >
                    Xem hồ sơ
                  </button>
                </li>
              ))}
            </ul>
          )}
        </article>
      </section>
    </Layout>
  );
}
