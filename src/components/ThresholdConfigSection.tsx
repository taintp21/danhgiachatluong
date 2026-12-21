import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Award,
  Check,
  CheckCircle2,
  ChevronDown,
  MinusCircle,
  Pencil,
  SlidersHorizontal,
  Trash2,
  TrendingUp,
  X,
  XCircle,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useAppData } from '../context/AppDataContext';
import type { ThresholdTier, ThresholdTone } from '../types/emulation';
import {
  buildRuleFromTiers,
  formatThresholdSummary,
  formatTierRange,
  getNormalizedTiers,
  getToneTextClasses,
  toneToClassificationKey,
} from '../utils/thresholdUtils';

interface DraftTier {
  id: string;
  key?: 'xs' | 'tot' | 'kha' | 'ht' | 'kht';
  label: string;
  minScoreStr: string;
  requirement: string;
  tone: ThresholdTone;
  colorHex: string;
  isBaseFloor: boolean;
}

const TONE_OPTIONS: Array<{ value: ThresholdTone; label: string; color: string }> = [
  { value: 'success', label: 'Xanh lá', color: '#16a34a' },
  { value: 'primary', label: 'Đỏ', color: '#dc2626' },
  { value: 'info', label: 'Xanh ngọc', color: '#0891b2' },
  { value: 'warning', label: 'Vàng cam', color: '#d97706' },
  { value: 'neutral', label: 'Xám', color: '#64748b' },
  { value: 'error', label: 'Đỏ đậm', color: '#991b1b' },
];

function getToneIcon(tone: ThresholdTone) {
  if (tone === 'success') return Award;
  if (tone === 'primary') return CheckCircle2;
  if (tone === 'info') return TrendingUp;
  if (tone === 'warning') return MinusCircle;
  return XCircle;
}

function toDraftTiers(tiersDesc: ThresholdTier[]): DraftTier[] {
  const lowestIdx = tiersDesc.length - 1;
  return tiersDesc.map((t, idx) => ({
    id: t.id,
    key: t.key,
    label: t.label,
    minScoreStr: String(t.minScore),
    requirement: t.requirement,
    tone: t.tone,
    colorHex: t.colorHex ?? TONE_OPTIONS.find((option) => option.value === t.tone)?.color ?? '#64748b',
    isBaseFloor: idx === lowestIdx && t.minScore === 0,
  }));
}

interface ThresholdConfigSectionProps {
  defaultExpanded?: boolean;
}

export function ThresholdConfigSection({
  defaultExpanded = false,
}: ThresholdConfigSectionProps) {
  const { isAdmin, thresholds, updateThresholdRule, showToast } = useAppData();

  const [isExpanded, setIsExpanded] = useState(defaultExpanded);

  useEffect(() => {
    if (defaultExpanded) {
      setIsExpanded(true);
    }
  }, [defaultExpanded]);
  const savedDrafts = useMemo(
    () => toDraftTiers(getNormalizedTiers(thresholds.individual)),
    [thresholds],
  );
  const [draftTiers, setDraftTiers] = useState<DraftTier[]>(savedDrafts);
  const [error, setError] = useState('');

  const [editingRowId, setEditingRowId] = useState<string | null>(null);
  const [editLabel, setEditLabel] = useState('');
  const [editMinScore, setEditMinScore] = useState('');
  const [editTone, setEditTone] = useState<ThresholdTone>('primary');
  const [editColorHex, setEditColorHex] = useState('#dc2626');
  const [editRequirement, setEditRequirement] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    setDraftTiers(savedDrafts);
    setEditingRowId(null);
    setConfirmDeleteId(null);
    setError('');
  }, [savedDrafts]);

  const hasUnsavedChanges = useMemo(
    () => JSON.stringify(draftTiers) !== JSON.stringify(savedDrafts),
    [draftTiers, savedDrafts],
  );

  const previewNormalized = useMemo(() => {
    const parsed = draftTiers.map((d) => ({
      id: d.id,
      key: d.key,
      label: d.label,
      minScore: d.isBaseFloor ? 0 : Math.max(0, Math.min(100, parseFloat(d.minScoreStr) || 0)),
      requirement: d.requirement,
      tone: d.tone,
    }));
    return [...parsed].sort((a, b) => b.minScore - a.minScore);
  }, [draftTiers]);

  const validateAndBuildTiers = (
    list: DraftTier[],
  ): { ok: true; tiers: ThresholdTier[] } | { ok: false; error: string } => {
    const built: ThresholdTier[] = [];
    const seenScores = new Set<number>();

    for (const item of list) {
      const cleanLabel = item.label.trim();
      if (!cleanLabel) {
        return { ok: false, error: 'Tên mức xếp loại không được để trống.' };
      }
      const num = item.isBaseFloor ? 0 : parseFloat(item.minScoreStr);
      if (Number.isNaN(num)) {
        return { ok: false, error: `Vui lòng nhập điểm sàn hợp lệ cho mức "${cleanLabel}".` };
      }
      if (!item.isBaseFloor && (num <= 0 || num > 100)) {
        return {
          ok: false,
          error: `Điểm sàn của mức "${cleanLabel}" phải lớn hơn 0 và nhỏ hơn hoặc bằng 100.`,
        };
      }
      if (seenScores.has(num)) {
        return {
          ok: false,
          error: `Điểm sàn ${num} đang bị trùng lặp giữa các mức xếp loại. Vui lòng điều chỉnh để các khoảng điểm không chồng lấn.`,
        };
      }
      seenScores.add(num);
      built.push({
        id: item.id,
        key: item.key ?? toneToClassificationKey(item.tone),
        label: cleanLabel,
        minScore: num,
        requirement: item.requirement.trim(),
        tone: item.tone,
        colorHex: item.colorHex,
      });
    }

    if (!built.some((t) => t.minScore === 0)) {
      return {
        ok: false,
        error: 'Phải luôn có một mức cơ sở (điểm sàn 0) cho nhóm dưới mức đạt tối thiểu.',
      };
    }

    return { ok: true, tiers: [...built].sort((a, b) => b.minScore - a.minScore) };
  };

  const handleInlineScoreChange = (id: string, val: string) => {
    if (!isAdmin) return;
    setDraftTiers((prev) =>
      prev.map((item) => (item.id === id ? { ...item, minScoreStr: val } : item)),
    );
  };

  const handleDiscardChanges = () => {
    setDraftTiers(savedDrafts);
    setEditingRowId(null);
    setConfirmDeleteId(null);
    setError('');
    showToast('Đã hủy thay đổi chưa lưu.', 'info');
  };

  const handleApplyAll = () => {
    if (!isAdmin) {
      showToast('Chỉ Admin (Quản lý hệ thống) mới có quyền cập nhật ngưỡng.', 'error');
      return;
    }
    if (editingRowId) {
      setError('Vui lòng xác nhận hoặc hủy dòng đang sửa trước khi áp dụng.');
      return;
    }
    const check = validateAndBuildTiers(draftTiers);
    if (!check.ok) {
      setError(check.error);
      return;
    }
    setError('');
    updateThresholdRule(buildRuleFromTiers(check.tiers));
    showToast('Đã lưu ngưỡng xếp loại mới.');
  };

  const startEditRow = (tier: DraftTier) => {
    if (!isAdmin) return;
    setConfirmDeleteId(null);
    setEditingRowId(tier.id);
    setEditLabel(tier.label);
    setEditMinScore(tier.isBaseFloor ? '0' : tier.minScoreStr);
    setEditTone(tier.tone);
    setEditColorHex(tier.colorHex);
    setEditRequirement(tier.requirement);
    setError('');
  };

  const cancelEditRow = () => {
    setEditingRowId(null);
    setError('');
  };

  const saveEditRow = (tier: DraftTier) => {
    const cleanLabel = editLabel.trim();
    if (!cleanLabel) {
      setError('Tên mức xếp loại không được để trống.');
      return;
    }
    const parsedScore = tier.isBaseFloor ? 0 : parseFloat(editMinScore);
    if (!tier.isBaseFloor && (Number.isNaN(parsedScore) || parsedScore <= 0 || parsedScore > 100)) {
      setError('Điểm sàn phải nằm trong khoảng lớn hơn 0 đến 100.');
      return;
    }

    if (!/^#[0-9a-fA-F]{6}$/.test(editColorHex)) {
      setError('Mã màu không hợp lệ. Vui lòng nhập mã HEX dạng #RRGGBB.');
      return;
    }

    const updatedList = draftTiers.map((item) =>
      item.id === tier.id
        ? {
            ...item,
            label: cleanLabel,
            minScoreStr: tier.isBaseFloor ? '0' : String(parsedScore),
            tone: editTone,
            colorHex: editColorHex,
            key: toneToClassificationKey(editTone),
            requirement: editRequirement.trim(),
          }
        : item,
    );

    const check = validateAndBuildTiers(updatedList);
    if (!check.ok) {
      setError(check.error);
      return;
    }

    setDraftTiers(toDraftTiers(check.tiers));
    setEditingRowId(null);
    setError('');
  };

  const handleConfirmDeleteRow = (tier: DraftTier) => {
    if (!isAdmin || tier.isBaseFloor || draftTiers.length <= 2) {
      setConfirmDeleteId(null);
      return;
    }
    const remaining = draftTiers.filter((d) => d.id !== tier.id);
    const check = validateAndBuildTiers(remaining);
    if (!check.ok) {
      setError(check.error);
      setConfirmDeleteId(null);
      return;
    }
    setDraftTiers(toDraftTiers(check.tiers));
    setConfirmDeleteId(null);
    setError('');
  };

  const summarySubtitle = `Áp dụng chung: ${formatThresholdSummary(thresholds.individual)} · Nhấn để mở rộng thiết lập`;

  return (
    <section
      id="thiet-lap-nguong"
      className="scroll-mt-24 bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden"
    >
      <button
        type="button"
        onClick={() => setIsExpanded((prev) => !prev)}
        aria-expanded={isExpanded}
        className={`w-full px-5 sm:px-6 py-4 flex items-center justify-between gap-4 text-left transition-colors hover:bg-surface-container-low/60 ${
          isExpanded ? 'bg-surface-container-low/50 border-b border-outline-variant' : ''
        }`}
      >
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-0.5">
            <SlidersHorizontal className="w-[18px] h-[18px]" />
          </div>
          <div className="min-w-0">
            <h2 className="font-title text-[16px] leading-6 font-semibold text-on-surface">
              Thiết lập ngưỡng xếp loại (thang 100 điểm)
            </h2>
            <p className="font-body text-[13px] text-on-surface-variant mt-0.5 leading-relaxed">
              {isExpanded
                ? 'Các mức và điểm sàn được áp dụng trực tiếp cho trang Xếp loại nhiệm vụ và tổng hợp điểm thi đua. Nhấn Sửa để chỉnh trực tiếp trên bảng, sau đó chọn Áp dụng để lưu chính thức.'
                : summarySubtitle}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {hasUnsavedChanges && (
            <span className="inline-flex items-center gap-1 font-label text-[12px] font-semibold text-warning">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">Chưa lưu</span>
            </span>
          )}
          <span className="inline-flex items-center gap-1.5 font-label text-[12.5px] font-medium text-on-surface-variant">
            <span className="hidden sm:inline">{isExpanded ? 'Thu gọn' : 'Mở rộng'}</span>
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-200 ${
                isExpanded ? 'rotate-180 text-primary' : ''
              }`}
            />
          </span>
        </div>
      </button>

      <AnimatePresence initial={false}>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="p-5 sm:p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <p className="font-label text-[13px] font-semibold text-on-surface">Một bộ ngưỡng áp dụng cho cả cá nhân và tập thể</p>
            {hasUnsavedChanges && (
              <span className="inline-flex items-center gap-1.5 font-label text-[12.5px] font-semibold text-warning">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>Có thay đổi chưa lưu</span>
              </span>
            )}
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-lg bg-error-container/70 border border-error/25 p-3.5 font-body text-[13px] text-on-error-container"
            >
              {error}
            </div>
          )}

          <div className="border border-outline-variant rounded-xl overflow-x-auto">
            <table className="w-full min-w-[720px] text-left border-collapse">
              <thead className="bg-surface-container-low/50 border-b border-outline-variant">
                <tr>
                  <th className="px-4 py-3 font-label text-[11.5px] font-semibold uppercase tracking-wider text-on-surface-variant">
                    Mức xếp loại &amp; Yêu cầu
                  </th>
                  <th className="px-4 py-3 font-label text-[11.5px] font-semibold uppercase tracking-wider text-on-surface-variant w-32 whitespace-nowrap">
                    Khoảng điểm
                  </th>
                  <th className="px-4 py-3 font-label text-[11.5px] font-semibold uppercase tracking-wider text-on-surface-variant w-32 whitespace-nowrap">
                    Điểm sàn
                  </th>
                  <th className="px-4 py-3 font-label text-[11.5px] font-semibold uppercase tracking-wider text-on-surface-variant text-right w-36">
                    Thao tác
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {draftTiers.map((tier) => {
                  const previewIdx = previewNormalized.findIndex((p) => p.id === tier.id);
                  const rangeText =
                    previewIdx >= 0 ? formatTierRange(previewNormalized, previewIdx) : '';
                  const canDelete = isAdmin && !tier.isBaseFloor && draftTiers.length > 2;
                  const isEditing = isAdmin && editingRowId === tier.id;
                  const isConfirmingDelete = isAdmin && confirmDeleteId === tier.id;
                  const ToneIcon = getToneIcon(tier.tone);

                  if (isEditing) {
                    return (
                      <tr key={tier.id} className="bg-surface-container-low/50">
                        <td className="px-4 py-3.5 align-top">
                          <div className="flex flex-col gap-2">
                            <div className="flex flex-wrap sm:flex-nowrap gap-2">
                              <input
                                type="text"
                                value={editLabel}
                                onChange={(e) => setEditLabel(e.target.value)}
                                placeholder="Tên mức xếp loại *"
                                aria-label="Tên mức xếp loại"
                                autoFocus
                                className="flex-1 min-w-[160px] rounded-lg border border-outline-variant bg-surface-container-lowest font-body text-[13px] py-1.5 px-3 focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                              />
                              <div className="flex flex-col gap-1.5 min-w-[230px]">
                                <span className="font-label text-[11px] font-medium text-on-surface-variant">Tùy chỉnh mã màu</span>
                                <div className="flex items-center gap-2">
                                  <input
                                    type="color"
                                    value={/^#[0-9a-fA-F]{6}$/.test(editColorHex) ? editColorHex : '#64748b'}
                                    onChange={(e) => setEditColorHex(e.target.value.toUpperCase())}
                                    aria-label="Chọn màu"
                                    className="w-10 h-9 p-0.5 rounded-md border border-outline-variant bg-surface-container-lowest cursor-pointer"
                                  />
                                  <input
                                    type="text"
                                    value={editColorHex}
                                    onChange={(e) => setEditColorHex(e.target.value.toUpperCase())}
                                    placeholder="#RRGGBB"
                                    aria-label="Mã màu HEX"
                                    maxLength={7}
                                    spellCheck={false}
                                    className="w-28 rounded-lg border border-outline-variant bg-surface-container-lowest font-mono text-[12.5px] py-1.5 px-2.5 uppercase focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                                  />
                                  <span className="w-7 h-7 rounded-md border border-outline-variant shrink-0" style={{ backgroundColor: editColorHex }} aria-label="Xem trước màu" />
                                </div>
                                <span className="font-body text-[10.5px] text-on-surface-variant">Nhập mã HEX gồm 6 ký tự, ví dụ #FF5733.</span>
                              </div>

                            </div>
                            <textarea
                              rows={3}
                              value={editRequirement}
                              onChange={(e) => setEditRequirement(e.target.value)}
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
                              value={editMinScore}
                              onChange={(e) => setEditMinScore(e.target.value)}
                              aria-label="Điểm sàn"
                              className="w-20 rounded-lg border border-outline-variant bg-surface-container-lowest font-mono text-[13px] text-right py-1.5 px-2.5 tabular-nums focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                            />
                          )}
                        </td>
                        <td className="px-4 py-3.5 align-top text-right">
                          <div className="flex flex-col items-stretch gap-1.5 w-full max-w-[130px] ml-auto">
                            <button
                              type="button"
                              onClick={() => saveEditRow(tier)}
                              className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-primary text-on-primary font-label text-[12px] font-semibold hover:opacity-90 whitespace-nowrap"
                            >
                              <Check className="w-3.5 h-3.5 shrink-0" />
                              <span>Lưu bản nháp</span>
                            </button>
                            <button
                              type="button"
                              onClick={cancelEditRow}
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
                    <tr key={tier.id} className="hover:bg-surface-container-low/40 transition-colors">
                      <td className="px-4 py-3.5 align-middle">
                        <div className="flex flex-col gap-1 min-w-0">
                          <span
                            className={`inline-flex items-center gap-1.5 font-label text-[13px] font-semibold ${getToneTextClasses(tier.tone)}`} style={{ color: tier.colorHex }} style={{ color: tier.colorHex }}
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
                            onChange={(e) => handleInlineScoreChange(tier.id, e.target.value)}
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
                          <span className="font-label text-[12.5px] text-on-surface-variant">
                            Chỉ xem
                          </span>
                        ) : isConfirmingDelete ? (
                          <div className="inline-flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => handleConfirmDeleteRow(tier)}
                              className="px-2.5 py-1 rounded-lg bg-error text-on-error font-label text-[12px] font-medium hover:opacity-90 whitespace-nowrap"
                            >
                              Xác nhận xóa
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2.5 py-1 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface font-label text-[12px] font-medium hover:bg-surface-container-low whitespace-nowrap"
                            >
                              Hủy
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center justify-end gap-3">
                            <button
                              type="button"
                              onClick={() => startEditRow(tier)}
                              className="inline-flex items-center gap-1 font-label text-[12.5px] font-medium text-primary hover:underline whitespace-nowrap"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              <span>Sửa</span>
                            </button>
                            {canDelete && (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingRowId(null);
                                  setConfirmDeleteId(tier.id);
                                }}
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
                })}
              </tbody>
            </table>
          </div>

          {isAdmin && (
            <footer className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
              {(hasUnsavedChanges || editingRowId) && (
                <button
                  type="button"
                  onClick={handleDiscardChanges}
                  className="px-4 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface font-label text-[13.5px] font-medium hover:bg-surface-container-low transition-colors"
                >
                  Hủy thay đổi
                </button>
              )}
              <button
                type="button"
                disabled={!hasUnsavedChanges}
                onClick={handleApplyAll}
                className="px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-[13.5px] font-semibold hover:opacity-90 disabled:opacity-45 transition-opacity"
              >
                Áp dụng
              </button>
            </footer>
          )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
