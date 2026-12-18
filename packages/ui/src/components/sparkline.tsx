"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { chartTones, useChartFormatter, type ChartFormat, type ChartTone, type ChartValueFormatter } from "../lib/chart-core.tsx";

export interface SparklineProps extends Omit<React.ComponentProps<"span">, "children"> {
  /** Numbers, or objects with `dataKey`. Oldest first. */
  data: readonly number[] | readonly Record<string, unknown>[];
  /** Field to read when `data` holds objects. */
  dataKey?: string;
  /** "line" (default), "area" (line with a flat wash) or "bar". */
  variant?: "line" | "area" | "bar";
  /** Token tone. Default "pine". */
  tone?: ChartTone;
  /** Mark the latest point (or bar) in the highlight tone: only when this figure needs a person. */
  highlight?: boolean;
  /** What the line is, read with the generated summary: "Spend, last 14 days". */
  label?: string;
  /** Hide it from assistive tech when the value beside it already says everything. */
  decorative?: boolean;
  valueFormatter?: ChartValueFormatter;
  format?: ChartFormat;
  /** A dashed reference level (a target, yesterday's value). */
  reference?: number;
}

/**
 * A tiny chart with no axes for tables, stat tiles and lists: it shows the
 * shape, the number beside it shows the size. Its accessible name is a
 * summary of the values (first, last, high, low).
 */
export function Sparkline({
  data,
  dataKey,
  variant = "line",
  tone = "pine",
  highlight = false,
  label,
  decorative = false,
  valueFormatter,
  format,
  reference,
  className,
  ...props
}: SparklineProps) {
  const fmt = useChartFormatter(valueFormatter, format);
  const raw = React.useMemo(
    () =>
      (data as readonly unknown[]).map((d) => {
        const v = typeof d === "number" ? d : (d as Record<string, unknown> | null)?.[dataKey ?? "value"];
        // A gap (null, undefined, "") is no value, not a zero.
        return v === null || v === undefined || v === "" ? Number.NaN : Number(v);
      }),
    [data, dataKey],
  );
  // The drawing keeps every point (a gap sits at 0); the spoken summary only uses real readings.
  const values = React.useMemo(() => raw.map((v) => (Number.isFinite(v) ? v : 0)), [raw]);
  const known = React.useMemo(() => raw.filter((v) => Number.isFinite(v)), [raw]);
  const w = 100;
  const h = 28;
  const pad = 2;
  const lo = Math.min(...values, ...(reference != null ? [reference] : []), variant === "bar" ? 0 : Infinity);
  const hi = Math.max(...values, ...(reference != null ? [reference] : []), variant === "bar" ? 0 : -Infinity);
  const span = hi - lo || 1;
  const yOf = (v: number) => h - pad - ((v - lo) / span) * (h - pad * 2);
  const xOf = (i: number) => (values.length > 1 ? (i / (values.length - 1)) * w : w / 2);
  const color = chartTones[tone];
  const lastColor = highlight ? chartTones.highlight : color;

  const summary = React.useMemo(() => {
    if (!known.length) return `${label ?? "Trend"}: no data`;
    const first = known[0]!;
    const last = known[known.length - 1]!;
    const change = last > first ? "up" : last < first ? "down" : "flat";
    return `${label ?? "Trend"}: ${known.length} points, ${change} from ${fmt(first)} to ${fmt(last)}, high ${fmt(Math.max(...known))}, low ${fmt(Math.min(...known))}`;
  }, [known, label, fmt]);

  const line = values.map((v, i) => `${i ? "L" : "M"}${xOf(i).toFixed(2)} ${yOf(v).toFixed(2)}`).join(" ");
  const last = values.length ? { x: xOf(values.length - 1), y: yOf(values[values.length - 1]!) } : null;
  const zero = yOf(Math.max(lo, Math.min(hi, 0)));
  const barW = values.length ? w / values.length : w;

  return (
    <span
      data-slot="sparkline"
      data-variant={variant}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : summary}
      aria-hidden={decorative || undefined}
      className={cn("relative block h-7 w-full min-w-12", className)}
      {...props}
    >
      <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden="true" className="size-full overflow-visible">
        {reference != null ? (
          <line x1={0} x2={w} y1={yOf(reference)} y2={yOf(reference)} stroke="var(--color-muted-foreground)" strokeWidth={1} strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
        ) : null}
        {variant === "bar"
          ? values.map((v, i) => {
              const y0 = Math.min(yOf(v), zero);
              const hh = Math.max(0.75, Math.abs(yOf(v) - zero));
              return (
                <rect
                  key={i}
                  data-slot="sparkline-bar"
                  x={i * barW + barW * 0.15}
                  y={y0}
                  width={barW * 0.7}
                  height={hh}
                  rx={0.6}
                  fill={i === values.length - 1 ? lastColor : color}
                  fillOpacity={i === values.length - 1 || !highlight ? 1 : 0.55}
                />
              );
            })
          : null}
        {variant === "area" && values.length > 1 ? <path d={`${line} L${w} ${h} L0 ${h} Z`} fill={color} fillOpacity={0.14} /> : null}
        {variant !== "bar" && values.length > 0 ? (
          <path d={line} fill="none" stroke={color} strokeWidth={1.5} vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
        ) : null}
      </svg>
      {variant !== "bar" && last ? (
        // HTML so the end point stays round however the line is stretched.
        <span
          data-slot="sparkline-point"
          aria-hidden="true"
          className="absolute size-1.5 -translate-1/2 rounded-full bg-(--point) ring-2 ring-(--chart-surface,var(--color-card))"
          style={{ left: `${(last.x / w) * 100}%`, top: `${(last.y / h) * 100}%`, "--point": lastColor } as React.CSSProperties}
        />
      ) : null}
    </span>
  );
}
