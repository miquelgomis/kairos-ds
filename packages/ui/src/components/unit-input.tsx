"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { getUnitLabel } from "../lib/format.ts";
import { useFormReset } from "../lib/form-reset.ts";
import { ButtonGroup } from "./button-group.tsx";
import { useLocale } from "./locale-provider.tsx";
import { NumberField, type NumberFieldProps } from "./number-field.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select.tsx";

export interface UnitValue {
  amount: number | null;
  /** An Intl unit identifier: "kilometer", "kilogram", "megabyte", "second"… */
  unit: string;
}

export interface UnitInputProps extends Omit<NumberFieldProps, "value" | "defaultValue" | "onValueChange" | "formatOptions"> {
  value?: UnitValue;
  defaultValue?: UnitValue;
  onValueChange?: (value: UnitValue) => void;
  /** Units to choose from (Intl identifiers). One unit shows a label instead of a selector. */
  units: readonly string[];
  /** How unit names are printed. Default "short" (km, kg, MB). */
  unitDisplay?: "short" | "long" | "narrow";
  /** Accessible name of the unit selector. Default "Unit". */
  unitLabel?: string;
  /** Digits after the decimal separator. Default 2. */
  maximumFractionDigits?: number;
}

/** An amount and its unit: distances, weights, sizes, durations. Unit names come from Intl in the locale. */
export function UnitInput({
  value,
  defaultValue,
  onValueChange,
  units,
  unitDisplay = "short",
  unitLabel = "Unit",
  maximumFractionDigits = 2,
  locale: localeProp,
  disabled,
  groupClassName,
  size = "md",
  name,
  ...props
}: UnitInputProps) {
  const { locale } = useLocale(localeProp);
  const initial = (): UnitValue => defaultValue ?? { amount: null, unit: units[0] ?? "unit" };
  const [internal, setInternal] = React.useState<UnitValue>(initial);
  const current = value ?? internal;
  // NumberField is always controlled here, so it leaves resets to us: amount and unit go back to defaultValue.
  const resetRef = useFormReset(() => {
    if (value === undefined) setInternal(initial());
  });
  const set = (next: UnitValue) => {
    if (value === undefined) setInternal(next);
    onValueChange?.(next);
  };
  const label = (u: string) => getUnitLabel(u, locale, unitDisplay);
  return (
    <ButtonGroup data-slot="unit-input" className={cn("w-full", groupClassName)}>
      <NumberField
        value={current.amount}
        onValueChange={(amount) => set({ ...current, amount })}
        locale={locale}
        disabled={disabled}
        size={size}
        formatOptions={{ maximumFractionDigits }}
        groupClassName="flex-1 rounded-e-none"
        name={name}
        {...props}
      />
      {/* The amount posts under name (NumberField), the unit beside it, as CurrencyInput does. */}
      {name && <input ref={resetRef} type="hidden" name={`${name}.unit`} value={current.unit} disabled={disabled} data-kairos-aux="" />}
      {units.length > 1 ? (
        <Select value={current.unit} onValueChange={(unit) => set({ ...current, unit })} disabled={disabled}>
          <SelectTrigger
            aria-label={unitLabel}
            data-slot="unit-input-unit"
            className={cn("w-auto min-w-16 rounded-s-none border-s-0 text-label read-only:bg-card read-only:shadow-xs", size === "sm" ? "h-8" : size === "lg" ? "h-11" : "h-9")}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {units.map((u) => (
              <SelectItem key={u} value={u}>
                {label(u)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : (
        <span
          data-slot="unit-input-unit"
          className="flex items-center rounded-e-lg border border-s-0 border-input bg-secondary px-3 text-label font-medium whitespace-nowrap text-secondary-foreground"
        >
          {label(current.unit)}
        </span>
      )}
    </ButtonGroup>
  );
}
