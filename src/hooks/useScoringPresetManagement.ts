import { useCallback, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import type { CriterionItem, ScoreEvent } from '../types/emulation';
import { capitalizeSentence } from '../utils/textFormat';
import { normalizeText } from '../utils/searchText';
import { parseMinFromRangeLabel, type EventPresetOption } from './useScoringEventPresets';

type EventMode = 'bonus' | 'penalty';

interface UseScoringPresetManagementArgs {
  setEvents: Dispatch<SetStateAction<ScoreEvent[]>>;
  selectedMonthShort: string;
  canManageCriteria: boolean;
  bonusPresets: EventPresetOption[];
  penaltyPresets: EventPresetOption[];
  addCriterion: (item: Omit<CriterionItem, 'id'>) => void;
  updateCriterion: (id: string, updates: Partial<Omit<CriterionItem, 'id'>>) => void;
  deleteCriterion: (id: string) => void;
  showToast: (message: string, tone?: 'info' | 'success' | 'error') => void;
}

/** Owns editing and selection state for configurable bonus/penalty presets. */
export function useScoringPresetManagement({
  setEvents,
  selectedMonthShort,
  canManageCriteria,
  bonusPresets,
  penaltyPresets,
  addCriterion,
  updateCriterion,
  deleteCriterion,
  showToast,
}: UseScoringPresetManagementArgs) {
  const [addingCategory, setAddingCategory] = useState<EventMode | null>(null);
  const [newCritCode, setNewCritCode] = useState('');
  const [newCritName, setNewCritName] = useState('');
  const [newCritMax, setNewCritMax] = useState('2');
  const [editingPreset, setEditingPreset] = useState<{
    mode: EventMode;
    preset: EventPresetOption;
  } | null>(null);
  const [editCritCode, setEditCritCode] = useState('');
  const [editCritName, setEditCritName] = useState('');
  const [editCritMax, setEditCritMax] = useState('2');
  const [deletingPreset, setDeletingPreset] = useState<{
    mode: EventMode;
    preset: EventPresetOption;
  } | null>(null);

  const togglePresetEvent = useCallback(
    (mode: EventMode, preset: EventPresetOption) => {
      setEvents((prev) => {
        const exists = prev.some(
          (ev) => ev.type === mode && normalizeText(ev.title) === normalizeText(preset.title)
        );
        if (exists) {
          return prev.filter(
            (ev) => !(ev.type === mode && normalizeText(ev.title) === normalizeText(preset.title))
          );
        }
        const signedPoints = mode === 'bonus' ? preset.points : -preset.points;
        return [
          ...prev,
          {
            id: `ev-${preset.id}-${Date.now()}`,
            title: preset.title,
            points: signedPoints,
            count: 1,
            type: mode,
            date: `30/${selectedMonthShort}`,
          },
        ];
      });
    },
    [selectedMonthShort, setEvents]
  );

  const updatePresetEventPoints = useCallback(
    (mode: EventMode, preset: EventPresetOption, raw: string) => {
      const cleaned = raw.replace(/[^0-9]/g, '');
      const parsed = parseInt(cleaned, 10);
      const clamped = Number.isNaN(parsed)
        ? preset.min
        : Math.max(preset.min, Math.min(preset.max, parsed));
      const signedPoints = mode === 'bonus' ? clamped : -clamped;
      setEvents((prev) =>
        prev.map((ev) =>
          ev.type === mode && normalizeText(ev.title) === normalizeText(preset.title)
            ? { ...ev, points: signedPoints }
            : ev
        )
      );
    },
    [setEvents]
  );

  const updatePresetEventCount = useCallback(
    (mode: EventMode, preset: EventPresetOption, raw: string) => {
      const count = Math.max(1, Math.min(999, Math.floor(Number(raw) || 1)));
      setEvents((prev) =>
        prev.map((event) =>
          event.type === mode && normalizeText(event.title) === normalizeText(preset.title)
            ? { ...event, count }
            : event
        )
      );
    },
    [setEvents]
  );

  const openInlineAdd = useCallback(
    (mode: EventMode) => {
      if (!canManageCriteria) return;
      setEditingPreset(null);
      if (addingCategory === mode) {
        setAddingCategory(null);
        return;
      }
      setAddingCategory(mode);
      setNewCritCode(
        mode === 'bonus' ? `C${bonusPresets.length + 1}` : `T${penaltyPresets.length + 1}`
      );
      setNewCritName('');
      setNewCritMax('2');
    },
    [addingCategory, bonusPresets.length, canManageCriteria, penaltyPresets.length]
  );

  const handleSaveNewEventCriterion = useCallback(
    (mode: EventMode) => {
      if (!canManageCriteria) {
        showToast(
          'Chỉ tài khoản có phạm vi Toàn hệ thống hoặc Chỉ huy Trung đoàn mới có quyền thêm mục mới.',
          'error'
        );
        return;
      }
      const cleanName = newCritName.trim();
      if (!cleanName) {
        showToast('Vui lòng nhập tên nội dung.', 'error');
        return;
      }
      const parsedMax = parseInt(newCritMax, 10);
      const maxVal = Number.isFinite(parsedMax) && parsedMax >= 1 ? parsedMax : 2;
      const cleanCode =
        newCritCode.trim() ||
        (mode === 'bonus' ? `C${bonusPresets.length + 1}` : `T${penaltyPresets.length + 1}`);

      addCriterion({
        code: cleanCode,
        name: cleanName,
        desc: cleanName,
        cat: mode === 'bonus' ? 'Điểm cộng' : 'Điểm trừ',
        max: maxVal,
        def: maxVal,
        rangeLabel: mode === 'penalty' ? `Từ 1 - ${maxVal} điểm/lần` : undefined,
        levels: 'Tất cả cấp',
        active: true,
      });

      setAddingCategory(null);
      setNewCritCode('');
      setNewCritName('');
      setNewCritMax('2');
      showToast(
        mode === 'bonus'
          ? 'Đã thêm mục điểm cộng mới và đồng bộ sang Quản lý tiêu chí.'
          : 'Đã thêm mục điểm trừ mới và đồng bộ sang Quản lý tiêu chí.'
      );
    },
    [
      addCriterion,
      bonusPresets.length,
      canManageCriteria,
      newCritCode,
      newCritMax,
      newCritName,
      penaltyPresets.length,
      showToast,
    ]
  );

  const openInlineEdit = useCallback(
    (mode: EventMode, preset: EventPresetOption) => {
      if (!canManageCriteria) return;
      setAddingCategory(null);
      setEditingPreset({ mode, preset });
      setEditCritCode(preset.code);
      setEditCritName(preset.title);
      setEditCritMax(String(Math.max(1, preset.max)));
    },
    [canManageCriteria]
  );

  const handleSaveEditEventCriterion = useCallback(() => {
    if (!canManageCriteria || !editingPreset) return;
    const { mode, preset } = editingPreset;
    const cleanName = editCritName.trim();
    if (!cleanName) {
      showToast('Vui lòng nhập tên nội dung.', 'error');
      return;
    }
    const parsedMax = parseInt(editCritMax, 10);
    const maxVal = Number.isFinite(parsedMax) && parsedMax >= 1 ? parsedMax : 2;
    const cleanCode = editCritCode.trim() || preset.code;
    const nextRangeLabel = mode === 'penalty' ? `Từ 1 - ${maxVal} điểm/lần` : undefined;
    const formattedName = capitalizeSentence(cleanName);

    updateCriterion(preset.id, {
      code: cleanCode,
      name: cleanName,
      desc: cleanName,
      max: maxVal,
      def: Math.min(maxVal, Math.max(1, preset.points)),
      rangeLabel: nextRangeLabel,
    });

    setEvents((prev) =>
      prev.map((ev) => {
        if (ev.type === mode && normalizeText(ev.title) === normalizeText(preset.title)) {
          const absPts = Math.abs(ev.points);
          const nextMin = mode === 'penalty' ? parseMinFromRangeLabel(nextRangeLabel, maxVal) : 1;
          const clampedPts = Math.max(nextMin, Math.min(maxVal, absPts));
          return {
            ...ev,
            title: formattedName,
            points: mode === 'bonus' ? clampedPts : -clampedPts,
          };
        }
        return ev;
      })
    );

    setEditingPreset(null);
    showToast(
      mode === 'bonus'
        ? 'Đã cập nhật mục điểm cộng và đồng bộ sang Quản lý tiêu chí.'
        : 'Đã cập nhật mục điểm trừ và đồng bộ sang Quản lý tiêu chí.'
    );
  }, [
    canManageCriteria,
    editCritCode,
    editCritMax,
    editCritName,
    editingPreset,
    setEvents,
    showToast,
    updateCriterion,
  ]);

  const handleConfirmDeletePreset = useCallback(() => {
    if (!canManageCriteria || !deletingPreset) return;
    const { mode, preset } = deletingPreset;
    deleteCriterion(preset.id);
    setEvents((prev) =>
      prev.filter(
        (ev) => !(ev.type === mode && normalizeText(ev.title) === normalizeText(preset.title))
      )
    );
    if (editingPreset?.preset.id === preset.id) setEditingPreset(null);
    setDeletingPreset(null);
    showToast(
      mode === 'bonus'
        ? `Đã xóa mục điểm cộng "${preset.title}".`
        : `Đã xóa mục điểm trừ "${preset.title}".`
    );
  }, [canManageCriteria, deleteCriterion, deletingPreset, editingPreset, setEvents, showToast]);

  return {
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
  };
}
