"use client";

import * as React from "react";
import { Progress as ProgressPrimitive } from "radix-ui";
import { cn } from "../lib/cn.ts";
import { formatPercent } from "../lib/format.ts";
import { describeDuration, formatDuration } from "../lib/time.ts";
import { useLocale } from "./locale-provider.tsx";

export interface ProgressProps extends Omit<React.ComponentProps<typeof ProgressPrimitive.Root>, "children"> {
  /**
   * Work done, from 0 to `max`. Pass `null` only when the amount of work is
   * truly unknown: an indeterminate bar tells people nothing about when it ends.
   */
  value: number | null;
  /** Default 100. */
  max?: number;
  /** What is progressing: "Indexing repository". Also the accessible name. */
  label?: React.ReactNode;
  /** Estimated time remaining in ms. Shown as "About 2 min left". NaN, Infinity or negative shows no ETA. */
  eta?: number;
  /** Show the percentage next to the label. Default true when determinate. */
  showValue?: boolean;
  /** Override the printed value, e.g. "1,204 of 3,800 files". */
  valueText?: string;
  size?: "sm" | "md";
  /**
   * The bar's colour, for a value that is a grade rather than work in flight (a health or completeness score).
   * critical is the darkest red, for "very bad". default is ink, turning green when complete.
   */
  tone?: "default" | "success" | "warning" | "destructive" | "critical";
}

const toneClass: Record<NonNullable<ProgressProps["tone"]>, string> = {
  default: "bg-foreground data-[state=complete]:bg-success",
  success: "bg-success",
  warning: "bg-warning",
  destructive: "bg-destructive",
  critical: "bg-[color-mix(in_oklab,var(--color-destructive)_62%,var(--color-foreground))]",
};

const percent = (value: number, max: number) => Math.round((value / max) * 100);

/** Roughly, as a person would say it: precise ETAs are false precision. */
function roughEta(ms: number): string {
  if (ms < 10_000) return "A few seconds left";
  return `About ${formatDuration(ms).replace(/ \d+ s$/, "")} left`;
}

/**
 * How much of a known amount of work is done. Prefer it to a spinner whenever
 * the total is known; add an ETA when you can estimate one honestly.
 */
export function Progress({
  value: valueProp,
  max: maxProp = 100,
  label,
  eta: etaProp,
  showValue,
  valueText,
  size = "md",
  tone = "default",
  className,
  "aria-label": ariaLabel,
  ...props
}: ProgressProps) {
  const labelId = React.useId();
  // A max of 0 or NaN, or a value outside 0…max, would print NaN% or disagree with the bar: clamp both.
  const max = Number.isFinite(maxProp) && maxProp > 0 ? maxProp : 100;
  const value = valueProp === null ? null : Number.isFinite(valueProp) ? Math.min(max, Math.max(0, valueProp)) : 0;
  const indeterminate = value === null;
  // NaN, Infinity or a negative estimate is no estimate: no ETA, rather than "About NaN h left".
  const eta = typeof etaProp === "number" && Number.isFinite(etaProp) && etaProp >= 0 ? etaProp : undefined;
  const pct = value === null ? 0 : percent(value, max);
  const { locale } = useLocale();
  const printed = valueText ?? (indeterminate ? undefined : formatPercent(pct / 100, locale, { maximumFractionDigits: 0 }));
  const showPrinted = (showValue ?? !indeterminate) && printed !== undefined;
  const spoken = [printed, eta !== undefined ? `about ${describeDuration(eta)} left` : undefined].filter(Boolean).join(", ");
  const hasHeader = label != null || showPrinted || eta !== undefined;

  return (
    <div data-slot="progress-field" className={cn("grid gap-1.5", className)}>
      {hasHeader ? (
        <div className="flex items-baseline justify-between gap-3">
          {label != null ? (
            <span id={labelId} data-slot="progress-label" className="min-w-0 truncate text-label text-foreground">
              {label}
            </span>
          ) : (
            <span />
          )}
          <span data-slot="progress-value" aria-hidden="true" className="flex shrink-0 gap-2 text-caption tabular-nums text-muted-foreground">
            {showPrinted ? <span className="font-semibold text-foreground">{printed}</span> : null}
            {eta !== undefined ? <span>{roughEta(eta)}</span> : null}
          </span>
        </div>
      ) : null}
      <ProgressPrimitive.Root
        data-slot="progress"
        data-size={size}
        data-tone={tone}
        value={value}
        max={max}
        aria-labelledby={label != null && !ariaLabel ? labelId : undefined}
        aria-label={ariaLabel}
        aria-valuetext={spoken || undefined}
        getValueLabel={() => spoken}
        className={cn("relative w-full overflow-hidden rounded-full bg-foreground/15", size === "sm" ? "h-1.5" : "h-2")}
        {...props}
      >
        <ProgressPrimitive.Indicator
          data-slot="progress-indicator"
          className={cn(
            "h-full rounded-full rtl:origin-right",
            toneClass[tone] ?? toneClass.default,
            indeterminate ? "w-1/3 animate-progress" : "w-full origin-left transition-[scale,background-color] motion-layout",
          )}
          style={indeterminate ? undefined : { scale: `${pct / 100} 1` }}
        />
      </ProgressPrimitive.Root>
    </div>
  );
}
