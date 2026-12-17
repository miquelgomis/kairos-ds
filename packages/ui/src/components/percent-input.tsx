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
  /** Digits after the decimal separator. Default 0. Without `step`, typed values keep these digits (12.34% stays 12.34%); the arrows move by 1%. */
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
  fractionDigits: fractionDigitsProp = 0,
  min,
  max,
  step,
  snapToStep,
  name,
  ref,
  ...props
}: PercentInputProps) {
  // Intl throws on negative or huge digit counts: keep it to a sane whole number.
  const fractionDigits = Number.isFinite(fractionDigitsProp) ? Math.min(20, Math.max(0, Math.trunc(fractionDigitsProp))) : 0;
  const scale = valueMode === "percent" ? 100 : 1;
  const toRatio = (v: number | null | undefined) => (v === null || v === undefined ? v : v / scale);
  const fromRatio = (v: number | null) => (v === null ? null : Number((v * scale).toFixed(fractionDigits + 4)));
  // The form gets the value in valueMode's scale (25 in "percent"), not NumberField's ratio.
  const [posted, setPosted] = React.useState<number | null>(defaultValue ?? null);
  const current = value !== undefined ? value : posted;
  // In "percent" mode the field's value lives here (NumberField is controlled), so a form reset brings it
  // back to defaultValue, shown and posted. The input is always there to find the form by, name or not.
  const resetRef = useFormReset(() => setPosted(defaultValue ?? null));
  const setRef = React.useCallback(
    (node: HTMLInputElement | null) => {
      resetRef(node);
      if (typeof ref === "function") ref(node);
      else if (ref) (ref as React.RefObject<HTMLInputElement | null>).current = node;
    },
    [resetRef, ref],
  );
  // Without a step, typed values keep the digits fractionDigits shows instead of snapping to whole percents.
  return (
    <>
    <NumberField
      ref={setRef}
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
      snapToStep={snapToStep ?? step !== undefined}
      formatOptions={{ style: "percent", minimumFractionDigits: fractionDigits, maximumFractionDigits: fractionDigits }}
      {...props}
    />
    {name && scale !== 1 && <input type="hidden" name={name} value={current ?? ""} disabled={props.disabled} />}
    </>
  );
}
