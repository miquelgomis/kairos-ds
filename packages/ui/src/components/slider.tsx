"use client";

import * as React from "react";
import { Slider as SliderPrimitive } from "radix-ui";
import { cn } from "../lib/cn.ts";
import { formatNumber } from "../lib/format.ts";
import { omit } from "../lib/omit.ts";
import { useFieldControl, useLabelledBy } from "./field.tsx";
import { useLocale } from "./locale-provider.tsx";

export interface SliderProps extends Omit<React.ComponentProps<typeof SliderPrimitive.Root>, "value" | "defaultValue" | "onValueChange" | "onValueCommit"> {
  /** One number per thumb: one for a value, two for a range, more for several handles. */
  value?: number[];
  defaultValue?: number[];
  onValueChange?: (value: number[]) => void;
  /** Called when a drag or key press ends: the moment to fetch or save. */
  onValueCommit?: (value: number[]) => void;
  /**
   * Draws a ruler beside the track: a number is the distance between ticks
   * (on a log scale, any number gives 1-2-5 decades), an array lists the
   * exact values to mark.
   */
  ticks?: number | readonly number[];
  /**
   * Which ticks carry a printed value: `true` for the two ends (the default
   * when `ticks` is set), a number for every n units, an array for exact
   * values, `false` for none.
   */
  tickLabels?: boolean | number | readonly number[];
  /** "log" spreads wide ranges evenly by order of magnitude (1 → 10 → 100 → 1000). min must be > 0. */
  scale?: "linear" | "log";
  /**
   * Counts per equal-width bucket, drawn as bars behind the track: the
   * shape of the data a range filters (prices, durations). Bars inside the
   * selection are inked.
   */
  distribution?: readonly number[];
  /** Intl options for printing values (currency, percent, units). Ignored when formatValue is set. */
  formatOptions?: Intl.NumberFormatOptions;
  /** Prints values in the thumb label, the ruler and aria-valuetext. Default: Intl in the provider's locale. */
  formatValue?: (value: number) => string;
  /** When the value floats over the thumb: on hover and focus, always, or never. */
  showValue?: "auto" | "always" | "never";
  /** Accessible names of each thumb. Default "minimum", "maximum" for a range. */
  thumbLabels?: readonly string[];
  /** BCP 47 locale for the default formatting. Default: the nearest LocaleProvider. */
  locale?: string;
}

const RESOLUTION = 1000;

function round(n: number) {
  return Number(n.toFixed(10));
}

function niceRound(n: number) {
  if (n === 0) return 0;
  const magnitude = 10 ** (Math.floor(Math.log10(Math.abs(n))) - 1);
  return round(Math.round(n / magnitude) * magnitude);
}

function linearTicks(spec: number | readonly number[] | boolean | undefined, min: number, max: number): number[] {
  if (spec === undefined || spec === false) return [];
  if (spec === true) return [min, max];
  if (typeof spec === "number") {
    if (!(spec > 0)) return [];
    const count = Math.min(200, Math.floor((max - min) / spec + 1e-9));
    const out: number[] = [];
    for (let i = 0; i <= count; i++) out.push(round(min + i * spec));
    if (out[out.length - 1] !== max) out.push(max);
    return out;
  }
  return spec.filter((v) => v >= min && v <= max);
}

function logTicks(min: number, max: number, majorOnly: boolean): number[] {
  const out = new Set<number>([min, max]);
  for (let e = Math.floor(Math.log10(min)); e <= Math.ceil(Math.log10(max)); e++) {
    for (const m of majorOnly ? [1] : [1, 2, 5]) {
      const v = round(m * 10 ** e);
      if (v >= min && v <= max) out.add(v);
    }
  }
  return [...out].sort((a, b) => a - b);
}

/**
 * Values on a scale: one, a range, or several handles. The ruler of ticks is
 * Kairos's measuring motif: ticks inside the selection are strong, the rest
 * stay quiet. Linear or logarithmic, with an optional distribution.
 */
export function Slider({
  className,
  value: valueProp,
  defaultValue: defaultValueProp,
  onValueChange,
  onValueCommit,
  min = 0,
  max = 100,
  step = 1,
  scale = "linear",
  ticks,
  tickLabels,
  distribution,
  formatOptions,
  formatValue: formatProp,
  showValue = "auto",
  thumbLabels,
  orientation = "horizontal",
  locale: localeProp,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  ...props
}: SliderProps) {
  const { locale, dir } = useLocale(localeProp);
  // NaN or ±Infinity is no position to draw, announce or submit: it sits at the nearest end (NaN at min).
  const finite = (list: number[] | undefined) =>
    list && list.some((v) => !Number.isFinite(v)) ? list.map((v) => (Number.isFinite(v) ? v : v === Infinity ? max : min)) : list;
  const value = finite(valueProp);
  const defaultValue = finite(defaultValueProp);
  const formatValue = formatProp ?? ((n: number) => formatNumber(n, locale, formatOptions));
  const field = useFieldControl(props);
  // id, description and invalid state are placed from `field`, so they never reach the wrapper raw.
  // The form gets the real values (Radix's own inputs would post log positions), and none at all when disabled.
  const rootProps = omit(props, ["id", "aria-describedby", "aria-invalid", "name", "form"]);
  const labelId = useLabelledBy(field.id, !ariaLabel && !ariaLabelledBy);
  const labelledBy = ariaLabelledBy ?? labelId;

  const log = scale === "log" && min > 0 && max > min;
  const toPos = (v: number) =>
    log ? Math.round((Math.log(Math.max(min, Math.min(max, v)) / min) / Math.log(max / min)) * RESOLUTION) : v;
  const toVal = (p: number) => {
    if (!log) return p;
    if (p <= 0) return min;
    if (p >= RESOLUTION) return max;
    const raw = min * (max / min) ** (p / RESOLUTION);
    return Math.min(max, Math.max(min, step && step !== 1 ? round(Math.round(raw / step) * step) : niceRound(raw)));
  };

  const [internal, setInternal] = React.useState<number[]>(() => [...(defaultValue ?? [min])]);
  const current = value ?? internal;
  const count = current.length;
  const range = count > 1;
  const lo = range ? Math.min(...current) : min;
  const hi = range ? Math.max(...current) : (current[0] ?? min);

  const horizontal = orientation === "horizontal";
  const tickValues = log
    ? ticks !== undefined
      ? Array.isArray(ticks)
        ? (ticks as number[]).filter((v) => v >= min && v <= max)
        : logTicks(min, max, false)
      : []
    : linearTicks(ticks, min, max);
  const labelSpec = tickLabels ?? (ticks !== undefined);
  const labelValues = new Set(
    log && labelSpec !== false && !Array.isArray(labelSpec) ? (labelSpec === true ? [min, max] : logTicks(min, max, true)) : linearTicks(labelSpec as never, min, max),
  );
  const pct = (v: number) => (log ? (toPos(v) / RESOLUTION) * 100 : max > min ? ((v - min) / (max - min)) * 100 : 0);
  const thumbNameId = React.useId();
  const names = thumbLabels ?? (count === 2 ? ["minimum", "maximum"] : count > 2 ? current.map((_, i) => `handle ${i + 1} of ${count}`) : []);
  const bars = distribution && distribution.length > 0 && horizontal ? distribution : undefined;
  const peak = bars ? Math.max(1, ...bars) : 1;

  return (
    <SliderPrimitive.Root
      data-slot="slider"
      data-range={range || undefined}
      data-scale={log ? "log" : "linear"}
      value={value ? value.map(toPos) : undefined}
      defaultValue={defaultValue ? defaultValue.map(toPos) : undefined}
      onValueChange={(next) => {
        const real = next.map(toVal);
        setInternal(real);
        onValueChange?.(real);
      }}
      onValueCommit={(next) => onValueCommit?.(next.map(toVal))}
      min={log ? 0 : min}
      max={log ? RESOLUTION : max}
      step={log ? RESOLUTION / 100 : step}
      orientation={orientation}
      dir={dir}
      className={cn(
        "relative flex touch-none items-center select-none data-disabled:opacity-50",
        "data-[orientation=horizontal]:h-5 data-[orientation=horizontal]:w-full",
        "data-[orientation=vertical]:h-full data-[orientation=vertical]:min-h-40 data-[orientation=vertical]:w-5 data-[orientation=vertical]:flex-col",
        horizontal && tickValues.length > 0 && (labelValues.size > 0 ? "mb-6" : "mb-2.5"),
        !horizontal && tickValues.length > 0 && (labelValues.size > 0 ? "me-12" : "me-3"),
        horizontal && bars && "mt-10",
        showValue === "always" && horizontal && !bars && "mt-6",
        className,
      )}
      {...rootProps}
    >
      {bars && (
        <span data-slot="slider-distribution" aria-hidden="true" className="pointer-events-none absolute inset-x-1 bottom-full mb-1 flex h-8 items-end gap-px">
          {bars.map((n, i) => {
            const start = log ? toVal((i / bars.length) * RESOLUTION) : min + ((max - min) * i) / bars.length;
            const end = log ? toVal(((i + 1) / bars.length) * RESOLUTION) : min + ((max - min) * (i + 1)) / bars.length;
            const inside = end > lo && start < hi;
            return (
              <span
                key={i}
                data-state={inside ? "active" : "inactive"}
                className={cn("flex-1 rounded-t-xs transition-colors motion-hover", inside ? "bg-foreground/55" : "bg-foreground/15")}
                style={{ height: `${Math.max(n > 0 ? 6 : 0, (n / peak) * 100)}%` }}
              />
            );
          })}
        </span>
      )}

      <SliderPrimitive.Track
        data-slot="slider-track"
        className={cn(
          "relative grow overflow-hidden rounded-full bg-foreground/15",
          "data-[orientation=horizontal]:h-1.5 data-[orientation=horizontal]:w-full",
          "data-[orientation=vertical]:h-full data-[orientation=vertical]:w-1.5",
        )}
      >
        <SliderPrimitive.Range
          data-slot="slider-range"
          className="absolute rounded-full bg-primary data-[orientation=horizontal]:h-full data-[orientation=vertical]:w-full"
        />
      </SliderPrimitive.Track>

      {tickValues.length > 0 && (
        <span
          data-slot="slider-ruler"
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute",
            horizontal ? "inset-x-1 top-full mt-0.5 h-2" : "inset-y-1 start-full ms-0.5 w-2",
          )}
        >
          {tickValues.map((v) => {
            const labelled = labelValues.has(v);
            const inside = v >= lo && v <= hi;
            return (
              <span
                key={v}
                data-slot="slider-tick"
                data-state={inside ? "active" : "inactive"}
                data-labelled={labelled || undefined}
                className={cn(
                  "absolute flex items-center",
                  horizontal ? "top-0 -translate-x-1/2 flex-col rtl:translate-x-1/2" : "start-0 translate-y-1/2 flex-row",
                )}
                style={horizontal ? { insetInlineStart: `${pct(v)}%` } : { bottom: `${pct(v)}%` }}
              >
                <span
                  className={cn(
                    "transition-colors motion-hover",
                    horizontal ? (labelled ? "h-2 w-px" : "h-1 w-px") : labelled ? "h-px w-2" : "h-px w-1",
                    inside ? "bg-foreground/60" : "bg-foreground/25",
                  )}
                />
                {labelled && (
                  <span
                    className={cn(
                      "text-caption whitespace-nowrap text-muted-foreground tabular-nums",
                      horizontal ? "mt-0.5" : "ms-1",
                    )}
                  >
                    {formatValue(v)}
                  </span>
                )}
              </span>
            );
          })}
        </span>
      )}

      {current.map((v, index) => {
        const thumbName = names[index];
        return (
          <SliderPrimitive.Thumb
            key={index}
            data-slot="slider-thumb"
            id={index === 0 ? field.id : undefined}
            aria-label={labelledBy ? undefined : ariaLabel ? [ariaLabel, thumbName].filter(Boolean).join(", ") : thumbName}
            aria-labelledby={labelledBy ? [labelledBy, thumbName && `${thumbNameId}-${index}`].filter(Boolean).join(" ") : undefined}
            aria-describedby={field["aria-describedby"]}
            aria-invalid={field["aria-invalid"]}
            aria-valuemin={min}
            aria-valuemax={max}
            aria-valuenow={v}
            aria-valuetext={formatValue(v)}
            className={cn(
              "group/thumb relative block size-5 shrink-0 cursor-grab rounded-full border-2 border-primary bg-card shadow-sm active:cursor-grabbing",
              "transition-[scale,border-width] motion-release hover:scale-110 active:scale-115 active:border-[6px]",
              "before:absolute before:-inset-2.5 before:rounded-full before:content-['']",
              "focus-ring",
              "aria-invalid:border-destructive",
              "data-disabled:pointer-events-none",
            )}
          >
            {thumbName && (
              <span id={`${thumbNameId}-${index}`} hidden>
                {thumbName}
              </span>
            )}
            {showValue !== "never" && (
              <span
                data-slot="slider-value"
                aria-hidden="true"
                className={cn(
                  "pointer-events-none absolute rounded-full bg-ink px-2 py-0.5",
                  "text-caption font-semibold whitespace-nowrap text-ink-foreground tabular-nums",
                  "transition-opacity motion-hover",
                  horizontal ? "bottom-full left-1/2 mb-2 -translate-x-1/2" : "end-full top-1/2 me-2 -translate-y-1/2",
                  showValue === "auto" && "opacity-0 group-hover/thumb:opacity-100 group-focus/thumb:opacity-100 group-active/thumb:opacity-100",
                )}
              >
                {formatValue(v)}
              </span>
            )}
          </SliderPrimitive.Thumb>
        );
      })}
      {props.name !== undefined &&
        current.map((v, index) => (
          <input
            key={index}
            type="hidden"
            name={count > 1 ? `${props.name}[]` : props.name}
            value={v}
            form={props.form}
            disabled={props.disabled}
            // Always holds a value, so it can't tell RepeaterField that a row is filled in.
            data-kairos-aux=""
          />
        ))}
    </SliderPrimitive.Root>
  );
}
