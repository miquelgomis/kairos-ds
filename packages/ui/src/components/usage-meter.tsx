import * as React from "react";
import { cn } from "../lib/cn.ts";

export interface UsageMeterProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** What is measured: "Context", "Budget". */
  label: string;
  value: number;
  max: number;
  /** How to print values, e.g. tokens as "48k" or money as "$1.20". */
  format?: (n: number) => string;
  /** Fraction (0–1) from which the meter warns. Default 0.8. */
  warnAt?: number;
  /** BCP 47 locale of the default compact format. Server-safe, so pass it: LocaleProvider does not reach here. Default "en". */
  locale?: string;
  /** Every string, for translation. */
  labels?: Partial<UsageMeterLabels>;
}

export interface UsageMeterLabels {
  /** The meter's spoken value: "48K of 200K". */
  value: (value: string, max: string) => string;
  warn: string;
  full: string;
}

export const defaultUsageMeterLabels: UsageMeterLabels = {
  value: (value, max) => `${value} of ${max}`,
  warn: ", nearly full",
  full: ", full",
};

const compactIn = (locale: string) => (n: number) => new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 }).format(n);

/** Consumption against a limit: context window, token budget, spend. */
export function UsageMeter({ label, value, max, locale = "en", format = compactIn(locale), warnAt = 0.8, labels: labelsProp, className, ...props }: UsageMeterProps) {
  const labels = { ...defaultUsageMeterLabels, ...labelsProp };
  // A value or limit that is not a number shows as a dash and never reaches the meter's ARIA as NaN.
  const known = (n: number) => Number.isFinite(n);
  const show = (n: number) => (known(n) ? format(n) : "–");
  const ceiling = known(max) ? Math.max(0, max) : 0;
  const now = known(value) ? Math.min(Math.max(value, 0), ceiling) : 0;
  const ratio = known(value) && ceiling > 0 ? Math.min(1, Math.max(0, value / ceiling)) : 0;
  const level = ratio >= 1 ? "full" : ratio >= warnAt ? "warn" : "ok";
  const id = React.useId();
  return (
    <div data-slot="usage-meter" data-level={level} className={cn("grid gap-1.5", className)} {...props}>
      <div className="flex items-baseline justify-between gap-3">
        <span id={id} className="text-label">{label}</span>
        <span className={cn("font-mono text-caption tabular-nums text-foreground", level === "full" && "text-destructive")}>
          {show(value)} <span className="text-muted-foreground">/ {show(max)}</span>
        </span>
      </div>
      <div
        role="meter"
        aria-labelledby={id}
        aria-valuemin={0}
        aria-valuemax={ceiling}
        aria-valuenow={now}
        aria-valuetext={`${labels.value(show(value), show(max))}${level === "warn" ? labels.warn : level === "full" ? labels.full : ""}`}
        className="relative"
      >
        <div className="h-2.5 overflow-hidden rounded-full bg-foreground/15">
          <div
            data-slot="usage-meter-fill"
            className={cn(
              "h-full origin-left rounded-full animate-draw-x transition-[scale,background-color] motion-morph rtl:origin-right",
              level === "ok" && "bg-foreground",
              level === "warn" && "bg-warning",
              level === "full" && "bg-destructive",
            )}
            style={{ scale: `${ratio} 1` }}
          />
        </div>
        {/* a notch where it starts to warn */}
        {warnAt > 0 && warnAt < 1 ? (
          <div aria-hidden="true" className="absolute -top-1 -bottom-1 w-0.5 rounded-full bg-warning forced-colors:hidden" style={{ insetInlineStart: `${warnAt * 100}%` }} />
        ) : null}
      </div>
    </div>
  );
}
