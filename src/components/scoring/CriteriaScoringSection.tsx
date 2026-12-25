import { ChevronDown, ChevronRight } from 'lucide-react';
import type { CriteriaScoreBreakdown } from '../../types/emulation';
import type { CriteriaSection } from '../../hooks/useScoringCriteria';

interface CriteriaScoringSectionProps {
  expanded: boolean;
  onExpandedChange: (value: boolean | ((previous: boolean) => boolean)) => void;
  globalSearch: string;
  sections: CriteriaSection[];
  visibleSections: CriteriaSection[];
  expandedSections: Record<string, boolean>;
  criteriaValues: CriteriaScoreBreakdown;
  selfCriteriaValues: CriteriaScoreBreakdown;
  criterionNotes: Record<string, string>;
  allChecked: boolean;
  onFillAllMax: () => void;
  onToggleSection: (code: string) => void;
  onFillMaxSection: (section: CriteriaSection) => void;
  onUpdateCriterionValue: (code: string, raw: string, max: number) => void;
  onUpdateSelfCriterionValue: (code: string, raw: string, max: number) => void;
  onUpdateCriterionNote: (code: string, note: string) => void;
}

export function CriteriaScoringSection({
  expanded,
  onExpandedChange,
  globalSearch,
  sections,
  visibleSections,
  expandedSections,
  criteriaValues,
  selfCriteriaValues,
  criterionNotes,
  allChecked,
  onFillAllMax,
  onToggleSection,
  onFillMaxSection,
  onUpdateCriterionValue,
  onUpdateSelfCriterionValue,
  onUpdateCriterionNote,
}: CriteriaScoringSectionProps) {
  const isCriteriaExpanded = expanded || Boolean(globalSearch.trim());

  return (
          <section className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden shadow-xs">
            <header
              className={`px-4 sm:px-5 py-3 bg-surface-container-low/60 flex items-center justify-between gap-3 ${
                isCriteriaExpanded ? 'border-b border-outline-variant' : ''
              }`}
            >
              <button
                type="button"
                onClick={() => onExpandedChange((prev) => !prev)}
                aria-expanded={isCriteriaExpanded}
                className="flex items-center gap-3 text-left min-w-0 flex-1"
              >
                {isCriteriaExpanded ? (
                  <ChevronDown className="w-5 h-5 text-on-surface-variant shrink-0" />
                ) : (
                  <ChevronRight className="w-5 h-5 text-on-surface-variant shrink-0" />
                )}
                <span className="w-7 h-7 rounded-lg bg-primary text-on-primary font-mono text-[14px] font-bold inline-flex items-center justify-center shrink-0 shadow-xs">
                  1
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="font-title text-[15px] sm:text-[16px] leading-6 font-semibold text-on-surface">
                    Thang điểm chung
                  </h2>
                  <p className="font-body text-[12px] sm:text-[13px] leading-[18px] text-on-surface-variant truncate">
                    Đánh giá theo {sections.length} nhóm nội dung
                  </p>
                </div>
              </button>
              <div className="shrink-0 flex items-center gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={onFillAllMax}
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-primary/10 text-primary font-label text-[12px] font-medium hover:bg-primary/15 transition-colors whitespace-nowrap"
                  >
                    <input
                      type="checkbox"
                      readOnly
                      checked={allChecked}
                      tabIndex={-1}
                      aria-hidden="true"
                      className="w-3.5 h-3.5 rounded border-outline-variant text-primary pointer-events-none accent-primary"
                    />
                    <span>{allChecked ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}</span>
                  </button>
                </div>
              </div>
            </header>

            {isCriteriaExpanded && (
            <div className="divide-y divide-outline-variant">
              {visibleSections.length === 0 ? (
                <div className="p-8 text-center font-body text-[14px] text-on-surface-variant">
                  Không tìm thấy tiêu chí nào khớp với từ khóa &quot;{globalSearch}&quot;.
                </div>
              ) : (
                visibleSections.map((sec) => {
                  const secCode = sec.section.code;
                  const isCollapsed = !globalSearch.trim() && !expandedSections[secCode];
                  const secScore =
                    Math.round(
                      sec.items.reduce(
                        (acc, it) => acc + (criteriaValues[it.code] ?? 0),
                        0,
                      ) * 10,
                    ) / 10;
                  return (
                    <div key={sec.section.id} className="bg-surface-container-lowest">
                      <div className="px-4 sm:px-6 py-3.5 bg-surface-container-low/70 flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
                        <button
                          type="button"
                          onClick={() => onToggleSection(secCode)}
                          aria-expanded={!isCollapsed}
                          className="flex items-start gap-2 text-left flex-1 min-w-[min(100%,240px)]"
                        >
                          {isCollapsed ? (
                            <ChevronRight className="w-4 h-4 text-on-surface-variant shrink-0 mt-0.5" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-on-surface-variant shrink-0 mt-0.5" />
                          )}
                          <span className="font-mono text-[13px] font-semibold text-primary shrink-0">
                            {secCode}.
                          </span>
                          <span className="font-title text-[14px] leading-snug font-semibold text-on-surface">
                            {sec.section.name}
                          </span>
                          <span className="shrink-0 font-mono text-[12px] font-semibold text-on-surface-variant tabular-nums">
                            {sec.section.max} điểm
                          </span>
                        </button>

                        <div className="flex flex-wrap items-center justify-end gap-2.5 sm:gap-3 shrink-0 ml-auto">
                          {(() => {
                            const secAllChecked =
                              sec.items.length > 0 &&
                              sec.items.every((item) => (criteriaValues[item.code] ?? 0) > 0);
                            return (
                              <button
                                type="button"
                                onClick={() => onFillMaxSection(sec)}
                                className="inline-flex items-center gap-1.5 font-label text-[12px] font-medium text-primary hover:underline whitespace-nowrap"
                              >
                                <input
                                  type="checkbox"
                                  readOnly
                                  checked={secAllChecked}
                                  tabIndex={-1}
                                  aria-hidden="true"
                                  className="w-3.5 h-3.5 rounded border-outline-variant text-primary pointer-events-none accent-primary"
                                />
                                <span>{secAllChecked ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}</span>
                              </button>
                            );
                          })()}
                        </div>
                      </div>

                      {!isCollapsed && (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left border-collapse min-w-[980px]">
                            <thead className="bg-surface-container-low/50">
                              <tr className="border-b border-outline-variant text-[11px] font-semibold text-on-surface-variant">
                                <th className="px-4 py-2.5 w-16" rowSpan={2}>TT</th>
                                <th className="px-4 py-2.5" rowSpan={2}>Nội dung đánh giá</th>
                                <th className="px-3 py-2.5 text-center" colSpan={3}>Điểm</th>
                                <th className="px-4 py-2.5 w-[240px]" rowSpan={2}>Ghi chú</th>
                              </tr>
                              <tr className="border-b border-outline-variant text-[11px] font-semibold text-on-surface-variant">
                                <th className="px-3 py-2.5 text-center w-24">Tối đa</th>
                                <th className="px-3 py-2.5 text-center w-28">Tự chấm</th>
                                <th className="px-3 py-2.5 text-center w-36">Tập thể chỉ huy đơn vị chấm</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-outline-variant/60">
                              {sec.items.map((item) => {
                                const val = criteriaValues[item.code] ?? 0;
                                const selfVal = selfCriteriaValues[item.code] ?? 0;
                                return (
                                  <tr key={item.id} className="hover:bg-surface-container-low/40 align-top">
                                    <td className="px-4 py-3 font-mono text-[13px] font-medium text-on-surface-variant tabular-nums">
                                      {item.code}
                                    </td>
                                    <td className="px-4 py-3">
                                      <p className="font-body text-[13px] text-on-surface leading-relaxed">
                                        {item.desc || item.name}
                                      </p>
                                    </td>
                                    <td className="px-3 py-3 text-center">
                                      <span className="font-mono text-[13px] text-on-surface-variant tabular-nums">{item.max}</span>
                                    </td>
                                    <td className="px-3 py-3">
                                      <input
                                        type="number"
                                        min="0"
                                        max={item.max}
                                        step="0.1"
                                        aria-label={`Tự chấm mục ${item.code}, tối đa ${item.max}`}
                                        value={selfVal}
                                        onChange={(event) => onUpdateSelfCriterionValue(item.code, event.target.value, item.max)}
                                        className="w-24 rounded-md border border-outline-variant bg-surface-container-lowest px-2 py-1.5 text-center font-mono text-[13px] tabular-nums text-on-surface focus:border-primary focus:outline-none"
                                      />
                                    </td>
                                    <td className="px-3 py-3">
                                      <input
                                        type="number"
                                        min="0"
                                        max={item.max}
                                        step="0.1"
                                        aria-label={`Tập thể chỉ huy đơn vị chấm mục ${item.code}, tối đa ${item.max}`}
                                        value={val}
                                        onChange={(event) => onUpdateCriterionValue(item.code, event.target.value, item.max)}
                                        className="w-24 rounded-md border border-outline-variant bg-surface-container-lowest px-2 py-1.5 text-center font-mono text-[13px] tabular-nums text-on-surface focus:border-primary focus:outline-none"
                                      />
                                    </td>
                                    <td className="px-4 py-3">
                                      <textarea
                                        rows={2}
                                        aria-label={`Ghi chú mục ${item.code}`}
                                        value={criterionNotes[item.code] ?? ''}
                                        onChange={(event) => onUpdateCriterionNote(item.code, event.target.value)}
                                        placeholder="Nhập ghi chú..."
                                        className="w-full min-w-[220px] resize-y rounded-md border border-outline-variant bg-surface-container-lowest px-2.5 py-2 text-[12px] leading-5 text-on-surface focus:border-primary focus:outline-none"
                                      />
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
            )}
          </section>
  );
}
