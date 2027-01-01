import type { ChangeEvent } from 'react';
import {
  formatOrgUnitDisplayName,
  getHiddenSingleTopLevelUnit,
  getOrgUnitFilterOptions,
  type OrgUnitHierarchyItem,
} from '../utils/orgUnitDisplay';

export interface OrgUnitSelectOption {
  value: string;
  label: string;
}

interface OrgUnitSelectProps {
  orgUnits: string[];
  hiddenTopLevelUnit?: string | null;
  unitHierarchy?: OrgUnitHierarchyItem[];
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
 * the single-root label-shortening rule while keeping every unit selectable.
 */
export function OrgUnitSelect({
  orgUnits,
  hiddenTopLevelUnit,
  unitHierarchy = [],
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
  const displayPrefix =
    hiddenTopLevelUnit === undefined
      ? getHiddenSingleTopLevelUnit(orgUnits, unitHierarchy)
      : hiddenTopLevelUnit;
  const visibleUnits = getOrgUnitFilterOptions(orgUnits, displayPrefix);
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
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
      {preservedValue && (
        <option value={preservedValue}>
          {formatOrgUnitDisplayName(preservedValue, displayPrefix)}
        </option>
      )}
      {visibleUnits.map((unit) => (
        <option key={unit} value={unit}>
          {optionLabelPrefix}
          {formatOrgUnitDisplayName(unit, displayPrefix)}
        </option>
      ))}
    </select>
  );
}
