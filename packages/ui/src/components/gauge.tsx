"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { CircleCheckIcon, OctagonAlertIcon, TriangleAlertIcon } from "../lib/icons.tsx";
import { chartTones, useChartFormatter, type ChartFormat, type ChartValueFormatter } from "../lib/chart-core.tsx";

export type GaugeStatus = "good" | "warning" | "critical";

export interface GaugeThreshold {
  /** The band starts at this value and runs to the next threshold (or the maximum). */
  from: number;
  status: GaugeStatus;
  /** Words read with the status: "Over budget". Default: the status in words. */
  label?: string;
}

export interface GaugeProps extends Omit<React.ComponentProps<"div">, "children"> {
  value: number;
  min?: number;
  max?: number;
  /** What it measures, shown under the figure and read first: "CPU", "Monthly budget". */
  label: string;
  /**
   * Bands from `min` to `max`. The value's band colours the arc and prints
   * its status with an icon, so the state never rests on colour alone.
   */
  thresholds?: readonly GaugeThreshold[];
  valueFormatter?: ChartValueFormatter;
  format?: ChartFormat;
  /** Print the minimum and maximum at the ends. Default true. */
  showRange?: boolean;
  size?: "sm" | "md" | "lg";
  /** Words for translation. `noData` is shown when `value` is NaN or Infinity. */
  labels?: Partial<GaugeLabels>;
}

export interface GaugeLabels {
  noData: string;
}

export const defaultGaugeLabels: GaugeLabels = { noData: "No data" };

const statusTone: Record<GaugeStatus, string> = { good: chartTones.success, warning: chartTones.warning, critical: chartTones.danger };
const statusWords: Record<GaugeStatus, string> = { good: "Normal", warning: "Warning", critical: "Critical" };
const statusIcon = { good: CircleCheckIcon, warning: TriangleAlertIcon, critical: OctagonAlertIcon } as const;
const sizes = { sm: "max-w-40", md: "max-w-56", lg: "max-w-72" } as const;

/**
 * A semicircle meter for one value against a range: CPU, budget used,
 * latency against an SLO. Threshold bands sit on the outer edge; the arc
 * takes the colour of the band the value falls in.
 */
export function Gauge({
  value: valueProp,
  min = 0,
  max = 100,
  label,
  thresholds = [],
  valueFormatter,
  format,
  showRange = true,
  size = "md",
  labels,
  className,
  ...props
}: GaugeProps) {
  const fmt = useChartFormatter(valueFormatter, format);
  // NaN or Infinity would break the arc: read as the minimum. aria-valuenow stays inside the range.
  const value = Number.isFinite(valueProp) ? valueProp : min;
  // …but the figure and the spoken value say there's no reading, rather than presenting the minimum as one.
  const missing = !Number.isFinite(valueProp) || !Number.isFinite(min) || !Number.isFinite(max) || max <= min;
  const now = Math.min(Math.max(value, Math.min(min, max)), Math.max(min, max));
  const span = max - min || 1;
  const ratio = Math.max(0, Math.min(1, (value - min) / span));
  const bands = [...thresholds].sort((a, b) => a.from - b.from);
  const current = missing ? undefined : [...bands].reverse().find((b) => value >= b.from);
  const status = current?.status;
  const color = status ? statusTone[status] : chartTones.pine;
  const Icon = status ? statusIcon[status] : null;
  const statusText = current ? (current.label ?? statusWords[current.status]) : undefined;

  // Geometry: a 180° arc from the left (-90°) to the right (+90°).
  const r = 80;
  const cx = 100;
  const cy = 96;
  const pt = (t: number, radius = r) => {
    const a = (-90 + 180 * t) * (Math.PI / 180);
    return [cx + radius * Math.sin(a), cy - radius * Math.cos(a)] as const;
  };
  const arc = (t0: number, t1: number, radius = r) => {
    const [x0, y0] = pt(t0, radius);
    const [x1, y1] = pt(t1, radius);
    return `M${x0.toFixed(3)},${y0.toFixed(3)} A${radius},${radius} 0 0 1 ${x1.toFixed(3)},${y1.toFixed(3)}`;
  };
  const toT = (v: number) => Math.max(0, Math.min(1, (v - min) / span));

  return (
    <div
      data-slot="gauge"
      data-status={status}
      role="meter"
      aria-label={label}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={missing ? undefined : now}
      aria-valuetext={missing ? (labels?.noData ?? defaultGaugeLabels.noData) : `${fmt(value)}${statusText ? `, ${statusText}` : ""}`}
      className={cn("relative mx-auto grid w-full justify-items-center", sizes[size], className)}
      {...props}
    >
      <svg viewBox="0 0 200 108" className="block w-full overflow-visible" aria-hidden="true">
        <path d={arc(0, 1)} fill="none" stroke="color-mix(in oklab, var(--color-foreground) 15%, var(--chart-surface, var(--color-card)))" strokeWidth={14} strokeLinecap="round" />
        {bands.map((b, i) => {
          const t0 = toT(b.from);
          const t1 = toT(bands[i + 1]?.from ?? max);
          if (t1 <= t0) return null;
          return <path key={b.from} data-slot="gauge-band" d={arc(t0, t1, 95)} fill="none" stroke={statusTone[b.status]} strokeWidth={3} strokeOpacity={0.9} />;
        })}
        {ratio > 0 ? (
          <path
            data-slot="gauge-value"
            d={arc(0, ratio)}
            fill="none"
            stroke={color}
            strokeWidth={14}
            strokeLinecap="round"
            pathLength={1}
            strokeDasharray={1}
            className="animate-draw-stroke"
          />
        ) : null}
        {(() => {
          const [x, y] = pt(ratio, r);
          return <circle data-slot="gauge-marker" cx={x} cy={y} r={5} fill="var(--color-foreground)" stroke="var(--chart-surface, var(--color-card))" strokeWidth={2.5} />;
        })()}
        {showRange ? (
          <>
            <text x={pt(0)[0]} y={cy + 16} textAnchor="middle" fontSize={11} fill="var(--color-muted-foreground)" className="tabular-nums">
              {fmt(min)}
            </text>
            <text x={pt(1)[0]} y={cy + 16} textAnchor="middle" fontSize={11} fill="var(--color-muted-foreground)" className="tabular-nums">
              {fmt(max)}
            </text>
          </>
        ) : null}
      </svg>
      <div className="-mt-[38%] grid justify-items-center text-center" aria-hidden="true">
        <span data-slot="gauge-figure" className="font-display text-heading-2 tabular-nums text-foreground">{missing ? "—" : fmt(value)}</span>
        <span data-slot="gauge-label" className="text-body-sm text-muted-foreground">{label}</span>
      </div>
      {statusText ? (
        <span
          data-slot="gauge-status"
          aria-hidden="true"
          className={cn(
            "mt-2 inline-flex items-center gap-1.5 text-caption",
            status === "good" && "text-success",
            status === "warning" && "text-foreground",
            status === "critical" && "text-destructive",
          )}
        >
          {Icon ? <Icon className="size-3.5" /> : null}
          {statusText}
        </span>
      ) : null}
    </div>
  );
}
