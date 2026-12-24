import { useState } from 'react';
import { ChevronDown, ChevronRight, MinusCircle, Plus, PlusCircle } from 'lucide-react';
import { Modal } from '../Modal';
import { ScoringPresetEditor } from './ScoringPresetEditor';
import { ScoringPresetAddForm } from './ScoringPresetAddForm';
import { ScoringPresetRow } from './ScoringPresetRow';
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
  const { bonusPresets, penaltyPresets, findEventForPreset, legacyEvents } =
    useScoringEventPresets(criteria, events);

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
                Tổng điểm cộng từ các mục đạt {rawBonusTotal.toFixed(1)} điểm — theo quy định mục 2, hệ thống tự động giới hạn mức cộng tối đa là 5.0 điểm.
              </div>
            )}

            <div className="grid grid-cols-1 @xl:grid-cols-2 gap-4">
              {/* Bonus Checkboxes */}
              <div className="rounded-xl border border-outline-variant bg-surface-container-low/30 overflow-hidden flex flex-col justify-between">
                <div>
                  <div className="px-4 py-3 bg-surface-container-low/70 border-b border-outline-variant flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <PlusCircle className="w-4 h-4 text-success shrink-0" />
                      <span className="font-title text-[13px] font-semibold text-on-surface truncate">
                        Điểm cộng (tối đa 5 điểm)
                      </span>
                    </div>
                    <span className="font-mono text-[13px] font-semibold text-success tabular-nums shrink-0">
                      +{appliedBonus.toFixed(1)}
                    </span>
                  </div>

                  <div className="p-3 flex flex-col gap-1.5">
                    {bonusPresets.length === 0 &&
                    legacyEvents.filter((ev) => ev.type === 'bonus').length === 0 ? (
                      <p className="font-body text-[12px] text-on-surface-variant py-2 px-1">
                        Chưa có tiêu chí điểm cộng đang bật.
                      </p>
                    ) : (
                      <>
                        {bonusPresets.map((preset) => {
                          const matched = findEventForPreset('bonus', preset.title);
                          return (
                            <ScoringPresetRow
                              key={preset.id}
                              mode="bonus"
                              preset={preset}
                              checked={Boolean(matched)}
                              currentPoints={matched ? Math.abs(matched.points) : preset.points}
                              canManageCriteria={canManageCriteria}
                              onToggle={() => togglePresetEvent('bonus', preset)}
                              onPointsChange={(value) =>
                                updatePresetEventPoints('bonus', preset, value)
                              }
                              onEdit={() => openInlineEdit('bonus', preset)}
                              onDelete={() => setDeletingPreset({ mode: 'bonus', preset })}
                            />
                          );
                        })}

                        {legacyEvents
                          .filter((ev) => ev.type === 'bonus')
                          .map((ev) => (
                            <div
                              key={ev.id}
                              className="flex items-start justify-between gap-2 px-2.5 py-2 rounded border border-success/35 bg-success-container/65 text-on-surface"
                            >
                              <label className="flex items-start gap-2 cursor-pointer flex-1 min-w-0">
                                <input
                                  type="checkbox"
                                  checked
                                  onChange={() =>
                                    setEvents((prev) => prev.filter((item) => item.id !== ev.id))
                                  }
                                  className="mt-0.5 w-4 h-4 accent-success rounded shrink-0"
                                />
                                <span className="font-body text-[13px] leading-[18px]">
                                  {ev.title}
                                </span>
                              </label>
                              <span className="font-mono text-[12px] font-semibold text-success shrink-0 tabular-nums pt-0.5">
                                +{Math.abs(ev.points)}
                              </span>
                            </div>
                          ))}
                      </>
                    )}

                    {canManageCriteria && addingCategory === 'bonus' && (
                      <ScoringPresetAddForm
                        mode="bonus"
                        code={newCritCode}
                        name={newCritName}
                        maxPoints={newCritMax}
                        onCodeChange={setNewCritCode}
                        onNameChange={setNewCritName}
                        onMaxPointsChange={setNewCritMax}
                        onCancel={() => setAddingCategory(null)}
                        onSave={() => handleSaveNewEventCriterion('bonus')}
                      />
                    )}
                  </div>
                </div>

                {canManageCriteria && (
                  <div className="px-3 py-2.5 border-t border-outline-variant bg-surface-container-low/50">
                    <button
                      type="button"
                      onClick={() => openInlineAdd('bonus')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-success text-on-success font-label text-[12px] font-medium hover:opacity-95 transition-opacity"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Thêm mục điểm cộng</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Penalty Checkboxes */}
              <div className="rounded-xl border border-outline-variant bg-surface-container-low/30 overflow-hidden flex flex-col justify-between">
                <div>
                  <div className="px-4 py-3 bg-surface-container-low/70 border-b border-outline-variant flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <MinusCircle className="w-4 h-4 text-error shrink-0" />
                      <span className="font-title text-[13px] font-semibold text-on-surface truncate">
                        Điểm trừ vi phạm
                      </span>
                    </div>
                    <span className="font-mono text-[13px] font-semibold text-error tabular-nums shrink-0">
                      -{penaltyTotal.toFixed(1)}
                    </span>
                  </div>

                  <div className="p-3 flex flex-col gap-1.5">
                    {penaltyPresets.length === 0 &&
                    legacyEvents.filter((ev) => ev.type === 'penalty').length === 0 ? (
                      <p className="font-body text-[12px] text-on-surface-variant py-2 px-1">
                        Chưa có tiêu chí điểm trừ đang bật.
                      </p>
                    ) : (
                      <>
                        {penaltyPresets.map((preset) => {
                          const matched = findEventForPreset('penalty', preset.title);
                          return (
                            <ScoringPresetRow
                              key={preset.id}
                              mode="penalty"
                              preset={preset}
                              checked={Boolean(matched)}
                              currentPoints={matched ? Math.abs(matched.points) : preset.points}
                              canManageCriteria={canManageCriteria}
                              onToggle={() => togglePresetEvent('penalty', preset)}
                              onPointsChange={(value) =>
                                updatePresetEventPoints('penalty', preset, value)
                              }
                              onEdit={() => openInlineEdit('penalty', preset)}
                              onDelete={() => setDeletingPreset({ mode: 'penalty', preset })}
                            />
                          );
                        })}

                        {legacyEvents
                          .filter((ev) => ev.type === 'penalty')
                          .map((ev) => (
                            <div
                              key={ev.id}
                              className="flex items-start justify-between gap-2 px-2.5 py-2 rounded border border-error/35 bg-error-container/65 text-on-surface"
                            >
                              <label className="flex items-start gap-2 cursor-pointer flex-1 min-w-0">
                                <input
                                  type="checkbox"
                                  checked
                                  onChange={() =>
                                    setEvents((prev) => prev.filter((item) => item.id !== ev.id))
                                  }
                                  className="mt-0.5 w-4 h-4 accent-error rounded shrink-0"
                                />
                                <span className="font-body text-[13px] leading-[18px]">
                                  {ev.title}
                                </span>
                              </label>
                              <span className="font-mono text-[12px] font-semibold text-error shrink-0 tabular-nums pt-0.5">
                                -{Math.abs(ev.points)}
                              </span>
                            </div>
                          ))}
                      </>
                    )}

                    {canManageCriteria && addingCategory === 'penalty' && (
                      <ScoringPresetAddForm
                        mode="penalty"
                        code={newCritCode}
                        name={newCritName}
                        maxPoints={newCritMax}
                        onCodeChange={setNewCritCode}
                        onNameChange={setNewCritName}
                        onMaxPointsChange={setNewCritMax}
                        onCancel={() => setAddingCategory(null)}
                        onSave={() => handleSaveNewEventCriterion('penalty')}
                      />
                    )}
                  </div>
                </div>

                {canManageCriteria && (
                  <div className="px-3 py-2.5 border-t border-outline-variant bg-surface-container-low/50">
                    <button
                      type="button"
                      onClick={() => openInlineAdd('penalty')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-error text-on-error font-label text-[12px] font-medium hover:opacity-95 transition-opacity"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Thêm mục điểm trừ</span>
                    </button>
                  </div>
                )}
              </div>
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
