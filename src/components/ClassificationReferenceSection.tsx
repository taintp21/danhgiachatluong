import React, { useState } from 'react';
import { Award, CheckCircle2, ChevronDown, ChevronRight, MinusCircle, SlidersHorizontal, TrendingUp, XCircle } from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import type { ThresholdTone } from '../types/emulation';
import {
  formatTierRange,
  getNormalizedTiers,
  getToneTextClasses,
} from '../utils/thresholdUtils';

interface ClassificationReferenceSectionProps {
  scope?: 'individual' | 'collective';
}

function getToneIcon(tone: ThresholdTone) {
  if (tone === 'success') return Award;
  if (tone === 'primary') return CheckCircle2;
  if (tone === 'info') return TrendingUp;
  if (tone === 'warning') return MinusCircle;
  return XCircle;
}

export function ClassificationReferenceSection({
  scope = 'individual',
}: ClassificationReferenceSectionProps) {
  const { isAdmin, thresholds, navigate } = useAppData();
  const [expanded, setExpanded] = useState(false);

  const activeRule = scope === 'collective' ? thresholds.collective : thresholds.individual;
  const tiersDesc = getNormalizedTiers(activeRule);

  return (
    <section className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden">
      <header className={`px-5 sm:px-6 py-4 bg-surface-container-low/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${expanded ? 'border-b border-outline-variant' : ''}`}>
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          className="flex items-start gap-2.5 text-left min-w-0 flex-1"
        >
          {expanded ? (
            <ChevronDown className="w-5 h-5 text-on-surface-variant shrink-0 mt-0.5" />
          ) : (
            <ChevronRight className="w-5 h-5 text-on-surface-variant shrink-0 mt-0.5" />
          )}
          <div className="min-w-0">
            <h2 className="font-title text-[15px] leading-6 font-semibold text-on-surface">
              Đánh giá, xếp loại
            </h2>
            <p className="font-body text-[13px] text-on-surface-variant mt-0.5">
              Trường hợp vi phạm nghiêm trọng một trong các nội dung thuộc Điều 14 của Bộ Quy
              tắc sẽ không đánh giá chấm điểm và xếp loại Không đạt.
            </p>
          </div>
        </button>

        {isAdmin && (
          <button
            type="button"
            onClick={() =>
              navigate('settings', {
                scrollToId: 'thiet-lap-nguong',
                navSection: 'thresholds',
              })
            }
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface font-label text-[12.5px] font-medium hover:bg-surface-container-low hover:border-primary/40 hover:text-primary transition-colors whitespace-nowrap shrink-0 self-start sm:self-center"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
            <span>Thiết lập ngưỡng</span>
          </button>
        )}
      </header>

      {expanded && (
      <div className="overflow-x-auto">
        <table className="w-full min-w-[520px] md:min-w-[640px] text-left border-collapse">
          <thead className="bg-surface-container-low/40 border-b border-outline-variant">
            <tr>
              <th className="px-5 py-3 w-14 font-label text-[11.5px] font-semibold uppercase tracking-wider text-on-surface-variant whitespace-nowrap">
                TT
              </th>
              <th className="px-4 py-3 md:min-w-[148px] md:whitespace-nowrap font-label text-[11.5px] font-semibold uppercase tracking-wider text-on-surface-variant">
                TỔNG ĐIỂM
              </th>
              <th className="px-4 py-3 md:whitespace-nowrap font-label text-[11.5px] font-semibold uppercase tracking-wider text-on-surface-variant">
                MỨC ĐÁNH GIÁ
              </th>
              <th className="px-5 py-3 font-label text-[11.5px] font-semibold uppercase tracking-wider text-on-surface-variant">
                YÊU CẦU
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant">
            {tiersDesc.map((tier, idx) => {
              const scoreRange = formatTierRange(tiersDesc, idx);
              const ToneIcon = getToneIcon(tier.tone);

              return (
                <tr key={tier.id} className="hover:bg-surface-container-low/40 transition-colors">
                  <td className="px-5 py-3.5 font-mono text-[13px] text-on-surface-variant tabular-nums">
                    {idx + 1}
                  </td>
                  <td className="px-4 py-3.5 font-mono text-[13px] font-semibold text-on-surface tabular-nums whitespace-nowrap">
                    {scoreRange}
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1.5 font-label text-[13px] font-semibold ${getToneTextClasses(tier.tone)}`} style={{ color: tier.colorHex }}
                    >
                      <ToneIcon className="w-3.5 h-3.5 shrink-0" />
                      <span>{tier.label}</span>
                    </span>
                  </td>
                  <td className="px-5 py-3.5 font-body text-[13px] text-on-surface-variant">
                    {tier.requirement}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      )}
    </section>
  );
}
