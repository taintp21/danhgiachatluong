import { useCallback, useMemo } from 'react';
import type { CriterionItem, ScoreEvent } from '../types/emulation';
import { normalizeText } from '../utils/searchText';

export interface EventPresetOption {
  id: string;
  code: string;
  title: string;
  desc?: string;
  points: number;
  min: number;
  max: number;
  rangeLabel: string;
  isZeroMax: boolean;
}

export function parseMinFromRangeLabel(rangeLabel: string | undefined, max: number): number {
  if (max <= 0) return 0;
  if (rangeLabel) {
    const match = rangeLabel.match(/từ\s*(\d+)/i);
    if (match) {
      const parsed = parseInt(match[1], 10);
      if (!Number.isNaN(parsed) && parsed >= 1 && parsed <= max) return parsed;
    }
  }
  return 1;
}

export function useScoringEventPresets(criteria: CriterionItem[], events: ScoreEvent[]) {
  const eventPresetsByMode = useMemo(() => {
    const mapItem = (criterion: CriterionItem): EventPresetOption => {
      const max = Math.max(0, Math.floor(criterion.max));
      const min = parseMinFromRangeLabel(criterion.rangeLabel, max);
      const points = max === 0 ? 0 : Math.max(min, Math.min(max, Math.round(criterion.def || max)));
      const rangeLabel =
        criterion.rangeLabel?.trim() ||
        (max === 0 ? 'Xếp loại Không đạt' : 'Tối đa ' + max + ' điểm');

      return {
        id: criterion.id,
        code: criterion.code,
        title: criterion.name,
        desc: criterion.desc && criterion.desc !== criterion.name ? criterion.desc : undefined,
        points,
        min,
        max,
        rangeLabel,
        isZeroMax: max === 0,
      };
    };

    return {
      bonus: criteria
        .filter((criterion) => criterion.cat === 'Điểm cộng' && criterion.active)
        .map(mapItem),
      penalty: criteria
        .filter((criterion) => criterion.cat === 'Điểm trừ' && criterion.active)
        .map(mapItem),
    };
  }, [criteria]);

  const bonusPresets = eventPresetsByMode.bonus;
  const penaltyPresets = useMemo(
    () => eventPresetsByMode.penalty.filter((preset) => !preset.isZeroMax),
    [eventPresetsByMode.penalty]
  );

  const findEventForPreset = useCallback(
    (mode: 'bonus' | 'penalty', title: string) =>
      events.find(
        (event) => event.type === mode && normalizeText(event.title) === normalizeText(title)
      ),
    [events]
  );

  const legacyEvents = useMemo(
    () =>
      events.filter((event) => {
        const presets = event.type === 'bonus' ? bonusPresets : penaltyPresets;
        return !presets.some(
          (preset) => normalizeText(preset.title) === normalizeText(event.title)
        );
      }),
    [events, bonusPresets, penaltyPresets]
  );

  return { bonusPresets, penaltyPresets, findEventForPreset, legacyEvents };
}
