import { CheckCheck, ChevronDown, History, Search, X } from 'lucide-react';
import { AVAILABLE_MONTHS } from '../../data/initialData';
import { getDisplayMilitaryCode, getMainSubjectCode } from '../../utils/subjectUtils';
import type { SubjectRecord } from '../../types/emulation';

interface ScoringSubjectSelectorProps {
  selectedMonth: string;
  setSelectedMonth: (month: string) => void;
  orgUnits: string[];
  unitFilter: string;
  setUnitFilter: (unit: string) => void;
  subjectId: string;
  setSubjectId: (id: string) => void;
  subjectQuery: string;
  setSubjectQuery: (query: string) => void;
  subjectDropdownOpen: boolean;
  setSubjectDropdownOpen: (open: boolean | ((previous: boolean) => boolean)) => void;
  unitSubjects: SubjectRecord[];
  currentSubject?: SubjectRecord;
  scoreStatusMap: Map<string, 'Đã lưu'>;
  filteredSubjects: SubjectRecord[];
  recordStatus: string;
  statusTextCls: string;
  onOpenHistory: () => void;
}

function formatSubjectDisplay(subject: SubjectRecord): string {
  const code = getDisplayMilitaryCode(subject);
  return [subject.name, code || subject.rank, subject.group].filter(Boolean).join(' · ');
}

export function ScoringSubjectSelector({
  selectedMonth,
  setSelectedMonth,
  orgUnits,
  unitFilter,
  setUnitFilter,
  subjectId,
  setSubjectId,
  subjectQuery,
  setSubjectQuery,
  subjectDropdownOpen,
  setSubjectDropdownOpen,
  unitSubjects,
  currentSubject,
  scoreStatusMap,
  filteredSubjects,
  recordStatus,
  statusTextCls,
  onOpenHistory,
}: ScoringSubjectSelectorProps) {
  return (
      <section className="@container bg-surface-container-lowest border border-outline-variant rounded-xl p-4 sm:p-5 flex flex-col @5xl:flex-row @5xl:items-end justify-between gap-4 shadow-xs">
        <div className="flex-1 flex flex-col @xl:flex-row @xl:items-end gap-3 min-w-0">
          <div className="w-full @xl:w-44 shrink-0">
            <label
              htmlFor="score-month"
              className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
            >
              Tháng thi đua
            </label>
            <select
              id="score-month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 text-on-surface font-body text-[14px] py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
            >
              {AVAILABLE_MONTHS.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <div className="relative flex-1 min-w-0">
            <label
              htmlFor="score-subject-search"
              className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
            >
              Quân nhân được chấm
            </label>
            <div className="relative @container">
              <div className="flex flex-col @sm:flex-row items-stretch rounded-lg border border-outline-variant bg-surface-container-low/60 focus-within:bg-surface-container-lowest focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 transition-all">
                <select
                  id="score-unit-filter"
                  aria-label="Lọc theo đơn vị"
                  value={unitFilter}
                  onChange={(e) => {
                    setUnitFilter(e.target.value);
                    setSubjectQuery('');
                    setSubjectDropdownOpen(true);
                  }}
                  className="w-full @sm:w-40 @md:w-48 shrink-0 border-b @sm:border-b-0 @sm:border-r border-outline-variant bg-transparent text-on-surface font-body text-[14px] py-2 px-3 focus:outline-none"
                >
                <option value="all">Tất cả đơn vị</option>
                {orgUnits.map((unit) => (
                  <option key={unit} value={unit}>
                    {unit}
                  </option>
                ))}
              </select>

              <div className="relative flex-1 min-w-0">
                <Search className="w-4 h-4 text-outline absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  id="score-subject-search"
                  disabled={unitSubjects.length === 0}
                  value={
                    subjectDropdownOpen
                      ? subjectQuery
                      : currentSubject
                        ? formatSubjectDisplay(currentSubject)
                        : ''
                  }
                  onFocus={() => {
                    setSubjectQuery('');
                    setSubjectDropdownOpen(true);
                  }}
                  onBlur={() => {
                    window.setTimeout(() => {
                      setSubjectDropdownOpen(false);
                      setSubjectQuery('');
                    }, 140);
                  }}
                  onChange={(e) => {
                    setSubjectQuery(e.target.value);
                    setSubjectDropdownOpen(true);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      setSubjectDropdownOpen(false);
                      setSubjectQuery('');
                    } else if (e.key === 'Enter' && filteredSubjects.length > 0) {
                      e.preventDefault();
                      setSubjectId(filteredSubjects[0].id);
                      setSubjectDropdownOpen(false);
                      setSubjectQuery('');
                    }
                  }}
                  placeholder={
                    unitSubjects.length === 0
                      ? 'Không có quân nhân'
                      : currentSubject && subjectDropdownOpen
                        ? `${currentSubject.name} — gõ tên hoặc mã để tìm...`
                        : 'Tìm tên, mã số, cấp bậc...'
                  }
                  autoComplete="off"
                  className="w-full bg-transparent text-on-surface font-body text-[14px] py-2 pl-9 pr-8 focus:outline-none disabled:opacity-60"
                />
                {subjectQuery || currentSubject ? (
                  <button
                    type="button"
                    tabIndex={-1}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      if (subjectQuery) {
                        setSubjectQuery('');
                      } else {
                        setSubjectId('');
                      }
                    }}
                    aria-label={subjectQuery ? 'Xóa từ khóa tìm kiếm' : 'Bỏ chọn quân nhân'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-on-surface-variant hover:text-on-surface"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    tabIndex={-1}
                    disabled={unitSubjects.length === 0}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      setSubjectQuery('');
                      setSubjectDropdownOpen((prev) => !prev);
                    }}
                    aria-label="Mở danh sách quân nhân"
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-on-surface-variant hover:text-on-surface disabled:opacity-40"
                  >
                    <ChevronDown className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {subjectDropdownOpen && unitSubjects.length > 0 && (
              <ul className="absolute z-30 mt-1.5 max-h-64 w-full overflow-y-auto rounded-xl border border-outline-variant bg-surface-container-lowest shadow-lg py-1">
                {filteredSubjects.length === 0 ? (
                  <li className="px-3 py-2.5 font-body text-[13px] text-on-surface-variant">
                    Không tìm thấy quân nhân phù hợp.
                  </li>
                ) : (
                  filteredSubjects.map((s) => {
                    const mainCode = getMainSubjectCode(s);
                    const displayCode = getDisplayMilitaryCode(s);
                    const isSelected = s.id === subjectId;
                    const profileStatus = scoreStatusMap.get(s.id) ?? 'Chưa chấm';
                    const profileStatusCls =
                      profileStatus === 'Đã lưu' ? 'text-success' : 'text-on-surface-variant';
                    return (
                      <li key={s.id}>
                        <button
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            setSubjectId(s.id);
                            setSubjectQuery('');
                            setSubjectDropdownOpen(false);
                          }}
                          className={`w-full text-left px-3 py-2 flex flex-col gap-1 transition-colors ${
                            isSelected
                              ? 'bg-primary/10 text-primary'
                              : 'text-on-surface hover:bg-surface-container-low'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-body text-[13px] font-medium truncate">
                              {s.name}
                            </span>
                            <div className="inline-flex items-center gap-1.5 shrink-0">
                              <span className="font-mono text-[11px] font-semibold text-primary">
                                {mainCode}
                              </span>
                              {displayCode && (
                                <>
                                  <span className="text-outline-variant">·</span>
                                  <span className="font-mono text-[11px] text-on-surface-variant tabular-nums">
                                    {displayCode}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-body text-[11px] text-on-surface-variant truncate">
                              {`${s.rank} · ${s.group}`}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 font-label text-[11px] font-medium shrink-0 ${profileStatusCls}`}
                            >
                              {profileStatus === 'Đã lưu' && (
                                <CheckCheck className="w-3 h-3 shrink-0" />
                              )}
                              <span>{profileStatus}</span>
                            </span>
                          </div>
                        </button>
                      </li>
                    );
                  })
                )}
              </ul>
            )}
            </div>
          </div>
        </div>

        <div className="w-full @5xl:w-auto @5xl:shrink-0 flex flex-wrap items-center justify-between @5xl:justify-end gap-3 pt-3 border-t border-outline-variant/60 @5xl:pt-0 @5xl:border-t-0">
          <div className="flex items-center gap-2 whitespace-nowrap py-1">
            <span className="font-label text-[13px] text-on-surface-variant">
              Trạng thái hồ sơ:
            </span>
            <span
              className={`inline-flex items-center gap-1.5 font-label text-[13px] font-semibold whitespace-nowrap ${statusTextCls}`}
            >
              {recordStatus === 'Đã lưu' && (
                <CheckCheck className="w-4 h-4 shrink-0" />
              )}
              <span>{recordStatus}</span>
            </span>
          </div>

          <div className="h-5 w-px bg-outline-variant hidden @5xl:block" />

          <button
            type="button"
            onClick={onOpenHistory}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-outline-variant bg-surface-container-low/60 hover:bg-surface-container text-on-surface font-label text-[13px] font-medium transition-colors whitespace-nowrap"
          >
            <History className="w-4 h-4 text-primary" />
            <span>Lịch sử chấm điểm</span>
          </button>
        </div>
      </section>
  );
}
