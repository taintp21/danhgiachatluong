import { HexColorInput, HexColorPicker } from 'react-colorful';
import {
  Award,
  Check,
  CheckCircle2,
  MinusCircle,
  Pencil,
  TrendingUp,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import type { ThresholdTone } from '../types/emulation';
import { getToneTextClasses } from '../utils/thresholdUtils';

export interface DraftTier {
  id: string;
  key?: 'xs' | 'tot' | 'kha' | 'ht' | 'kht';
  label: string;
  minScoreStr: string;
  requirement: string;
  tone: ThresholdTone;
  colorHex: string;
  isBaseFloor: boolean;
}

interface ThresholdTierRowProps {
  tier: DraftTier;
  rangeText: string;
  isAdmin: boolean;
  isEditing: boolean;
  isConfirmingDelete: boolean;
  canDelete: boolean;
  editState: {
    label: string;
    minScore: string;
    colorHex: string;
    requirement: string;
  };
  onEditStateChange: {
    setLabel: (value: string) => void;
    setMinScore: (value: string) => void;
    setColorHex: (value: string) => void;
    setRequirement: (value: string) => void;
  };
  onInlineScoreChange: (id: string, value: string) => void;
  onSaveEdit: () => void;
  onCancelEdit: () => void;
  onStartEdit: () => void;
  onConfirmDelete: () => void;
  onBeginDelete: () => void;
  onCancelDelete: () => void;
}

function getToneIcon(tone: ThresholdTone) {
  if (tone === 'success') return Award;
  if (tone === 'primary') return CheckCircle2;
  if (tone === 'info') return TrendingUp;
  if (tone === 'warning') return MinusCircle;
  return XCircle;
}

export function ThresholdTierRow({
  tier,
  rangeText,
  isAdmin,
  isEditing,
  isConfirmingDelete,
  canDelete,
  editState,
  onEditStateChange,
  onInlineScoreChange,
  onSaveEdit,
  onCancelEdit,
  onStartEdit,
  onConfirmDelete,
  onBeginDelete,
  onCancelDelete,
}: ThresholdTierRowProps) {
  const ToneIcon = getToneIcon(tier.tone);

  if (isEditing) {
    return (
      <tr className="bg-surface-container-low/50">
        <td className="px-4 py-3.5 align-top">
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap sm:flex-nowrap gap-2">
              <input
                type="text"
                value={editState.label}
                onChange={(event) => onEditStateChange.setLabel(event.target.value)}
                placeholder="Tên mức xếp loại *"
                aria-label="Tên mức xếp loại"
                autoFocus
                style={{
                  color: /^#[0-9a-fA-F]{6}$/.test(editState.colorHex)
                    ? editState.colorHex
                    : undefined,
                }}
                className="flex-1 min-w-[160px] rounded-lg border border-outline-variant bg-surface-container-lowest font-body text-[13px] py-1.5 px-3 focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
              />
              <div className="flex flex-col gap-1.5 min-w-[230px]">
                <span className="font-label text-[11px] font-medium text-on-surface-variant">
                  Tùy chỉnh mã màu
                </span>
                <div className="flex flex-col gap-2">
                  <HexColorPicker
                    color={
                      /^#[0-9a-fA-F]{6}$/.test(editState.colorHex) ? editState.colorHex : '#64748b'
                    }
                    onChange={(color) => onEditStateChange.setColorHex(color.toUpperCase())}
                    aria-label="Bảng chọn màu"
                    style={{ width: '100%', height: 132 }}
                  />
                  <HexColorInput
                    color={editState.colorHex}
                    onChange={(color) => onEditStateChange.setColorHex(color.toUpperCase())}
                    prefixed
                    placeholder="#RRGGBB"
                    aria-label="Mã màu HEX"
                    maxLength={7}
                    spellCheck={false}
                    className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest font-mono text-[12.5px] py-1.5 px-2.5 uppercase focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                  />
                </div>
              </div>
            </div>
            <textarea
              rows={3}
              value={editState.requirement}
              onChange={(event) => onEditStateChange.setRequirement(event.target.value)}
              placeholder="Yêu cầu mức xếp loại (không bắt buộc)"
              aria-label="Yêu cầu mức xếp loại"
              className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest font-body text-[12.5px] leading-relaxed py-2 px-3 focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none resize-none"
            />
          </div>
        </td>
        <td className="px-4 py-3.5 align-top font-mono text-[13px] text-on-surface-variant tabular-nums whitespace-nowrap pt-4">
          {rangeText}
        </td>
        <td className="px-4 py-3.5 align-top">
          {tier.isBaseFloor ? (
            <span className="inline-block font-body text-[12.5px] text-outline pt-1.5 whitespace-nowrap">
              Mức tối thiểu: 0
            </span>
          ) : (
            <input
              type="number"
              min={1}
              max={100}
              step={0.5}
              value={editState.minScore}
              onChange={(event) => onEditStateChange.setMinScore(event.target.value)}
              aria-label="Điểm sàn"
              className="w-20 rounded-lg border border-outline-variant bg-surface-container-lowest font-mono text-[13px] text-right py-1.5 px-2.5 tabular-nums focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
            />
          )}
        </td>
        <td className="px-4 py-3.5 align-top text-right">
          <div className="flex flex-col items-stretch gap-1.5 w-full max-w-[130px] ml-auto">
            <button
              type="button"
              onClick={onSaveEdit}
              className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-primary text-on-primary font-label text-[12px] font-semibold hover:opacity-90 whitespace-nowrap"
            >
              <Check className="w-3.5 h-3.5 shrink-0" />
              <span>Lưu bản nháp</span>
            </button>
            <button
              type="button"
              onClick={onCancelEdit}
              className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface font-label text-[12px] font-medium hover:bg-surface-container-low whitespace-nowrap"
            >
              <X className="w-3.5 h-3.5 shrink-0" />
              <span>Hủy</span>
            </button>
          </div>
        </td>
      </tr>
    );
  }

  return (
    <tr className="hover:bg-surface-container-low/40 transition-colors">
      <td className="px-4 py-3.5 align-middle">
        <div className="flex flex-col gap-1 min-w-0">
          <span
            className={`inline-flex items-center gap-1.5 font-label text-[13px] font-semibold ${getToneTextClasses(tier.tone)}`}
            style={{ color: tier.colorHex }}
          >
            <ToneIcon className="w-3.5 h-3.5 shrink-0" />
            <span>{tier.label}</span>
          </span>
          {tier.requirement.trim() && (
            <p className="font-body text-[12.5px] text-on-surface-variant leading-relaxed">
              {tier.requirement}
            </p>
          )}
        </div>
      </td>
      <td className="px-4 py-3.5 align-middle font-mono text-[13px] text-on-surface-variant tabular-nums whitespace-nowrap">
        {rangeText}
      </td>
      <td className="px-4 py-3.5 align-middle">
        {tier.isBaseFloor ? (
          <span className="font-body text-[12.5px] text-outline whitespace-nowrap">
            Mức tối thiểu: 0
          </span>
        ) : isAdmin ? (
          <input
            type="number"
            id={`inp-${tier.id}`}
            aria-label={`Điểm sàn ${tier.label}`}
            min={1}
            max={100}
            step={0.5}
            value={tier.minScoreStr}
            onChange={(event) => onInlineScoreChange(tier.id, event.target.value)}
            className="w-20 rounded-lg border border-outline-variant bg-surface-container-low/60 font-mono text-[13px] text-right py-1.5 px-2.5 tabular-nums focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
          />
        ) : (
          <span className="font-mono text-[13px] font-semibold text-on-surface tabular-nums">
            {tier.minScoreStr}
          </span>
        )}
      </td>
      <td className="px-4 py-3.5 align-middle text-right">
        {!isAdmin ? (
          <span className="font-label text-[12.5px] text-on-surface-variant">Chỉ xem</span>
        ) : isConfirmingDelete ? (
          <div className="inline-flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onConfirmDelete}
              className="px-2.5 py-1 rounded-lg bg-error text-on-error font-label text-[12px] font-medium hover:opacity-90 whitespace-nowrap"
            >
              Xác nhận xóa
            </button>
            <button
              type="button"
              onClick={onCancelDelete}
              className="px-2.5 py-1 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface font-label text-[12px] font-medium hover:bg-surface-container-low whitespace-nowrap"
            >
              Hủy
            </button>
          </div>
        ) : (
          <div className="inline-flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onStartEdit}
              className="inline-flex items-center gap-1 font-label text-[12.5px] font-medium text-primary hover:underline whitespace-nowrap"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>Sửa</span>
            </button>
            {canDelete && (
              <button
                type="button"
                onClick={onBeginDelete}
                className="inline-flex items-center gap-1 font-label text-[12.5px] font-medium text-error hover:underline whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Xóa</span>
              </button>
            )}
          </div>
        )}
      </td>
    </tr>
  );
}
