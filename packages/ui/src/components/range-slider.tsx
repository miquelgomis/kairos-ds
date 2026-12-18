"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { useLocale } from "./locale-provider.tsx";
import { NumberField } from "./number-field.tsx";
import { Slider, type SliderProps } from "./slider.tsx";

export interface RangeSliderProps extends Omit<SliderProps, "value" | "defaultValue" | "onValueChange" | "onValueCommit"> {
  /** [low, high]. */
  value?: [number, number];
  defaultValue?: [number, number];
  /** While dragging or typing. */
  onValueChange?: (value: [number, number]) => void;
  /** When a drag, key press or typed value is committed. */
  onValueCommit?: (value: [number, number]) => void;
  /** Smallest gap between low and high, in value units. Default 0. */
  minDistance?: number;
  /** Show paired number inputs that stay in sync with the thumbs. Default true. */
  inputs?: boolean;
  /** Accessible names of the inputs and thumbs. */
  lowLabel?: string;
  highLabel?: string;
  /** Class for the slider row (className goes to the wrapper). */
  sliderClassName?: string;
}

/**
 * A low–high range with two thumbs and two typed inputs that stay in sync.
 * Supports a minimum distance, a log scale, a distribution histogram and
 * Intl formatting from the locale.
 */
export function RangeSlider({
  value,
  defaultValue,
  onValueChange,
  onValueCommit,
  min = 0,
  max = 100,
  step = 1,
  minDistance = 0,
  inputs = true,
  lowLabel = "Minimum",
  highLabel = "Maximum",
  formatOptions,
  locale: localeProp,
  className,
  sliderClassName,
  disabled,
  ...props
}: RangeSliderProps) {
  const { locale } = useLocale(localeProp);
  const [internal, setInternal] = React.useState<[number, number]>(defaultValue ?? [min, max]);
  // NaN or ±Infinity is no bound to show, announce or submit: it sits at the nearest end (NaN at its own end).
  const raw = value ?? internal;
  const range: [number, number] =
    Number.isFinite(raw[0]) && Number.isFinite(raw[1])
      ? raw
      : [Number.isFinite(raw[0]) ? raw[0] : raw[0] === Infinity ? max : min, Number.isFinite(raw[1]) ? raw[1] : raw[1] === -Infinity ? min : max];
  const set = (next: [number, number], commit = false) => {
    if (value === undefined) setInternal(next);
    onValueChange?.(next);
    if (commit) onValueCommit?.(next);
  };
  const uid = React.useId();
  const steps = props.scale === "log" ? 0 : Math.ceil(minDistance / (step || 1));

  return (
    <div data-slot="range-slider" className={cn("grid gap-3", className)}>
      <Slider
        value={range}
        onValueChange={(v) => set([v[0] ?? min, v[1] ?? max])}
        onValueCommit={(v) => onValueCommit?.([v[0] ?? min, v[1] ?? max])}
        min={min}
        max={max}
        step={step}
        minStepsBetweenThumbs={steps}
        thumbLabels={[lowLabel, highLabel]}
        formatOptions={formatOptions}
        locale={locale}
        disabled={disabled}
        className={sliderClassName}
        {...props}
      />
      {inputs && (
        <div data-slot="range-slider-inputs" className="flex items-center gap-2">
          <NumberField
            id={`${uid}-low`}
            aria-label={lowLabel}
            value={range[0]}
            min={min}
            max={range[1] - minDistance}
            step={step}
            stepper={false}
            formatOptions={formatOptions}
            locale={locale}
            disabled={disabled}
            size="sm"
            onValueChange={(v) => set([v ?? min, range[1]], true)}
          />
          <span aria-hidden="true" className="text-muted-foreground">
            –
          </span>
          <NumberField
            id={`${uid}-high`}
            aria-label={highLabel}
            value={range[1]}
            min={range[0] + minDistance}
            max={max}
            step={step}
            stepper={false}
            formatOptions={formatOptions}
            locale={locale}
            disabled={disabled}
            size="sm"
            onValueChange={(v) => set([range[0], v ?? max], true)}
          />
        </div>
      )}
    </div>
  );
}
