import type { ChangeEvent } from 'react';

type ScoringPresetMode = 'bonus' | 'penalty';

interface ScoringPresetEditorProps {
  mode: ScoringPresetMode;
  code: string;
  name: string;
  maxPoints: string;
  onCodeChange: (value: string) => void;
  onNameChange: (value: string) => void;
  onMaxPointsChange: (value: string) => void;
  onCancel: () => void;
  onSave: () => void;
}

export function ScoringPresetEditor({
  mode,
  code,
  name,
  maxPoints,
  onCodeChange,
  onNameChange,
  onMaxPointsChange,
  onCancel,
  onSave,
}: ScoringPresetEditorProps) {
  const accent = mode === 'bonus' ? 'success' : 'error';
  const title = mode === 'bonus' ? 'Điểm cộng' : 'Điểm trừ';

  return (
    <div className={`p-3 rounded border border-${accent}/50 bg-surface-container-lowest flex flex-col gap-2.5`}>
      <div className="grid grid-cols-3 gap-2">
        <div>
          <label className="block font-label text-[11px] font-medium text-on-surface-variant mb-1">
            Mã
          </label>
          <input
            type="text"
            value={code}
            onChange={(event: ChangeEvent<HTMLInputElement>) => onCodeChange(event.target.value)}
            className={`w-full rounded border border-outline-variant bg-surface-container-low font-mono text-[12px] text-on-surface py-1.5 px-2 focus:border-${accent} focus:outline-none`}
          />
        </div>
        <div className="col-span-2">
          <label className="block font-label text-[11px] font-medium text-on-surface-variant mb-1">
            {mode === 'bonus' ? 'Điểm tối đa' : 'Điểm trừ tối đa'}
          </label>
          <input
            type="number"
            inputMode="numeric"
            min={1}
            step={1}
            value={maxPoints}
            onChange={(event: ChangeEvent<HTMLInputElement>) =>
              onMaxPointsChange(event.target.value.replace(/[^0-9]/g, ''))
            }
            className={`w-full rounded border border-outline-variant bg-surface-container-low font-mono text-[12px] text-on-surface py-1.5 px-2 focus:border-${accent} focus:outline-none tabular-nums`}
          />
        </div>
      </div>
      <div>
        <label className="block font-label text-[11px] font-medium text-on-surface-variant mb-1">
          Tên mục {title.toLowerCase()} <span className="text-error">*</span>
        </label>
        <input
          type="text"
          value={name}
          onChange={(event: ChangeEvent<HTMLInputElement>) => onNameChange(event.target.value)}
          className={`w-full rounded border border-outline-variant bg-surface-container-low font-body text-[13px] text-on-surface py-1.5 px-2.5 focus:border-${accent} focus:outline-none`}
        />
      </div>
      <div className="flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="px-2.5 py-1 rounded border border-outline-variant bg-surface-container-low text-on-surface font-label text-[12px] font-medium hover:bg-surface-container"
        >
          Hủy
        </button>
        <button
          type="button"
          onClick={onSave}
          className={`px-3 py-1 rounded bg-${accent} text-on-${accent} font-label text-[12px] font-medium hover:opacity-90`}
        >
          Lưu thay đổi
        </button>
      </div>
    </div>
  );
}
