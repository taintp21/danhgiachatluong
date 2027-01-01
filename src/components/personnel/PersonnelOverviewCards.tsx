import { BadgeCheck, Users } from 'lucide-react';
import type { PersonnelKpis } from '../../hooks/usePersonnelFilters';

interface PersonnelOverviewCardsProps {
  kpis: PersonnelKpis;
  codeFilter: string;
  setCodeFilter: (value: string | ((previous: string) => string)) => void;
}

export function PersonnelOverviewCards({
  kpis,
  codeFilter,
  setCodeFilter,
}: PersonnelOverviewCardsProps) {
  return (
    <section
      aria-label="Quân số quân nhân"
      className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-stretch"
    >
      <button
        type="button"
        onClick={() => setCodeFilter('all')}
        className={`group h-full text-left bg-surface-container-lowest border rounded-xl p-5 flex flex-col justify-between gap-3 shadow-xs transition-all duration-200 ease-out hover:-translate-y-1 hover:border-primary/70 hover:bg-surface-container-low/60 hover:shadow-lg active:translate-y-0 active:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
          codeFilter === 'all' ? 'border-primary ring-1 ring-primary/20' : 'border-outline-variant'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="font-label text-[12px] font-medium text-on-surface-variant group-hover:text-primary transition-colors">
            Tất cả
          </span>
          <div className="w-8 h-8 rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0 transition-all duration-200 group-hover:scale-110">
            <Users className="w-4 h-4" />
          </div>
        </div>
        <p className="font-display text-[32px] leading-[38px] font-bold text-on-surface tabular-nums tracking-tight">
          {kpis.totalCount}
        </p>
        <p className="font-body text-[12px] text-on-surface-variant">
          {kpis.totalActive} đang hoạt động
        </p>
      </button>

      <button
        type="button"
        onClick={() => setCodeFilter((previous) => (previous === 'SQ' ? 'all' : 'SQ'))}
        className={`group h-full text-left bg-surface-container-lowest border rounded-xl p-5 flex flex-col justify-between gap-3 shadow-xs transition-all duration-200 ease-out hover:-translate-y-1 hover:border-primary/70 hover:bg-surface-container-low/60 hover:shadow-lg active:translate-y-0 active:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
          codeFilter === 'SQ' ? 'border-primary ring-1 ring-primary/20' : 'border-outline-variant'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="font-label text-[12px] font-medium text-on-surface-variant group-hover:text-primary transition-colors">
            Sĩ quan (SQ)
          </span>
          <div className="w-8 h-8 rounded-lg bg-red-500/10 flex items-center justify-center shrink-0 transition-all duration-200 group-hover:scale-110">
            <svg
              className="w-4 h-4 text-amber-500 fill-amber-500"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
            </svg>
          </div>
        </div>
        <p className="font-display text-[32px] leading-[38px] font-bold text-on-surface tabular-nums tracking-tight">
          {kpis.sqCount}
        </p>
        <p className="font-body text-[12px] text-on-surface-variant">
          {kpis.sqActive} đang hoạt động
        </p>
      </button>

      <button
        type="button"
        onClick={() => setCodeFilter((previous) => (previous === 'QNCN' ? 'all' : 'QNCN'))}
        className={`group h-full text-left bg-surface-container-lowest border rounded-xl p-5 flex flex-col justify-between gap-3 shadow-xs transition-all duration-200 ease-out hover:-translate-y-1 hover:border-primary/70 hover:bg-surface-container-low/60 hover:shadow-lg active:translate-y-0 active:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
          codeFilter === 'QNCN' ? 'border-primary ring-1 ring-primary/20' : 'border-outline-variant'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="font-label text-[12px] font-medium text-on-surface-variant group-hover:text-primary transition-colors">
            Quân nhân chuyên nghiệp (QNCN)
          </span>
          <div className="w-8 h-8 rounded-lg bg-sky-500/10 flex items-center justify-center shrink-0 transition-all duration-200 group-hover:scale-110">
            <BadgeCheck className="w-4 h-4 text-sky-600 dark:text-sky-400" aria-hidden="true" />
          </div>
        </div>
        <p className="font-display text-[32px] leading-[38px] font-bold text-on-surface tabular-nums tracking-tight">
          {kpis.qncnCount}
        </p>
        <p className="font-body text-[12px] text-on-surface-variant">
          {kpis.qncnActive} đang hoạt động
        </p>
      </button>
    </section>
  );
}
