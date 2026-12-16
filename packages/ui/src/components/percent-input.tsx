"use client";

import * as React from "react";
import { useFormReset } from "../lib/form-reset.ts";
import { NumberField, type NumberFieldProps } from "./number-field.tsx";

export interface PercentInputProps extends Omit<NumberFieldProps, "formatOptions" | "value" | "defaultValue" | "onValueChange"> {
  value?: number | null;
  defaultValue?: number | null;
  onValueChange?: (value: number | null) => void;
  /** "ratio" (default): 0.25 means 25%. "percent": 25 means 25%. */
  valueMode?: "ratio" | "percent";
  /** Digits after the decimal separator. Default 0. */
  fractionDigits?: number;
}

/**
 * A percentage with a stepper, printed the locale's way ("25%", "25 %",
 * "٢٥٪"). Typing "25" or "25%" both mean 25%. Bounds default to 0–100%.
 */
export function PercentInput({
  value,
  defaultValue,
  onValueChange,
  valueMode = "ratio",
  fractionDigits = 0,
  min,
  max,
  step,
  name,
  ...props
}: PercentInputProps) {
  const scale = valueMode === "percent" ? 100 : 1;
  const toRatio = (v: number | null | undefined) => (v === null || v === undefined ? v : v / scale);
  const fromRatio = (v: number | null) => (v === null ? null : Number((v * scale).toFixed(fractionDigits + 4)));
  // The form gets the value in valueMode's scale (25 in "percent"), not NumberField's ratio.
  const [posted, setPosted] = React.useState<number | null>(defaultValue ?? null);
  const current = value !== undefined ? value : posted;
  // In "percent" mode the field's value lives here (NumberField has no name to reset by): a form reset
  // brings it back to defaultValue, shown and posted.
  const resetRef = useFormReset(() => setPosted(defaultValue ?? null));
  return (
    <>
    <NumberField
      value={scale === 1 ? toRatio(value) : toRatio(current)}
      defaultValue={toRatio(defaultValue) ?? null}
      onValueChange={(v) => {
        setPosted(fromRatio(v));
        onValueChange?.(fromRatio(v));
      }}
      name={scale === 1 ? name : undefined}
      min={(min ?? 0) / scale}
      max={(max ?? (valueMode === "percent" ? 100 : 1)) / scale}
      step={(step ?? (valueMode === "percent" ? 1 : 0.01)) / scale}
      formatOptions={{ style: "percent", minimumFractionDigits: fractionDigits, maximumFractionDigits: fractionDigits }}
      {...props}
    />
    {name && scale !== 1 && <input ref={resetRef} type="hidden" name={name} value={current ?? ""} disabled={props.disabled} />}
    </>
  );
}
