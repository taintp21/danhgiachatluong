import { Check, CornerDownRight, Minus } from 'lucide-react';
import { formatOrgUnitDisplayName, getHiddenSingleTopLevelUnit } from '../utils/orgUnitDisplay';

interface UserScopeSelectorProps {
  orgUnits: string[];
  unitHierarchy: Array<{ name: string; parentName: string | null }>;
  selectedScopes: string[];
  error?: string;
  onToggleScope: (unit: string) => void;
  onToggleAll: () => void;
}

export function UserScopeSelector({
  orgUnits,
  unitHierarchy,
  selectedScopes,
  error,
  onToggleScope,
  onToggleAll,
}: UserScopeSelectorProps) {
  const hiddenTopLevelUnit = getHiddenSingleTopLevelUnit(orgUnits, unitHierarchy);
  const getScopeBranch = (unit: string) =>
    orgUnits.filter((candidate) => candidate === unit || candidate.startsWith(`${unit} / `));

  const getUnitTreeDisplay = (unit: string) => {
    const parts = unit.split(' / ');
    if (parts.length > 1) return { label: formatOrgUnitDisplayName(unit, hiddenTopLevelUnit).split(' / ').pop() ?? unit, depth: parts.length - 1 };
    const byName = new Map(unitHierarchy.map((item) => [item.name, item]));
    const parents: string[] = [];
    let parent = byName.get(unit)?.parentName ?? null;
    const seen = new Set<string>([unit]);
    while (parent && !seen.has(parent)) {
      seen.add(parent);
      parents.unshift(parent);
      parent = byName.get(parent)?.parentName ?? null;
    }
    return { label: unit, depth: parents.length };
  };

  const allSelected = orgUnits.length > 0 && selectedScopes.length === orgUnits.length;

  return (
    <div className="rounded-xl border border-outline-variant bg-surface-container-low/30 p-4 flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-label text-[13px] font-semibold text-on-surface">
            Đơn vị phụ trách <span className="text-error">*</span>
          </p>
          <p className="font-body text-[12px] text-primary font-semibold mt-1">
            Đã chọn {selectedScopes.length} / {orgUnits.length} đơn vị
          </p>
          <p className="font-body text-[12px] text-on-surface-variant">
            Chọn một đơn vị cấp trên sẽ tự bao gồm toàn bộ đơn vị trực thuộc, kể cả các đơn vị được bổ sung sau này.
          </p>
        </div>
        <button
          type="button"
          onClick={onToggleAll}
          className="inline-flex w-[148px] shrink-0 items-center justify-center gap-2 px-3 py-1.5 rounded-lg bg-primary/10 text-primary font-label text-[12px] font-medium hover:bg-primary/15 transition-colors whitespace-nowrap"
        >
          <input
            type="checkbox"
            readOnly
            checked={allSelected}
            tabIndex={-1}
            aria-hidden="true"
            className="w-3.5 h-3.5 rounded border-outline-variant text-primary pointer-events-none accent-primary"
          />
          <span>{allSelected ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}</span>
        </button>
      </div>

      <div className="flex flex-col gap-1.5">
        {orgUnits.map((unit) => {
          const branch = getScopeBranch(unit);
          const selectedCount = branch.filter((item) => selectedScopes.includes(item)).length;
          const checked = branch.length > 0 && selectedCount === branch.length;
          const partiallyChecked = selectedCount > 0 && !checked;
          const { depth, label } = getUnitTreeDisplay(unit);
          return (
            <button
              key={unit}
              type="button"
              onClick={() => onToggleScope(unit)}
              aria-pressed={checked}
              style={{ marginLeft: `${depth * 18}px`, width: `calc(100% - ${depth * 18}px)` }}
              className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg border text-left transition-colors ${
                checked
                  ? 'border-primary bg-primary/10 text-on-surface font-medium'
                  : 'border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container-low/70'
              }`}
            >
              <span className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${checked || partiallyChecked ? 'border-primary bg-primary text-on-primary' : 'border-outline-variant'}`}>
                {checked && <Check className="w-3 h-3 stroke-[2.5]" />}
                {partiallyChecked && <Minus className="w-3 h-3 stroke-[2.5]" />}
              </span>
              <span className="min-w-0 flex-1 inline-flex items-center">
                {depth > 0 && <CornerDownRight className="inline-block w-3.5 h-3.5 mr-1 text-on-surface-variant/60 shrink-0" aria-hidden="true" />}
                <span className="block font-body text-[13px] truncate">{label}</span>
              </span>
            </button>
          );
        })}
      </div>
      {error && <p className="mt-1 text-[12px] text-error">{error}</p>}
    </div>
  );
}
