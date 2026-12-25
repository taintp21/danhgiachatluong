import type { ChangeEvent } from 'react';
import { formatOrgUnitFilterLabel, getOrgUnitFilterOptions } from '../utils/orgUnitDisplay';

export interface OrgUnitSelectOption {
  value: string;
  label: string;
}

interface OrgUnitSelectProps {
  orgUnits: string[];
  hiddenTopLevelUnit: string | null;
  value: string;
  onChange: (value: string) => void;
  className: string;
  id?: string;
  ariaLabel?: string;
  allOptionLabel?: string;
  allOptionValue?: string;
  extraOptions?: OrgUnitSelectOption[];
  optionLabelPrefix?: string;
  disabled?: boolean;
}

/**
 * Shared unit selector. Keeps stored unit values unchanged while centralizing
 * the single-root hiding rule and the shortened labels shown to users.
 */
export function OrgUnitSelect({
  orgUnits,
  hiddenTopLevelUnit,
  value,
  onChange,
  className,
  id,
  ariaLabel,
  allOptionLabel,
  allOptionValue = 'all',
  extraOptions = [],
  optionLabelPrefix = '',
  disabled = false,
}: OrgUnitSelectProps) {
  const visibleUnits = getOrgUnitFilterOptions(orgUnits, hiddenTopLevelUnit);
  const optionValues = new Set([
    ...visibleUnits,
    ...extraOptions.map((option) => option.value),
    ...(allOptionLabel ? [allOptionValue] : []),
  ]);
  const preservedValue = value && !optionValues.has(value) ? value : null;

  const handleChange = (event: ChangeEvent<HTMLSelectElement>) => {
    onChange(event.target.value);
  };

  return (
    <select
      id={id}
      aria-label={ariaLabel}
      value={value}
      onChange={handleChange}
      disabled={disabled}
      className={className}
    >
      {allOptionLabel && <option value={allOptionValue}>{allOptionLabel}</option>}
      {extraOptions.map((option) => (
        <option key={option.value} value={option.value}>{option.label}</option>
      ))}
      {preservedValue && (
        <option value={preservedValue}>
          {formatOrgUnitFilterLabel(preservedValue, hiddenTopLevelUnit)}
        </option>
      )}
      {visibleUnits.map((unit) => (
        <option key={unit} value={unit}>
          {optionLabelPrefix}{formatOrgUnitFilterLabel(unit, hiddenTopLevelUnit)}
        </option>
      ))}
    </select>
  );
}
