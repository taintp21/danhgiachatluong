import { AlertTriangle, Save } from 'lucide-react';

interface ScoringSummaryPanelProps {
  selectedMonthShort: string;
  isArticle14Violated: boolean;
  criteriaSum: number;
  maxCriteriaTotal: number;
  appliedBonus: number;
  penaltyTotal: number;
  article14Penalty: number;
  finalScore: number;
  requiresAdjustmentReason: boolean;
  reason: string;
  onReasonChange: (reason: string) => void;
  hasChanges: boolean;
  onCancelChanges: () => void;
  onSave: () => void;
}

export function ScoringSummaryPanel({
  selectedMonthShort,
  isArticle14Violated,
  criteriaSum,
  maxCriteriaTotal,
  appliedBonus,
  penaltyTotal,
  article14Penalty,
  finalScore,
  requiresAdjustmentReason,
  reason,
  onReasonChange,
  hasChanges,
  onCancelChanges,
  onSave,
}: ScoringSummaryPanelProps) {
  return (
    <div className="mt-6">
      <aside>
        <article className="@container bg-surface-container-lowest border border-outline-variant rounded-xl p-5 xl:p-6 shadow-xs flex flex-col gap-5">
          <header className="border-b border-outline-variant pb-3.5 flex items-center justify-between gap-2">
            <h2 className="font-title text-[16px] leading-6 font-semibold text-on-surface">
              Chi tiết điểm tháng {selectedMonthShort.split('/')[0]}
            </h2>
            {isArticle14Violated && (
              <span
                className="inline-flex items-center text-error shrink-0"
                title="Vi phạm Điều 14 Bộ Quy tắc"
              >
                <AlertTriangle className="w-4 h-4 shrink-0" />
              </span>
            )}
          </header>

          <dl className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <dt className="font-body text-[13px] text-on-surface-variant">Thang điểm chung</dt>
              <dd className="font-mono text-[14px] text-on-surface font-medium tabular-nums">
                {criteriaSum.toFixed(1)} / {maxCriteriaTotal}
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="font-body text-[13px] text-on-surface-variant">
                Điểm cộng (tối đa 5.0)
              </dt>
              <dd className="font-mono text-[14px] text-success font-medium tabular-nums">
                +{appliedBonus.toFixed(1)}
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="font-body text-[13px] text-on-surface-variant">
                Điểm trừ vi phạm (mục 2)
              </dt>
              <dd className="font-mono text-[14px] text-error font-medium tabular-nums">
                -{penaltyTotal.toFixed(1)}
              </dd>
            </div>
            {article14Penalty > 0 && (
              <div className="flex items-center justify-between">
                <dt className="font-body text-[13px] text-on-surface-variant">
                  Vi phạm Điều 14 (mức trừ cố định)
                </dt>
                <dd className="font-mono text-[14px] text-error font-medium tabular-nums">
                  -{article14Penalty.toFixed(1)}
                </dd>
              </div>
            )}
            <div className="flex items-center justify-between border-t border-outline-variant pt-3 mt-1">
              <dt className="font-label text-[13px] font-semibold text-on-surface">Tổng điểm</dt>
              <dd className="font-mono text-[16px] font-bold text-primary tabular-nums">
                {finalScore.toFixed(1)}
              </dd>
            </div>
          </dl>

          {requiresAdjustmentReason && (
            <div className="w-full">
              <label
                htmlFor="adjust-reason"
                className="mb-1.5 block font-label text-[13px] font-semibold text-on-surface"
              >
                Lý do chỉnh sửa <span className="text-error">*</span>
              </label>
              <textarea
                id="adjust-reason"
                value={reason}
                onChange={(event) => onReasonChange(event.target.value)}
                required
                rows={3}
                maxLength={500}
                placeholder="Nêu rõ lý do cần điều chỉnh kết quả đã lưu..."
                className="w-full resize-y rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2.5 font-body text-[13px] text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
              <p className="mt-1 text-[11px] text-on-surface-variant">
                Bắt buộc nhập lý do mỗi lần điều chỉnh kết quả đã lưu.
              </p>
            </div>
          )}
          <footer className="flex flex-wrap items-center justify-end gap-2.5 pt-3.5 border-t border-outline-variant">
            <button
              type="button"
              disabled={!hasChanges}
              onClick={onCancelChanges}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface font-label text-[13px] font-medium hover:bg-surface-container-low transition-colors whitespace-nowrap disabled:opacity-50 disabled:pointer-events-none"
            >
              <span>Hủy</span>
            </button>
            <button
              type="button"
              disabled={!hasChanges}
              onClick={onSave}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-[13px] font-medium hover:opacity-95 shadow-xs transition-all whitespace-nowrap disabled:opacity-50 disabled:pointer-events-none disabled:cursor-not-allowed"
            >
              <Save className="w-4 h-4 shrink-0" />
              <span>Lưu kết quả</span>
            </button>
          </footer>
        </article>
      </aside>
    </div>
  );
}
