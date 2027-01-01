import type { ChangeEvent } from 'react';

type ScoringPresetMode = 'bonus' | 'penalty';

interface ScoringPresetAddFormProps {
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

export function ScoringPresetAddForm({
  mode,
  code,
  name,
  maxPoints,
  onCodeChange,
  onNameChange,
  onMaxPointsChange,
  onCancel,
  onSave,
}: ScoringPresetAddFormProps) {
  const title = mode === 'bonus' ? 'điểm cộng' : 'điểm trừ';
  const placeholder = mode === 'bonus' ? 'VD: C3' : 'VD: T4';
  const styles =
    mode === 'bonus'
      ? {
          border: 'border-success/40',
          focusBorder: 'focus:border-success',
          button: 'bg-success text-on-success',
        }
      : {
          border: 'border-error/40',
          focusBorder: 'focus:border-error',
          button: 'bg-error text-on-error',
        };

  return (
    <div
      className={`mt-2 p-3 rounded border ${styles.border} bg-surface-container-lowest flex flex-col gap-2.5`}
    >
      <div className="grid grid-cols-3 gap-2">
        <div>
          <label className="block font-label text-[11px] font-medium text-on-surface-variant mb-1">
            Mã
          </label>
          <input
            type="text"
            value={code}
            onChange={(event: ChangeEvent<HTMLInputElement>) => onCodeChange(event.target.value)}
            placeholder={placeholder}
            className={`w-full rounded border border-outline-variant bg-surface-container-low font-mono text-[12px] text-on-surface py-1.5 px-2 ${styles.focusBorder} focus:outline-none`}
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
            className={`w-full rounded border border-outline-variant bg-surface-container-low font-mono text-[12px] text-on-surface py-1.5 px-2 ${styles.focusBorder} focus:outline-none tabular-nums`}
          />
        </div>
      </div>
      <div>
        <label className="block font-label text-[11px] font-medium text-on-surface-variant mb-1">
          Tên mục {title} <span className="text-error">*</span>
        </label>
        <input
          type="text"
          value={name}
          onChange={(event: ChangeEvent<HTMLInputElement>) => onNameChange(event.target.value)}
          placeholder={`Nhập nội dung ${title}...`}
          className={`w-full rounded border border-outline-variant bg-surface-container-low font-body text-[13px] text-on-surface py-1.5 px-2.5 ${styles.focusBorder} focus:outline-none`}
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
          className={`px-3 py-1 rounded ${styles.button} font-label text-[12px] font-medium hover:opacity-90`}
        >
          Lưu mục
        </button>
      </div>
    </div>
  );
}
