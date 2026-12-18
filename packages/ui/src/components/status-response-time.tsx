"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { formatDate, formatNumber, formatTime, formatUnit } from "../lib/format.ts";
import { toMs, type DateInput } from "../lib/status-page.ts";
import { LineChart } from "./line-chart.tsx";
import { useLocale } from "./locale-provider.tsx";
import { useHydrationSafeTimeZone } from "./relative-time.tsx";
import { SegmentedControl, SegmentedControlItem } from "./segmented-control.tsx";

export type ResponseTimeRange = "24h" | "7d" | "30d" | (string & {});

export interface ResponseTimePoint {
  /** The sample's time. */
  at: DateInput;
  /** Median latency in ms. */
  p50: number | null;
  /** 95th percentile latency in ms. */
  p95?: number | null;
}

export interface ResponseTimeWindow {
  from: DateInput;
  to: DateInput;
  /** Shown on the shaded band: "Incident: API latency". */
  label: string;
}

export interface StatusResponseTimeProps extends Omit<React.ComponentProps<"section">, "title"> {
  /** Points per range ({ "24h": [...], "7d": [...] }), or one series for a single range. */
  data: Partial<Record<ResponseTimeRange, readonly ResponseTimePoint[]>> | readonly ResponseTimePoint[];
  /** Ranges to offer. Default the keys of `data`. */
  ranges?: readonly ResponseTimeRange[];
  range?: ResponseTimeRange;
  defaultRange?: ResponseTimeRange;
  onRangeChange?: (range: ResponseTimeRange) => void;
  /** A dashed line at the latency you promise. */
  threshold?: number;
  /** Default "Target". */
  thresholdLabel?: string;
  /** Incident windows, shaded. Snapped to the nearest samples. */
  incidents?: readonly ResponseTimeWindow[];
  /** Default "Response time". */
  title?: React.ReactNode;
  /** Show p95 next to p50. Default true when the data has it. */
  showP95?: boolean;
  /** Plot height. Default 220. */
  height?: number;
  locale?: string;
  /** Every string, for translation. title and thresholdLabel props still win. Defaults in defaultStatusResponseTimeLabels. */
  labels?: Partial<StatusResponseTimeLabels>;
}

export interface StatusResponseTimeLabels {
  title: string;
  threshold: string;
  /** Range names by key. Unknown keys show as given. */
  ranges: Record<string, string>;
  /** Name of the range picker. */
  timeRange: string;
  /** Name of an incident band without a label. `fmt` formats a number in the locale. */
  incident: (index: number, fmt: (n: number) => string) => string;
  /** Name of the chart: title and range. */
  chart: (title: string, range: string) => string;
}

export const defaultStatusResponseTimeLabels: StatusResponseTimeLabels = {
  title: "Response time",
  threshold: "Target",
  ranges: { "24h": "24 h", "7d": "7 days", "30d": "30 days", "90d": "90 days" },
  timeRange: "Time range",
  incident: (i, f) => `Incident ${f(i)}`,
  chart: (title, range) => `${title}, ${range}`,
};

/**
 * Latency for a component or region over 24 h, 7 or 30 days: p50 and p95
 * lines, a dashed target and shaded incident windows, on the Kairos line
 * chart (which brings the tooltip, keyboard reading and data table).
 */
export function StatusResponseTime({
  data,
  ranges: rangesProp,
  range: rangeProp,
  defaultRange,
  onRangeChange,
  threshold,
  thresholdLabel: thresholdLabelProp,
  incidents = [],
  title: titleProp,
  showP95,
  height = 220,
  locale: localeProp,
  labels: labelsProp,
  className,
  ...props
}: StatusResponseTimeProps) {
  const t = { ...defaultStatusResponseTimeLabels, ...labelsProp, ranges: { ...defaultStatusResponseTimeLabels.ranges, ...labelsProp?.ranges } };
  const title = titleProp ?? t.title;
  const thresholdLabel = thresholdLabelProp ?? t.threshold;
  const rangeLabel = t.ranges;
  const { locale } = useLocale(localeProp);
  const timeZone = useHydrationSafeTimeZone();
  const byRange = Array.isArray(data) ? ({ "24h": data } as Record<string, readonly ResponseTimePoint[]>) : (data as Record<string, readonly ResponseTimePoint[]>);
  const ranges = rangesProp ?? (Object.keys(byRange) as ResponseTimeRange[]);
  const [inner, setInner] = React.useState<ResponseTimeRange>(defaultRange ?? ranges[0] ?? "24h");
  const range = rangeProp ?? inner;
  const points = byRange[range] ?? [];
  const hasP95 = showP95 ?? points.some((p) => p.p95 != null);
  // A latency is a number of ms from 0: NaN, Infinity and negatives are gaps (null), never "-5 ms" or "∞ ms".
  const latency = (v: number | null | undefined) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : null);
  const rows = points.map((p) => ({ at: toMs(p.at), p50: latency(p.p50), ...(hasP95 ? { p95: latency(p.p95) } : {}) }));
  const spanMs = rows.length > 1 ? rows[rows.length - 1]!.at - rows[0]!.at : 0;
  const short = spanMs <= 36 * 3_600_000;
  const ms = (v: number) => formatUnit(v, "millisecond", locale, { maximumFractionDigits: 0 });
  const idx = (v: unknown) =>
    short ? formatTime(Number(v), locale, { hour: "numeric", minute: "2-digit", timeZone }) : formatDate(Number(v), locale, { month: "short", day: "numeric", timeZone });
  const snap = (t: DateInput) => {
    const target = toMs(t);
    let best = rows[0]?.at;
    for (const r of rows) if (Math.abs(r.at - target) < Math.abs((best ?? 0) - target)) best = r.at;
    return best;
  };
  const bands = incidents
    .map((w, i) => ({ from: snap(w.from), to: snap(w.to), label: w.label || t.incident(i + 1, (n) => formatNumber(n, locale)), axis: "x" as const }))
    .filter((b): b is { from: number; to: number; label: string; axis: "x" } => b.from != null && b.to != null);
  const latest = [...rows].reverse().find((r) => r.p50 != null);
  const titleId = React.useId();

  return (
    <section data-slot="status-response-time" aria-labelledby={titleId} className={cn("grid min-w-0 gap-3 rounded-2xl border border-border bg-card p-5 text-card-foreground", className)} {...props}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="grid gap-1">
          <h3 id={titleId} className="font-display text-heading-4">
            {title}
          </h3>
          {latest ? (
            <p data-slot="status-response-time-current" className="flex flex-wrap gap-x-3 text-caption text-muted-foreground">
              <span>
                p50 <span className="font-mono text-foreground tabular-nums">{ms(latest.p50 as number)}</span>
              </span>
              {hasP95 && "p95" in latest && latest.p95 != null ? (
                <span>
                  p95 <span className="font-mono text-foreground tabular-nums">{ms(latest.p95 as number)}</span>
                </span>
              ) : null}
            </p>
          ) : null}
        </div>
        {ranges.length > 1 ? (
          <SegmentedControl
            size="sm"
            aria-label={t.timeRange}
            value={range}
            onValueChange={(v) => {
              if (rangeProp === undefined) setInner(v);
              onRangeChange?.(v);
            }}
          >
            {ranges.map((r) => (
              <SegmentedControlItem key={r} value={r}>
                {rangeLabel[r] ?? r}
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
        ) : null}
      </div>
      <LineChart
        data={rows}
        index="at"
        label={typeof title === "string" ? t.chart(title, rangeLabel[range] ?? range) : undefined}
        series={hasP95 ? { p50: { label: "p50", tone: "pine" }, p95: { label: "p95", tone: "blue", dashed: true } } : { p50: { label: "p50", tone: "pine" } }}
        valueFormatter={ms}
        indexFormatter={idx}
        referenceLines={threshold != null ? [{ value: threshold, label: thresholdLabel }] : []}
        referenceBands={bands}
        zeroBaseline
        height={height}
        legend={hasP95 ? "top" : false}
        endLabels={false}
      />
    </section>
  );
}
