import { MinusCircle, Plus, PlusCircle } from 'lucide-react';
import { ScoringPresetAddForm } from './ScoringPresetAddForm';
import { ScoringPresetRow } from './ScoringPresetRow';
import type { EventPresetOption } from '../../hooks/useScoringEventPresets';
import { ScoringPresetEditor } from './ScoringPresetEditor';
import type { ScoreEvent } from '../../types/emulation';

type ScoringEventMode = 'bonus' | 'penalty';

interface ScoringPresetCategoryPanelProps {
  mode: ScoringEventMode;
  presets: EventPresetOption[];
  legacyEvents: ScoreEvent[];
  totalPoints: number;
  canManageCriteria: boolean;
  addingCategory: ScoringEventMode | null;
  editingPreset: { mode: ScoringEventMode; preset: EventPresetOption } | null;
  editCriterion: { code: string; name: string; maxPoints: string };
  newCriterion: { code: string; name: string; maxPoints: string };
  findEventForPreset: (mode: ScoringEventMode, title: string) => ScoreEvent | undefined;
  onTogglePresetEvent: (mode: ScoringEventMode, preset: EventPresetOption) => void;
  onUpdatePresetPoints: (mode: ScoringEventMode, preset: EventPresetOption, value: string) => void;
  onUpdatePresetCount: (mode: ScoringEventMode, preset: EventPresetOption, value: string) => void;
  onUpdateEventCount: (eventId: string, value: string) => void;
  onUpdateEventPoints: (eventId: string, value: string) => void;
  onEditPreset: (mode: ScoringEventMode, preset: EventPresetOption) => void;
  onEditCodeChange: (value: string) => void;
  onEditNameChange: (value: string) => void;
  onEditMaxPointsChange: (value: string) => void;
  onCancelEdit: () => void;
  onSaveEdit: () => void;
  onDeletePreset: (mode: ScoringEventMode, preset: EventPresetOption) => void;
  onOpenAdd: (mode: ScoringEventMode) => void;
  onCancelAdd: () => void;
  onSaveNew: (mode: ScoringEventMode) => void;
  onNewCodeChange: (value: string) => void;
  onNewNameChange: (value: string) => void;
  onNewMaxPointsChange: (value: string) => void;
  onRemoveLegacyEvent: (id: string) => void;
}

export function ScoringPresetCategoryPanel({
  mode,
  presets,
  legacyEvents,
  totalPoints,
  canManageCriteria,
  addingCategory,
  editingPreset,
  editCriterion,
  newCriterion,
  findEventForPreset,
  onTogglePresetEvent,
  onUpdatePresetPoints,
  onUpdatePresetCount,
  onUpdateEventCount,
  onUpdateEventPoints,
  onEditPreset,
  onEditCodeChange,
  onEditNameChange,
  onEditMaxPointsChange,
  onCancelEdit,
  onSaveEdit,
  onDeletePreset,
  onOpenAdd,
  onCancelAdd,
  onSaveNew,
  onNewCodeChange,
  onNewNameChange,
  onNewMaxPointsChange,
  onRemoveLegacyEvent,
}: ScoringPresetCategoryPanelProps) {
  const isBonus = mode === 'bonus';
  const modeEvents = legacyEvents.filter((event) => event.type === mode);
  const Icon = isBonus ? PlusCircle : MinusCircle;
  const title = isBonus ? 'Điểm cộng (tối đa 5 điểm)' : 'Điểm trừ vi phạm';
  const emptyText = isBonus
    ? 'Chưa có tiêu chí điểm cộng đang bật.'
    : 'Chưa có tiêu chí điểm trừ đang bật.';
  const addText = isBonus ? 'Thêm mục điểm cộng' : 'Thêm mục điểm trừ';
  const sign = isBonus ? '+' : '-';

  const styles = isBonus
    ? {
        icon: 'text-success',
        total: 'text-success',
        checked: 'border-success/35 bg-success-container/65',
        accent: 'accent-success',
        value: 'text-success',
        button: 'bg-success text-on-success',
      }
    : {
        icon: 'text-error',
        total: 'text-error',
        checked: 'border-error/35 bg-error-container/65',
        accent: 'accent-error',
        value: 'text-error',
        button: 'bg-error text-on-error',
      };

  return (
    <div className="rounded-xl border border-outline-variant bg-surface-container-low/30 overflow-hidden flex flex-col justify-between">
      <div>
        <div className="px-4 py-3 bg-surface-container-low/70 border-b border-outline-variant flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Icon className={`w-4 h-4 ${styles.icon} shrink-0`} />
            <span className="font-title text-[13px] font-semibold text-on-surface truncate">
              {title}
            </span>
          </div>
          <span
            className={`font-mono text-[13px] font-semibold ${styles.total} tabular-nums shrink-0`}
          >
            {sign}
            {totalPoints.toFixed(1)}
          </span>
        </div>

        <div className="p-3 flex flex-col gap-1.5">
          {presets.length === 0 && modeEvents.length === 0 ? (
            <p className="font-body text-[12px] text-on-surface-variant py-2 px-1">{emptyText}</p>
          ) : (
            <>
              {presets.map((preset) => {
                const matched = findEventForPreset(mode, preset.title);
                return (
                  <ScoringPresetRow
                    key={preset.id}
                    mode={mode}
                    preset={preset}
                    checked={Boolean(matched)}
                    currentPoints={matched ? Math.abs(matched.points) : preset.points}
                    occurrenceCount={Math.max(1, Math.floor(matched?.count ?? 1))}
                    canManageCriteria={canManageCriteria}
                    onToggle={() => onTogglePresetEvent(mode, preset)}
                    onPointsChange={(value) => onUpdatePresetPoints(mode, preset, value)}
                    onCountChange={(value) => onUpdatePresetCount(mode, preset, value)}
                    onEdit={() => onEditPreset(mode, preset)}
                    onDelete={() => onDeletePreset(mode, preset)}
                  />
                );
              })}

              {modeEvents.map((event) => (
                <div
                  key={event.id}
                  className={`flex items-start justify-between gap-2 px-2.5 py-2 rounded border ${styles.checked} text-on-surface`}
                >
                  <label className="flex items-start gap-2 cursor-pointer flex-1 min-w-0">
                    <input
                      type="checkbox"
                      checked
                      onChange={() => onRemoveLegacyEvent(event.id)}
                      className={`mt-0.5 w-4 h-4 ${styles.accent} rounded shrink-0`}
                    />
                    <span className="font-body text-[13px] leading-[18px]">{event.title}</span>
                  </label>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {isBonus ? (
                      <span
                        className={`font-mono text-[12px] font-semibold ${styles.value} tabular-nums pt-0.5`}
                      >
                        +{Math.abs(event.points)}
                      </span>
                    ) : (
                      <>
                        <label className="flex items-center gap-1 text-[10px] text-on-surface-variant">
                          <span>Điểm</span>
                          <input
                            type="number"
                            min={0}
                            max={999}
                            step={1}
                            aria-label={`Điểm vi phạm ${event.title}`}
                            value={Math.abs(event.points)}
                            onChange={(inputEvent) =>
                              onUpdateEventPoints(event.id, inputEvent.target.value)
                            }
                            className="w-12 rounded border border-error/40 bg-surface-container-lowest font-mono text-[12px] text-right text-on-surface py-1 px-1.5"
                          />
                        </label>
                        <span className="text-[12px] font-semibold text-on-surface-variant">×</span>
                        <label className="flex items-center gap-1 text-[10px] text-on-surface-variant">
                          <span>Lần</span>
                          <input
                            type="number"
                            min={1}
                            max={999}
                            step={1}
                            aria-label={`Số lần vi phạm ${event.title}`}
                            value={Math.max(1, Math.floor(event.count ?? 1))}
                            onChange={(inputEvent) =>
                              onUpdateEventCount(event.id, inputEvent.target.value)
                            }
                            className="w-12 rounded border border-error/40 bg-surface-container-lowest font-mono text-[12px] text-right text-on-surface py-1 px-1.5"
                          />
                        </label>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </>
          )}

          {canManageCriteria && editingPreset?.mode === mode && (
            <ScoringPresetEditor
              mode={mode}
              code={editCriterion.code}
              name={editCriterion.name}
              maxPoints={editCriterion.maxPoints}
              onCodeChange={onEditCodeChange}
              onNameChange={onEditNameChange}
              onMaxPointsChange={onEditMaxPointsChange}
              onCancel={onCancelEdit}
              onSave={onSaveEdit}
            />
          )}

          {canManageCriteria && !isBonus && addingCategory === mode && (
            <ScoringPresetAddForm
              mode={mode}
              code={newCriterion.code}
              name={newCriterion.name}
              maxPoints={newCriterion.maxPoints}
              onCodeChange={onNewCodeChange}
              onNameChange={onNewNameChange}
              onMaxPointsChange={onNewMaxPointsChange}
              onCancel={onCancelAdd}
              onSave={() => onSaveNew(mode)}
            />
          )}
        </div>
      </div>

      {canManageCriteria && !isBonus && (
        <div className="px-3 py-2.5 border-t border-outline-variant bg-surface-container-low/50">
          <button
            type="button"
            onClick={() => onOpenAdd(mode)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg ${styles.button} font-label text-[12px] font-medium hover:opacity-95 transition-opacity`}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{addText}</span>
          </button>
        </div>
      )}
    </div>
  );
}
