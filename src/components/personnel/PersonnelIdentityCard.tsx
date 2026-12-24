import { ArrowRightLeft, CheckCircle2, FileEdit, XCircle } from 'lucide-react';
import type { SubjectRecord } from '../types/emulation';

interface MonthlyRecordSummary {
  rank: number | null;
  score: number | null;
}

interface PersonnelIdentityCardProps {
  person: SubjectRecord;
  initials: string;
  statusTextClass: string;
  isScoreable: boolean;
  currentMonthRecord: MonthlyRecordSummary | undefined;
  currentMonthLabel: string;
  onScore: () => void;
}

export function PersonnelIdentityCard({
  person,
  initials,
  statusTextClass,
  isScoreable,
  currentMonthRecord,
  currentMonthLabel,
  onScore,
}: PersonnelIdentityCardProps) {
  return (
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
              <span className={`inline-flex items-center gap-1 font-label text-[12px] font-medium ${statusTextClass}`}>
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
              {person.militaryCode ? `Mã số: ${person.militaryCode} · ` : ''}
              {person.rank} · {person.position} {person.group}
            </p>
          </div>
        </div>

        {isScoreable && (
          <button
            type="button"
            onClick={onScore}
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
          <p className="font-title text-[14px] font-semibold text-on-surface mt-0.5">{person.group}</p>
        </div>
        <div>
          <p className="font-label text-[12px] text-on-surface-variant">Hạng tháng {currentMonthLabel}</p>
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
  );
}
