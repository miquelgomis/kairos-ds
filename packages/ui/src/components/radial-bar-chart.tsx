"use client";

import * as React from "react";
import { useLocale } from "./locale-provider.tsx";
import { formatPercent } from "../lib/format.ts";
import {
  ChartFrame,
  ChartLegendList,
  ChartPatterns,
  resolveSeries,
  seriesFill,
  useChartFormatter,
  useChartReducedMotion,
  defaultChartLabels,
  type ChartBaseProps,
  type ChartLabels,
  type ChartTone,
} from "../lib/chart-core.tsx";

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/** The chart frame's words plus the radial bar chart's own: its generated summary, point text and table. */
export interface RadialBarChartLabels extends ChartLabels {
  /** The kind at the start of the summary; ChartLabels.kind wins. */
  chart: string;
  /** "Radial bar chart, quotas. A 8 of 10 (80%), …." Rings come worded by `ring`. */
  summary: (kind: string, label: string | undefined, rings: string[]) => string;
  ring: (label: string, value: string, max: string, share: string) => string;
  /** Keyboard text of a ring, read before ChartLabels.position. */
  point: (label: string, value: string, max: string, share: string) => string;
  columns: [name: string, value: string, maximum: string, share: string];
}

export const defaultRadialBarChartLabels: RadialBarChartLabels = {
  ...defaultChartLabels,
  chart: "Radial bar chart",
  summary: (kind, label, rings) => `${kind}${label ? `, ${lowerFirst(label)}` : ""}. ${rings.join(", ")}.`,
  ring: (label, value, max, share) => `${label} ${value} of ${max} (${share})`,
  point: (label, value, max, share) => `${label}: ${value} of ${max}, ${share}.`,
  columns: ["Name", "Value", "Maximum", "Share"],
};

export interface RadialBarChartProps<T extends object> extends Omit<ChartBaseProps<T>, "legend"> {
  /** The field that names each ring. */
  index: keyof T & string;
  /** The field with each ring's value. */
  value: keyof T & string;
  /** A field with each ring's own maximum (a quota, a target). Default: `max`. */
  maxKey?: keyof T & string;
  /** The shared maximum when rings have no own one. Default: the largest value. */
  max?: number;
  series?: Record<string, { label?: string; tone?: ChartTone }>;
  /** Sweep of a full ring in degrees. Default 360; 270 leaves a gap at the bottom. */
  sweep?: number;
  /** Legend with each value and share beside the rings, below them, or hidden. */
  legend?: boolean | "side" | "bottom";
  /** Ring thickness in px of the 200px drawing. Default 12. */
  thickness?: number;
  /** Every string, including the generated summary, for translation. */
  labels?: Partial<RadialBarChartLabels>;
}

/**
 * Concentric progress rings, one per row: plan usage per resource, goals per
 * team. Each ring fills toward its own maximum on a muted track.
 */
export function RadialBarChart<T extends object>({
  data,
  index,
  value,
  maxKey,
  max,
  series,
  sweep = 360,
  legend = "side",
  thickness = 12,
  label,
  "aria-label": ariaLabel,
  valueFormatter,
  format,
  height = 220,
  tooltip = true,
  loading,
  emptyMessage,
  texture = false,
  animate = true,
  indexFormatter,
  initialDimension,
  labels: labelsProp,
  ...props
}: RadialBarChartProps<T>) {
  void initialDimension;
  const { locale } = useLocale();
  const l = { ...defaultRadialBarChartLabels, ...labelsProp };
  const fmt = useChartFormatter(valueFormatter, format);
  const reduced = useChartReducedMotion();
  const id = React.useId().replace(/:/g, "");
  const [active, setActive] = React.useState<number | null>(null);
  const rows = data as unknown as Record<string, unknown>[];
  const read = (v: unknown) => (v === null || v === undefined || v === "" ? Number.NaN : Number(v));
  const shared = max ?? Math.max(0, ...rows.map((r) => read(r[value])).filter((v) => Number.isFinite(v)));
  const rings = React.useMemo(() => {
    const resolved = resolveSeries(
      Object.fromEntries(rows.map((r) => [String(r[index]), { label: series?.[String(r[index])]?.label ?? (indexFormatter ? indexFormatter(r[index]) : String(r[index])), tone: series?.[String(r[index])]?.tone }])),
      texture,
    );
    return rows.map((r, i) => {
      const s = resolved[i]!;
      // A row's own limit of 0, or one that can't be read, isn't replaced by the shared maximum: that ring
      // has no share. A value that can't be read is no reading either, never a 0.
      const raw = read(r[value]);
      const m = maxKey ? read(r[maxKey]) : shared;
      const known = Number.isFinite(raw) && Number.isFinite(m) && m > 0;
      const v = Number.isFinite(raw) ? raw : 0;
      return { ...s, value: v, max: Number.isFinite(m) ? m : 0, known, ratio: known ? Math.max(0, Math.min(1, v / m)) : 0 };
    });
  }, [rows, index, value, maxKey, shared, series, texture, indexFormatter]);

  const pct = (r: number) => formatPercent(r, locale, { maximumFractionDigits: 0 });
  const gap = 4;
  const outer = 94;
  // A full ring starts at the top; an open ring is centred on the top, gap at the bottom.
  const startDeg = sweep >= 360 ? 0 : -sweep / 2;
  const toXY = (r: number, deg: number) => {
    const a = (deg * Math.PI) / 180;
    return [100 + r * Math.sin(a), 100 - r * Math.cos(a)] as const;
  };
  const arc = (r: number, from: number, to: number) => {
    if (to - from >= 359.99) {
      const [x0, y0] = toXY(r, from);
      const [x1, y1] = toXY(r, from + 180);
      return `M${x0},${y0} A${r},${r} 0 1 1 ${x1},${y1} A${r},${r} 0 1 1 ${x0},${y0}`;
    }
    const [x0, y0] = toXY(r, from);
    const [x1, y1] = toXY(r, to);
    return `M${x0.toFixed(3)},${y0.toFixed(3)} A${r},${r} 0 ${to - from > 180 ? 1 : 0} 1 ${x1.toFixed(3)},${y1.toFixed(3)}`;
  };

  const activeRing = active != null ? rings[active] : undefined;
  const lead = activeRing ?? rings[0];
  const summary =
    ariaLabel ??
    l.summary(l.kind ?? l.chart, label, rings.map((r) => (r.known ? l.ring(r.label, fmt(r.value), fmt(r.max), pct(r.ratio)) : `${r.label}: ${l.noData}`)));

  return (
    <ChartFrame
      data-slot="radial-bar-chart"
      summary={summary}
      tableCaption={label ?? summary}
      table={{ columns: [...l.columns], rows: rings.map((r) => [r.label, r.known ? fmt(r.value) : "—", r.known ? fmt(r.max) : "—", r.known ? pct(r.ratio) : "—"]) }}
      height="auto"
      legend={
        legend !== false ? (
          <ChartLegendList layout="column" activeKey={activeRing?.key ?? null} items={rings.map((r) => ({ key: r.key, label: r.label, color: r.color, pattern: r.pattern, value: r.known ? fmt(r.value) : "—", share: r.known ? pct(r.ratio) : "—" }))} />
        ) : null
      }
      legendPosition={legend === "bottom" ? "bottom" : "side"}
      loading={loading}
      empty={!rows.length}
      emptyMessage={emptyMessage}
      points={tooltip ? rings.length : 0}
      activeIndex={active}
      onActiveIndexChange={setActive}
      describePoint={(i) => `${rings[i]!.known ? l.point(rings[i]!.label, fmt(rings[i]!.value), fmt(rings[i]!.max), pct(rings[i]!.ratio)) : `${rings[i]!.label}: ${l.noData}.`} ${l.position(i + 1, rings.length)}`}
      keyboardTooltip={null}
      labels={labelsProp}
      {...props}
    >
      <div className="relative mx-auto w-full" style={{ maxWidth: height }}>
        <svg viewBox="0 0 200 200" className="block w-full" aria-hidden="true" onPointerLeave={() => setActive(null)}>
          <ChartPatterns id={id} series={rings} />
          {rings.map((r, i) => {
            const radius = outer - thickness / 2 - i * (thickness + gap);
            if (radius <= thickness) return null;
            const end = startDeg + sweep * r.ratio;
            const on = active === i;
            return (
              <g key={r.key} data-slot="radial-bar-chart-ring" data-chart-index={i} data-state={on ? "active" : undefined} onPointerEnter={() => setActive(i)} opacity={active != null && !on ? 0.5 : 1} className={reduced || !animate ? undefined : "transition-opacity motion-hover"}>
                <path d={arc(radius, startDeg, startDeg + sweep)} fill="none" stroke="color-mix(in oklab, var(--color-foreground) 15%, var(--chart-surface, var(--color-card)))" strokeWidth={thickness} strokeLinecap="round" />
                {r.ratio > 0 ? (
                  <path
                    d={arc(radius, startDeg, end)}
                    fill="none"
                    stroke={r.pattern === "solid" ? r.color : seriesFill(id, r)}
                    strokeWidth={thickness}
                    strokeLinecap="round"
                    pathLength={animate ? 1 : undefined}
                    strokeDasharray={animate ? 1 : undefined}
                    className={animate ? "animate-draw-stroke" : undefined}
                  />
                ) : null}
              </g>
            );
          })}
        </svg>
        {lead ? (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 grid place-content-center justify-items-center text-center">
            <span className="font-display text-heading-3 tabular-nums text-foreground">{lead.known ? pct(lead.ratio) : "—"}</span>
            <span className="max-w-24 truncate text-caption text-muted-foreground">{lead.label}</span>
          </div>
        ) : null}
      </div>
    </ChartFrame>
  );
}
