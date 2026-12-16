import React, { useMemo } from 'react';
import { ArrowRightLeft, CheckCircle2, Clock, FileEdit, XCircle } from 'lucide-react';
import { Layout } from '../components/Layout';
import { getRouteLabel, useAppData } from '../context/AppDataContext';
import { AVAILABLE_MONTHS } from '../data/initialData';
import { getToneTextClasses } from '../utils/thresholdUtils';

export function PersonnelDetailPage() {
  const { subjects, scores, selectedSubjectId, previousRoute, navigate, goBack, classifyScore } = useAppData();

  const person = useMemo(() => {
    const found = subjects.find((s) => s.id === selectedSubjectId);
    if (found) return found;
    return subjects.find((s) => s.type === 'Cá nhân') ?? subjects[0];
  }, [subjects, selectedSubjectId]);

  const initials = useMemo(() => {
    const parts = person.name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return person.name.slice(0, 2).toUpperCase();
  }, [person.name]);

  const monthlyRecords = useMemo(() => {
    return AVAILABLE_MONTHS.map((m) => {
      const monthScores = scores
        .filter((s) => s.period === m.value && s.status === 'Đã lưu')
        .sort((a, b) => b.finalScore - a.finalScore);
      const entry = scores.find((s) => s.subjectId === person.id && s.period === m.value);
      const rankIdx = monthScores.findIndex((s) => s.subjectId === person.id);
      return {
        period: m.short,
        score: entry ? entry.finalScore : null,
        rank: rankIdx >= 0 ? rankIdx + 1 : null,
        status: entry ? entry.status : 'Chưa chấm',
        article14Violation: entry?.article14Violation ?? false,
        events: entry ? entry.events : [],
      };
    });
  }, [scores, person.id]);

  const allEvents = useMemo(() => {
    return scores
      .filter((s) => s.subjectId === person.id)
      .flatMap((s) => s.events);
  }, [scores, person.id]);

  const currentMonthRecord = monthlyRecords[0];

  const statusTextCls =
    person.status === 'Đã chuyển công tác'
      ? 'text-warning'
      : person.status === 'Ngừng quản lý'
        ? 'text-on-surface-variant'
        : 'text-success';

  const isScoreable =
    person.status === 'Đang hoạt động' || person.status === 'Mới tiếp nhận';
  const backTarget = previousRoute ?? 'personnel';

  return (
    <Layout
      title={`Danh sách quân nhân / ${person.name}`}
      backAction={{
        label: `Quay lại ${getRouteLabel(backTarget)}`,
        onClick: () => goBack('personnel'),
      }}
    >
      {/* Profile Identity Card */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 sm:p-6 flex flex-col gap-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center font-headline text-[18px] sm:text-[20px] font-semibold shrink-0">
              {initials}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="font-headline text-[18px] sm:text-[20px] leading-7 font-semibold text-on-surface tracking-tight">
                  {person.name}
                </h2>
                <span
                  className={`inline-flex items-center gap-1 font-label text-[12px] font-medium ${statusTextCls}`}
                >
                  {person.status === 'Đã chuyển công tác' ? (
                    <ArrowRightLeft className="w-3.5 h-3.5 shrink-0" />
                  ) : person.status === 'Ngừng quản lý' ? (
                    <XCircle className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>{person.status === 'Đang hoạt động' ? 'Đang công tác' : person.status}</span>
                </span>
              </div>
              <p className="font-body text-[13px] sm:text-[14px] text-on-surface-variant mt-0.5">
                {(person.militaryCode !== undefined ? person.militaryCode : person.id)
                  ? `Mã số: ${person.militaryCode !== undefined ? person.militaryCode : person.id} · `
                  : ''}
                {person.type === 'Tập thể' ? 'Tập thể' : person.rank} · {person.position} {person.group}
              </p>
            </div>
          </div>

          {isScoreable && (
            <button
              type="button"
              onClick={() => navigate('scoring', { subjectId: person.id })}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-[13px] font-medium hover:opacity-95 shadow-xs transition-all whitespace-nowrap shrink-0"
            >
              <FileEdit className="w-4 h-4 shrink-0" />
              <span>Chấm điểm tháng này</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6 pt-4 border-t border-outline-variant/60">
          <div>
            <p className="font-label text-[12px] text-on-surface-variant">Đơn vị hiện tại</p>
            <p className="font-title text-[14px] font-semibold text-on-surface mt-0.5">
              {person.group}
            </p>
          </div>
          <div>
            <p className="font-label text-[12px] text-on-surface-variant">Ngày tiếp nhận</p>
            <p className="font-mono text-[14px] text-on-surface tabular-nums mt-0.5">
              {person.joined}
            </p>
          </div>
          <div>
            <p className="font-label text-[12px] text-on-surface-variant">Hạng tháng {AVAILABLE_MONTHS[0].short.split("/")[0]}</p>
            <p className="font-mono text-[20px] font-semibold text-primary tabular-nums mt-0.5">
              {currentMonthRecord?.rank && currentMonthRecord?.score !== null
                ? `#${currentMonthRecord.rank} (${currentMonthRecord.score.toFixed(1)})`
                : currentMonthRecord?.score !== null
                  ? currentMonthRecord.score.toFixed(1)
                  : '—'}
            </p>
          </div>
        </div>
      </section>

      {/* Monthly Scores & Ranking History + Bonus/Penalty */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <article className="lg:col-span-7 bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden flex flex-col shadow-xs">
          <div className="px-5 py-4 border-b border-outline-variant">
            <h3 className="font-title text-[15px] font-semibold text-on-surface">
              Điểm thi đua &amp; thứ hạng theo tháng
            </h3>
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
                {monthlyRecords.map((row, idx) => (
                  <tr
                    key={row.period}
                    className="hover:bg-surface-container-low/60 transition-colors"
                  >
                    <td className="px-5 py-3 font-body text-[14px] text-on-surface">
                      Tháng {row.period}
                    </td>
                    <td
                      className={`px-5 py-3 font-mono text-[14px] text-right tabular-nums ${
                        idx === 0 ? 'text-primary font-semibold' : 'text-on-surface'
                      }`}
                    >
                      {row.score !== null ? row.score.toFixed(1) : '—'}
                    </td>
                    <td className="px-5 py-3 font-mono text-[14px] text-on-surface text-right tabular-nums">
                      {row.rank ? `#${row.rank}` : '—'}
                    </td>
                    <td className="px-5 py-3">
                      {row.score !== null ? (
                        (() => {
                          const cls = classifyScore(row.score, person.type, row.article14Violation);
                          return (
                            <span
                              className={`inline-flex items-center gap-1.5 font-label text-[12.5px] font-semibold ${getToneTextClasses(cls.tone)}`}
                            >
                              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                              <span>{cls.label}</span>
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
                ))}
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
              {allEvents.map((ev) => (
                <li key={ev.id} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-body text-[14px] text-on-surface font-medium">
                      {ev.title}
                    </p>
                    <p className="font-body text-[13px] text-on-surface-variant">
                      {ev.date} · {ev.type === 'bonus' ? 'Điểm cộng' : 'Điểm trừ'}
                    </p>
                  </div>
                  <span
                    className={`font-mono text-[14px] font-semibold tabular-nums ${
                      ev.type === 'bonus' ? 'text-success' : 'text-error'
                    }`}
                  >
                    {ev.points >= 0 ? '+' : ''}
                    {ev.points.toFixed(1)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </article>
      </section>

      {/* Transfer & Information Change History */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <article className="lg:col-span-6 bg-surface-container-lowest border border-outline-variant rounded-xl p-5 flex flex-col gap-4 shadow-xs">
          <h3 className="font-title text-[15px] font-semibold text-on-surface">
            Lịch sử điều chuyển &amp; công tác
          </h3>
          <ul className="divide-y divide-outline-variant/70">
            <li className="py-3 flex items-start justify-between gap-3">
              <div>
                <p className="font-body text-[14px] text-on-surface font-medium">
                  Công tác tại {person.group}
                </p>
                <p className="font-body text-[13px] text-on-surface-variant">
                  {person.position} · {person.note || 'Thực hiện nhiệm vụ theo phân công'}
                </p>
              </div>
              <span className="font-mono text-[12px] text-on-surface-variant tabular-nums shrink-0">
                {person.joined}
              </span>
            </li>
          </ul>
        </article>

        <article className="lg:col-span-6 bg-surface-container-lowest border border-outline-variant rounded-xl p-5 flex flex-col gap-4 shadow-xs">
          <h3 className="font-title text-[15px] font-semibold text-on-surface">
            Lịch sử thay đổi thông tin cá nhân
          </h3>
          <ul className="divide-y divide-outline-variant/70">
            {person.changes.map((c, idx) => (
              <li key={idx} className="py-3 font-body text-[13px] text-on-surface">
                {c}
              </li>
            ))}
          </ul>
        </article>
      </section>
    </Layout>
  );
}

