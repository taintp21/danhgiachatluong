import { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { Modal } from '../Modal';
import { ScoringPresetCategoryPanel } from './ScoringPresetCategoryPanel';
import { useAppData } from '../../context/AppDataContext';
import { useScoringEventPresets } from '../../hooks/useScoringEventPresets';
import { useScoringPresetManagement } from '../../hooks/useScoringPresetManagement';
import type { CriterionItem, ScoreEvent } from '../../types/emulation';
import type { Dispatch, SetStateAction } from 'react';

interface BonusPenaltyScoringSectionProps {
  criteria: CriterionItem[];
  events: ScoreEvent[];
  setEvents: Dispatch<SetStateAction<ScoreEvent[]>>;
  selectedMonthShort: string;
  canManageCriteria: boolean;
  appliedBonus: number;
  penaltyTotal: number;
  rawBonusTotal: number;
}

export function BonusPenaltyScoringSection({
  criteria,
  events,
  setEvents,
  selectedMonthShort,
  canManageCriteria,
  appliedBonus,
  penaltyTotal,
  rawBonusTotal,
}: BonusPenaltyScoringSectionProps) {
  const { addCriterion, updateCriterion, deleteCriterion, showToast } = useAppData();
  const [bonusPenaltyExpanded, setBonusPenaltyExpanded] = useState(false);
  const { bonusPresets, penaltyPresets, findEventForPreset, legacyEvents } = useScoringEventPresets(
    criteria,
    events
  );

  const {
    addingCategory,
    setAddingCategory,
    newCritCode,
    setNewCritCode,
    newCritName,
    setNewCritName,
    newCritMax,
    setNewCritMax,
    editingPreset,
    setEditingPreset,
    editCritCode,
    setEditCritCode,
    editCritName,
    setEditCritName,
    editCritMax,
    setEditCritMax,
    deletingPreset,
    setDeletingPreset,
    togglePresetEvent,
    updatePresetEventPoints,
    updatePresetEventCount,
    openInlineAdd,
    handleSaveNewEventCriterion,
    openInlineEdit,
    handleSaveEditEventCriterion,
    handleConfirmDeletePreset,
  } = useScoringPresetManagement({
    setEvents,
    selectedMonthShort,
    canManageCriteria,
    bonusPresets,
    penaltyPresets,
    addCriterion,
    updateCriterion,
    deleteCriterion,
    showToast,
  });

  return (
    <>
      <section className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden shadow-xs">
        <header
          className={`px-4 sm:px-5 py-3 bg-surface-container-low/60 flex items-center justify-between gap-3 ${
            bonusPenaltyExpanded ? 'border-b border-outline-variant' : ''
          }`}
        >
          <button
            type="button"
            onClick={() => setBonusPenaltyExpanded((prev) => !prev)}
            aria-expanded={bonusPenaltyExpanded}
            className="flex items-center gap-3 text-left min-w-0 flex-1"
          >
            {bonusPenaltyExpanded ? (
              <ChevronDown className="w-5 h-5 text-on-surface-variant shrink-0" />
            ) : (
              <ChevronRight className="w-5 h-5 text-on-surface-variant shrink-0" />
            )}
            <span className="w-7 h-7 rounded-lg bg-warning text-on-warning font-mono text-[14px] font-bold inline-flex items-center justify-center shrink-0 shadow-xs">
              2
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="font-title text-[15px] sm:text-[16px] leading-6 font-semibold text-on-surface">
                Điểm cộng (tối đa 05 điểm) &amp; Điểm trừ vi phạm
              </h2>
              <p className="font-body text-[12px] sm:text-[13px] leading-[18px] text-on-surface-variant truncate">
                Tích chọn trực tiếp các nội dung điểm cộng và điểm trừ tương ứng
              </p>
            </div>
          </button>
          <div className="shrink-0 flex items-center gap-2.5">
            <span className="font-mono text-[13px] font-semibold text-success tabular-nums">
              +{appliedBonus.toFixed(1)}
            </span>
            <span className="text-outline-variant">·</span>
            <span className="font-mono text-[13px] font-semibold text-error tabular-nums">
              -{penaltyTotal.toFixed(1)}
            </span>
          </div>
        </header>

        {bonusPenaltyExpanded && (
          <div className="@container p-4 sm:p-6 flex flex-col gap-4">
            {rawBonusTotal > 5 && (
              <div className="rounded-lg bg-warning-container p-3 font-body text-[13px] text-on-warning-container">
                Tổng điểm cộng từ các mục đạt {rawBonusTotal.toFixed(1)} điểm — theo quy định mục 2,
                hệ thống tự động giới hạn mức cộng tối đa là 5.0 điểm.
              </div>
            )}

            <div className="grid grid-cols-1 @xl:grid-cols-2 gap-4">
              <ScoringPresetCategoryPanel
                mode="bonus"
                presets={bonusPresets}
                legacyEvents={legacyEvents}
                totalPoints={appliedBonus}
                canManageCriteria={canManageCriteria}
                addingCategory={addingCategory}
                editingPreset={editingPreset}
                editCriterion={{ code: editCritCode, name: editCritName, maxPoints: editCritMax }}
                newCriterion={{ code: newCritCode, name: newCritName, maxPoints: newCritMax }}
                findEventForPreset={findEventForPreset}
                onTogglePresetEvent={togglePresetEvent}
                onUpdatePresetPoints={updatePresetEventPoints}
                onUpdatePresetCount={updatePresetEventCount}
                onUpdateEventCount={(id, raw) => {
                  const count = Math.max(1, Math.min(999, Math.floor(Number(raw) || 1)));
                  setEvents((previous) =>
                    previous.map((event) => (event.id === id ? { ...event, count } : event))
                  );
                }}
                onUpdateEventPoints={(id, raw) => {
                  const points = Math.max(0, Math.min(999, Math.floor(Number(raw) || 0)));
                  setEvents((previous) =>
                    previous.map((event) =>
                      event.id === id
                        ? { ...event, points: event.type === 'penalty' ? -points : points }
                        : event
                    )
                  );
                }}
                onEditPreset={openInlineEdit}
                onEditCodeChange={setEditCritCode}
                onEditNameChange={setEditCritName}
                onEditMaxPointsChange={setEditCritMax}
                onCancelEdit={() => setEditingPreset(null)}
                onSaveEdit={handleSaveEditEventCriterion}
                onDeletePreset={(mode, preset) => setDeletingPreset({ mode, preset })}
                onOpenAdd={openInlineAdd}
                onCancelAdd={() => setAddingCategory(null)}
                onSaveNew={handleSaveNewEventCriterion}
                onNewCodeChange={setNewCritCode}
                onNewNameChange={setNewCritName}
                onNewMaxPointsChange={setNewCritMax}
                onRemoveLegacyEvent={(id) =>
                  setEvents((previous) => previous.filter((event) => event.id !== id))
                }
              />
              <ScoringPresetCategoryPanel
                mode="penalty"
                presets={penaltyPresets}
                legacyEvents={legacyEvents}
                totalPoints={penaltyTotal}
                canManageCriteria={canManageCriteria}
                addingCategory={addingCategory}
                editingPreset={editingPreset}
                editCriterion={{ code: editCritCode, name: editCritName, maxPoints: editCritMax }}
                newCriterion={{ code: newCritCode, name: newCritName, maxPoints: newCritMax }}
                findEventForPreset={findEventForPreset}
                onTogglePresetEvent={togglePresetEvent}
                onUpdatePresetPoints={updatePresetEventPoints}
                onUpdatePresetCount={updatePresetEventCount}
                onUpdateEventCount={(id, raw) => {
                  const count = Math.max(1, Math.min(999, Math.floor(Number(raw) || 1)));
                  setEvents((previous) =>
                    previous.map((event) => (event.id === id ? { ...event, count } : event))
                  );
                }}
                onUpdateEventPoints={(id, raw) => {
                  const points = Math.max(0, Math.min(999, Math.floor(Number(raw) || 0)));
                  setEvents((previous) =>
                    previous.map((event) =>
                      event.id === id
                        ? { ...event, points: event.type === 'penalty' ? -points : points }
                        : event
                    )
                  );
                }}
                onEditPreset={openInlineEdit}
                onEditCodeChange={setEditCritCode}
                onEditNameChange={setEditCritName}
                onEditMaxPointsChange={setEditCritMax}
                onCancelEdit={() => setEditingPreset(null)}
                onSaveEdit={handleSaveEditEventCriterion}
                onDeletePreset={(mode, preset) => setDeletingPreset({ mode, preset })}
                onOpenAdd={openInlineAdd}
                onCancelAdd={() => setAddingCategory(null)}
                onSaveNew={handleSaveNewEventCriterion}
                onNewCodeChange={setNewCritCode}
                onNewNameChange={setNewCritName}
                onNewMaxPointsChange={setNewCritMax}
                onRemoveLegacyEvent={(id) =>
                  setEvents((previous) => previous.filter((event) => event.id !== id))
                }
              />
            </div>
          </div>
        )}
      </section>

      <Modal
        open={Boolean(deletingPreset)}
        onClose={() => setDeletingPreset(null)}
        title={
          deletingPreset?.mode === 'bonus'
            ? 'Xác nhận xóa mục điểm cộng'
            : 'Xác nhận xóa mục điểm trừ'
        }
        subtitle="Thao tác này sẽ xóa tiêu chí khỏi danh sách chấm điểm và Quản lý tiêu chí."
        footer={
          <>
            <button
              type="button"
              onClick={() => setDeletingPreset(null)}
              className="px-4 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface font-label text-[13px] font-medium hover:bg-surface-container-low transition-colors"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={handleConfirmDeletePreset}
              className="px-4 py-2 rounded-lg bg-error text-on-error font-label text-[13px] font-medium hover:opacity-95 shadow-xs transition-all"
            >
              Xóa mục
            </button>
          </>
        }
      >
        <p className="font-body text-[14px] text-on-surface leading-relaxed">
          Bạn có chắc chắn muốn xóa mục{' '}
          <span className="font-semibold">
            {deletingPreset?.preset.code}. {deletingPreset?.preset.title}
          </span>{' '}
          không?
        </p>
      </Modal>
    </>
  );
}
