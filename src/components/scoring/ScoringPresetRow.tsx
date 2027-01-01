import { Pencil, Trash2 } from 'lucide-react';
import type { EventPresetOption } from '../../hooks/useScoringEventPresets';

type ScoringEventMode = 'bonus' | 'penalty';

interface ScoringPresetRowProps {
  mode: ScoringEventMode;
  preset: EventPresetOption;
  checked: boolean;
  currentPoints: number;
  occurrenceCount: number;
  canManageCriteria: boolean;
  onToggle: () => void;
  onPointsChange: (value: string) => void;
  onCountChange: (value: string) => void;
  onEdit: () => void;
  onDelete: () => void;
}

export function ScoringPresetRow({
  mode,
  preset,
  checked,
  currentPoints,
  occurrenceCount,
  canManageCriteria,
  onToggle,
  onPointsChange,
  onCountChange,
  onEdit,
  onDelete,
}: ScoringPresetRowProps) {
  const isBonus = mode === 'bonus';
  const sign = isBonus ? '+' : '-';
  const pointLabel = isBonus ? 'Điểm cộng' : 'Điểm trừ';
  const styles = isBonus
    ? {
        checked: 'bg-success-container/65 border-success/35 text-on-surface',
        unchecked: 'border-transparent hover:bg-success-container/35 text-on-surface',
        accent: 'accent-success',
        badge: 'bg-success-container text-on-success-container',
        value: 'text-success',
        input: 'border-success/40 focus:border-success',
      }
    : {
        checked: 'bg-error-container/65 border-error/35 text-on-surface',
        unchecked: 'border-transparent hover:bg-error-container/35 text-on-surface',
        accent: 'accent-error',
        badge: 'bg-error-container text-on-error-container',
        value: 'text-error',
        input: 'border-error/40 focus:border-error',
      };

  return (
    <div
      className={`flex items-start justify-between gap-2 px-2.5 py-2 rounded border transition-colors ${checked ? styles.checked : styles.unchecked}`}
    >
      <label className="flex items-start gap-2 cursor-pointer flex-1 min-w-0">
        <input
          type="checkbox"
          checked={checked}
          onChange={onToggle}
          className={`mt-0.5 w-4 h-4 ${styles.accent} rounded shrink-0`}
        />
        <div className="min-w-0">
          <div className="flex items-start gap-1.5">
            <span
              className={`px-1.5 py-0.5 rounded font-mono text-[10px] font-semibold shrink-0 mt-0.5 ${styles.badge}`}
            >
              {preset.code}
            </span>
            <span className="font-body text-[13px] leading-[18px]">{preset.title}</span>
          </div>
          <span className="block font-label text-[11px] text-on-surface-variant mt-0.5">
            {preset.rangeLabel}
          </span>
        </div>
      </label>

      <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
        {checked && (
          <div className="flex items-center gap-1.5">
            <div className="flex items-center gap-1">
              {!isBonus && <span className="text-[10px] text-on-surface-variant">Điểm</span>}
              <span className={`font-mono text-[12px] font-semibold ${styles.value}`}>{sign}</span>
              <input
                type="number"
                inputMode="numeric"
                aria-label={`${pointLabel} cho ${preset.title}`}
                min={preset.min}
                max={preset.max}
                step={1}
                value={currentPoints}
                onChange={(event) => onPointsChange(event.target.value)}
                className={`w-14 rounded border bg-surface-container-lowest font-mono text-[13px] text-right text-on-surface py-1 px-2 focus:outline-none tabular-nums ${styles.input}`}
              />
            </div>
            {!isBonus && (
              <>
                <span className="text-[12px] font-semibold text-on-surface-variant">×</span>
                <label className="flex items-center gap-1 text-[10px] text-on-surface-variant">
                  <span>Lần</span>
                  <input
                    type="number"
                    inputMode="numeric"
                    aria-label={`Số lần vi phạm ${preset.title}`}
                    min={1}
                    max={999}
                    step={1}
                    value={occurrenceCount}
                    onChange={(event) => onCountChange(event.target.value)}
                    className={`w-12 rounded border bg-surface-container-lowest font-mono text-[12px] text-right text-on-surface py-1 px-1.5 focus:outline-none tabular-nums ${styles.input}`}
                  />
                </label>
              </>
            )}
          </div>
        )}
        {canManageCriteria && (
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={onEdit}
              title={`Sửa ${preset.title}`}
              aria-label={`Sửa ${preset.title}`}
              className="p-1 rounded text-on-surface-variant hover:text-primary hover:bg-surface-container-lowest transition-colors"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onDelete}
              title={`Xóa ${preset.title}`}
              aria-label={`Xóa ${preset.title}`}
              className="p-1 rounded text-on-surface-variant hover:text-error hover:bg-surface-container-lowest transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
