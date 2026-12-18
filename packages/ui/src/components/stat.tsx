import * as React from "react";
import { cn } from "../lib/cn.ts";
import { ArrowDownIcon, ArrowUpIcon } from "../lib/icons.tsx";

/** One key figure: a label, a value, how it moved and, optionally, its recent shape. */
export function Stat({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="stat" className={cn("grid content-start gap-1.5", className)} {...props} />;
}

/** The figure's name. Put an icon (any source) before the text; it is sized to the label. */
export function StatLabel({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="stat-label"
      className={cn(
        "flex items-center gap-1.5 text-label text-muted-foreground",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-4 [&_img]:size-4",
        className,
      )}
      {...props}
    />
  );
}

/** An optional icon tile above or beside the figure. Decorative: give it no text. */
export function StatIcon({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="stat-icon"
      aria-hidden="true"
      className={cn(
        "grid size-10 place-content-center overflow-hidden rounded-xl bg-raised text-foreground",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5 [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-5 [&>img]:size-full [&>img]:object-cover",
        className,
      )}
      {...props}
    />
  );
}

export function StatValue({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="stat-value" className={cn("font-display text-heading-2 tabular-nums text-foreground", className)} {...props} />;
}

export interface StatDeltaProps extends Omit<React.ComponentProps<"span">, "children"> {
  /** Signed change, e.g. 0.12 for +12% or -340 for −340. */
  value: number;
  /** How to print the magnitude. Default: as a percentage of a fraction. */
  format?: (abs: number) => string;
  /** Whether going up is good news. Cost and latency: false. Default true. */
  upIsGood?: boolean;
  /** The comparison, read with the delta: "vs last week". */
  period?: string;
  /** BCP 47 locale of the default percent format. Server-safe, so pass it: LocaleProvider does not reach here. Default "en". */
  locale?: string;
  /** Screen-reader direction words, for translation. */
  labels?: Partial<StatDeltaLabels>;
}

export interface StatDeltaLabels {
  /** Read before the magnitude by screen readers. */
  up: string;
  down: string;
  flat: string;
  /** Read when the value is NaN or Infinity. */
  noData: string;
}

export const defaultStatDeltaLabels: StatDeltaLabels = { up: "Up", down: "Down", flat: "No change", noData: "No data" };

const percentIn = (locale: string) => (n: number) => `${new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(n * 100)}%`;

/**
 * The change since a previous period. Direction is carried by the arrow and
 * the words read to screen readers; colour only says whether it is good news.
 */
export function StatDelta({ value, locale = "en", format = percentIn(locale), upIsGood = true, period, labels: labelsProp, className, ...props }: StatDeltaProps) {
  const labels = { ...defaultStatDeltaLabels, ...labelsProp };
  // NaN or Infinity is no figure at all: say "No data", never "No change ±0" or "Up ∞%".
  if (!Number.isFinite(value)) {
    return (
      <span data-slot="stat-delta" data-direction="none" data-trend="neutral" className={cn("inline-flex items-center gap-1 text-caption font-semibold text-muted-foreground", className)} {...props}>
        <span className="sr-only">{labels.noData}</span>
        <span aria-hidden="true">—</span>
      </span>
    );
  }
  const direction = value > 0 ? "up" : value < 0 ? "down" : "flat";
  const good = direction === "flat" ? undefined : (direction === "up") === upIsGood;
  const Icon = direction === "up" ? ArrowUpIcon : direction === "down" ? ArrowDownIcon : null;
  const magnitude = format(Math.abs(value));
  return (
    <span
      data-slot="stat-delta"
      data-direction={direction}
      data-trend={good === undefined ? "neutral" : good ? "good" : "bad"}
      className={cn(
        "inline-flex items-center gap-1 text-caption font-semibold tabular-nums",
        good === true && "text-success",
        good === false && "text-destructive",
        good === undefined && "text-muted-foreground",
        className,
      )}
      {...props}
    >
      {Icon ? <Icon className="size-3" /> : null}
      <span className="sr-only">{direction === "flat" ? labels.flat : direction === "up" ? labels.up : labels.down} </span>
      {direction === "flat" ? <span aria-hidden="true">±0</span> : magnitude}
      {period ? <span className="font-medium text-muted-foreground"> {period}</span> : null}
    </span>
  );
}

export function StatDescription({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="stat-description" className={cn("text-body-sm text-pretty text-muted-foreground", className)} {...props} />;
}

export interface StatSparklineProps extends Omit<React.ComponentProps<"span">, "children"> {
  data: readonly number[];
  /** Mark the latest point in pink: use only when this figure needs a person to act. */
  highlight?: boolean;
  /** Text alternative. Without it the sparkline is decorative. */
  label?: string;
}

/** A tiny line of recent values. No axes: it shows shape, the value above shows size. */
export function StatSparkline({ data, highlight = false, label, className, ...props }: StatSparklineProps) {
  const w = 100;
  const h = 28;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = max - min || 1;
  const points = data.map((v, i) => [data.length > 1 ? (i / (data.length - 1)) * w : w / 2, h - 2 - ((v - min) / span) * (h - 4)] as const);
  const d = points.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(2)} ${y.toFixed(2)}`).join(" ");
  const last = points[points.length - 1];
  return (
    <span
      data-slot="stat-sparkline"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn("relative block h-7 w-full text-chart-2", className)}
      {...props}
    >
      <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden="true" className="size-full overflow-visible">
        {data.length > 0 ? (
          <path d={d} fill="none" stroke="currentColor" strokeWidth={1.5} vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
        ) : null}
      </svg>
      {last ? (
        // The end point is HTML so it stays round however the line is stretched.
        <span
          data-slot="stat-sparkline-point"
          className={cn("absolute size-2 -translate-1/2 rounded-full ring-2 ring-card", highlight ? "bg-primary" : "bg-current")}
          style={{ left: `${(last[0] / w) * 100}%`, top: `${(last[1] / h) * 100}%` }}
        />
      ) : null}
    </span>
  );
}
