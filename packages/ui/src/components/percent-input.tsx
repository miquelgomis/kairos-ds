"use client";

import * as React from "react";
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
  ...props
}: PercentInputProps) {
  const scale = valueMode === "percent" ? 100 : 1;
  const toRatio = (v: number | null | undefined) => (v === null || v === undefined ? v : v / scale);
  return (
    <NumberField
      value={toRatio(value)}
      defaultValue={toRatio(defaultValue) ?? null}
      onValueChange={(v) => onValueChange?.(v === null ? null : Number((v * scale).toFixed(fractionDigits + 4)))}
      min={(min ?? 0) / scale}
      max={(max ?? (valueMode === "percent" ? 100 : 1)) / scale}
      step={(step ?? (valueMode === "percent" ? 1 : 0.01)) / scale}
      formatOptions={{ style: "percent", minimumFractionDigits: fractionDigits, maximumFractionDigits: fractionDigits }}
      {...props}
    />
  );
}
