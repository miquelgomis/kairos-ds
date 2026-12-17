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
  /** Digits after the decimal separator. Default 2. Without `step`, typed values keep these digits (1.5 stays 1.5); the arrows still move by 1. */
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
  maximumFractionDigits: maximumFractionDigitsProp = 2,
  locale: localeProp,
  disabled,
  readOnly,
  step,
  snapToStep,
  groupClassName,
  size = "md",
  name,
  ...props
}: UnitInputProps) {
  const { locale } = useLocale(localeProp);
  // Intl throws on negative or huge digit counts: keep it to a sane whole number.
  const maximumFractionDigits = Number.isFinite(maximumFractionDigitsProp) ? Math.min(20, Math.max(0, Math.trunc(maximumFractionDigitsProp))) : 2;
  const initial = (): UnitValue => defaultValue ?? { amount: null, unit: units[0] ?? "unit" };
  const [internal, setInternal] = React.useState<UnitValue>(initial);
  const current = value ?? internal;
  // The latest value, so an amount and a unit changed in the same tick (or a reset) compose on each other.
  const latest = React.useRef(current);
  React.useLayoutEffect(() => {
    latest.current = current;
  });
  // A form reset is in flight: the unit Select (Radix) resets itself to its first unit and reports it as
  // a change; that is not the person's choice, so it is ignored and our own reset below wins.
  const resetting = React.useRef(false);
  const groupRef = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const doc = groupRef.current?.ownerDocument;
    if (!doc) return;
    const mark = () => {
      resetting.current = true;
      queueMicrotask(() => {
        resetting.current = false;
      });
    };
    // Capturing on the document runs before any listener on the form itself.
    doc.addEventListener("reset", mark, true);
    return () => doc.removeEventListener("reset", mark, true);
  }, []);
  // NumberField is always controlled here, so it leaves resets to us: amount and unit go back to
  // defaultValue, with or without a name (the group is always there to find the form by).
  const resetRef = useFormReset(() => {
    if (value !== undefined) return;
    latest.current = initial();
    setInternal(latest.current);
  });
  const setGroupRef = React.useCallback(
    (node: HTMLDivElement | null) => {
      groupRef.current = node;
      resetRef(node);
    },
    [resetRef],
  );
  const set = (patch: Partial<UnitValue>) => {
    if (resetting.current) return;
    const next = { ...latest.current, ...patch };
    latest.current = next;
    if (value === undefined) setInternal(next);
    onValueChange?.(next);
  };
  const label = (u: string) => getUnitLabel(u, locale, unitDisplay);
  return (
    <ButtonGroup ref={setGroupRef} data-slot="unit-input" className={cn("w-full", groupClassName)}>
      <NumberField
        value={current.amount}
        onValueChange={(amount) => set({ amount })}
        locale={locale}
        disabled={disabled}
        readOnly={readOnly}
        step={step}
        snapToStep={snapToStep ?? step !== undefined}
        size={size}
        formatOptions={{ maximumFractionDigits }}
        groupClassName="flex-1 rounded-e-none"
        name={name}
        {...props}
      />
      {/* The amount posts under name (NumberField), the unit beside it, as CurrencyInput does. */}
      {name && <input type="hidden" name={`${name}.unit`} value={current.unit} disabled={disabled} data-kairos-aux="" />}
      {units.length > 1 ? (
        <Select value={current.unit} onValueChange={(unit) => set({ unit })} disabled={disabled || readOnly}>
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
