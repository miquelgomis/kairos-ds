"use client";

import * as React from "react";
import { useLocale } from "./locale-provider.tsx";
import { formatPercent } from "../lib/format.ts";
import {
  ChartFrame,
  ChartLegendList,
  ChartPatterns,
  chartTones,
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

/** The chart frame's words plus the donut's own: its generated summary, point text and table. */
export interface DonutChartLabels extends ChartLabels {
  /** Kind at the start of the summary; ChartLabels.kind replaces all three. */
  kinds: Record<"donut" | "pie" | "half", string>;
  /** "Donut chart, sales, total 1,200. A 800 (66.7%), B 400 (33.3%)." Parts come worded by `part`, largest first. */
  summary: (kind: string, label: string | undefined, total: string, parts: string[]) => string;
  part: (label: string, value: string, share: string) => string;
  /** Read by keyboard before ChartLabels.position. */
  point: (label: string, value: string, share: string, total: string) => string;
  columns: [part: string, amount: string, share: string];
  /** Name of the folded part; the otherLabel prop wins. */
  other: string;
}

export const defaultDonutChartLabels: DonutChartLabels = {
  ...defaultChartLabels,
  kinds: { donut: "Donut chart", pie: "Pie chart", half: "Half donut chart" },
  summary: (kind, label, total, parts) => `${kind}, ${label ? `${lowerFirst(label)}, ` : ""}total ${total}. ${parts.join(", ")}.`,
  part: (label, value, share) => `${label} ${value} (${share})`,
  point: (label, value, share, total) => `${label}: ${value}, ${share} of ${total}.`,
  columns: ["Part", "Amount", "Share"],
  other: "Other",
};

export interface DonutChartProps<T extends object> extends Omit<ChartBaseProps<T>, "legend"> {
  /** The field that names each part: a category, a model, a channel. */
  index: keyof T & string;
  /** The field with each part's amount. */
  value: keyof T & string;
  /** "donut" (default) with the total in the centre, "pie", or "half" for a half donut. */
  variant?: "donut" | "pie" | "half";
  /** Labels and tones per part name. Colours follow the part, never its rank. */
  series?: Record<string, { label?: string; tone?: ChartTone }>;
  /** Parts past this count fold into "Other". Default 6. */
  maxParts?: number;
  /** Name of the folded part. Default "Other". */
  otherLabel?: string;
  /** Caption under the centre figure. Default "Total". */
  centerLabel?: string;
  /** Replaces the centre figure. Default: the formatted total. */
  centerValue?: React.ReactNode;
  /** Legend beside the plot (default when there is room), below it, or hidden. Shows each value and share. */
  legend?: boolean | "side" | "bottom";
  /** Every string, including the generated summary, for translation. */
  labels?: Partial<DonutChartLabels>;
}

interface Part {
  key: string;
  label: string;
  value: number;
  color: string;
  pattern: ReturnType<typeof resolveSeries>[number]["pattern"];
}

const TAU = Math.PI * 2;

function arcPath(cx: number, cy: number, r0: number, r1: number, a0: number, a1: number) {
  const large = a1 - a0 > Math.PI ? 1 : 0;
  const p = (r: number, a: number) => `${(cx + r * Math.sin(a)).toFixed(3)},${(cy - r * Math.cos(a)).toFixed(3)}`;
  if (a1 - a0 >= TAU - 1e-6) {
    // A full ring: two half arcs.
    const mid = a0 + Math.PI;
    return r0 > 0
      ? `M${p(r1, a0)} A${r1},${r1} 0 1 1 ${p(r1, mid)} A${r1},${r1} 0 1 1 ${p(r1, a0)} M${p(r0, a0)} A${r0},${r0} 0 1 0 ${p(r0, mid)} A${r0},${r0} 0 1 0 ${p(r0, a0)} Z`
      : `M${p(r1, a0)} A${r1},${r1} 0 1 1 ${p(r1, mid)} A${r1},${r1} 0 1 1 ${p(r1, a0)} Z`;
  }
  if (r0 <= 0) return `M${cx},${cy} L${p(r1, a0)} A${r1},${r1} 0 ${large} 1 ${p(r1, a1)} Z`;
  return `M${p(r1, a0)} A${r1},${r1} 0 ${large} 1 ${p(r1, a1)} L${p(r0, a1)} A${r0},${r0} 0 ${large} 0 ${p(r0, a0)} Z`;
}

/**
 * Parts of one whole at a glance: a donut with the total in the centre, a
 * pie, or a half donut. Hover or arrow keys bring a part forward and print
 * its amount and share. For comparing close values, use a bar chart.
 */
export function DonutChart<T extends object>({
  data,
  index,
  value,
  variant = "donut",
  series,
  maxParts = 6,
  otherLabel: otherLabelProp,
  centerLabel: centerLabelProp,
  labels: labelsProp,
  centerValue,
  legend = "side",
  label,
  "aria-label": ariaLabel,
  valueFormatter,
  format,
  height = 240,
  tooltip = true,
  loading,
  emptyMessage,
  texture = "auto",
  animate = true,
  indexFormatter,
  initialDimension,
  ...props
}: DonutChartProps<T>) {
  void initialDimension;
  const { locale } = useLocale();
  const l = React.useMemo(() => ({ ...defaultDonutChartLabels, ...labelsProp }), [labelsProp]);
  const otherLabel = otherLabelProp ?? l.other;
  const centerLabel = centerLabelProp ?? l.total;
  const fmt = useChartFormatter(valueFormatter, format);
  const reduced = useChartReducedMotion();
  const id = React.useId().replace(/:/g, "");
  const [active, setActive] = React.useState<number | null>(null);
  const rows = data as unknown as Record<string, unknown>[];

  const parts: Part[] = React.useMemo(() => {
    const nameOf = (v: unknown) => (indexFormatter ? indexFormatter(v) : String(v));
    const all = rows.map((r) => ({ key: String(r[index]), value: r[value] == null || r[value] === "" ? NaN : Number(r[value]) }));
    // Colour by entity, in data order, before folding: a filter never repaints a survivor.
    const resolved = resolveSeries(
      Object.fromEntries(all.map((r) => [r.key, { label: series?.[r.key]?.label ?? nameOf(r.key), tone: series?.[r.key]?.tone }])),
      texture,
    );
    // A missing or impossible amount (null, NaN, Infinity) isn't a part of the whole: left out of the
    // total, the shares, the legend and the summary instead of printed as ∞ or NaN%. Negatives clamp to 0.
    const raw = all.filter((r) => Number.isFinite(r.value)).map((r) => ({ key: r.key, value: Math.max(0, r.value) }));
    const byKey = new Map(resolved.map((s) => [s.key, s]));
    let kept = raw;
    let other = 0;
    if (raw.length > maxParts) {
      const ranked = [...raw].sort((a, b) => b.value - a.value);
      const keep = new Set(ranked.slice(0, maxParts - 1).map((r) => r.key));
      kept = raw.filter((r) => keep.has(r.key));
      other = raw.filter((r) => !keep.has(r.key)).reduce((a, r) => a + r.value, 0);
    }
    const out: Part[] = kept.map((r) => {
      const s = byKey.get(r.key)!;
      return { key: r.key, label: s.label, value: r.value, color: s.color, pattern: s.pattern };
    });
    if (other > 0) out.push({ key: "__other", label: otherLabel, value: other, color: chartTones.muted, pattern: "solid" });
    return out;
  }, [rows, index, value, series, texture, maxParts, otherLabel, indexFormatter]);

  const total = parts.reduce((a, p) => a + p.value, 0);
  const share = (v: number) => formatPercent(total ? v / total : 0, locale, { maximumFractionDigits: 1 });
  const half = variant === "half";
  const W = 200;
  const H = half ? 112 : 200;
  const cx = 100;
  const cy = half ? 104 : 100;
  const r1 = half ? 96 : 92;
  const r0 = variant === "pie" ? 0 : half ? 62 : 60;
  const start = half ? -Math.PI / 2 : 0;
  const sweep = half ? Math.PI : TAU;

  const arcs = parts.map((p, i) => {
    // Summed in order, so the angles are the same as a running total.
    const before = parts.slice(0, i).reduce((a, q) => a + q.value, 0);
    const a0 = start + (total ? (before / total) * sweep : 0);
    const a1 = start + (total ? ((before + p.value) / total) * sweep : 0);
    const mid = (a0 + a1) / 2;
    return { ...p, i, a0, a1, mid };
  });

  const summary =
    ariaLabel ??
    l.summary(
      l.kind ?? l.kinds[variant],
      label,
      fmt(total),
      [...parts].sort((a, b) => b.value - a.value).map((p) => l.part(p.label, fmt(p.value), share(p.value))),
    );

  const activePart = active != null ? arcs[active] : undefined;
  const tooltipNode = activePart ? (
    <div data-slot="chart-tooltip" className="grid min-w-32 gap-1 rounded-md border border-border bg-popover px-3 py-2 text-popover-foreground shadow-md">
      <div className="text-caption text-muted-foreground">{activePart.label}</div>
      <div className="flex items-baseline gap-2">
        <span className="font-mono text-code font-medium tabular-nums">{fmt(activePart.value)}</span>
        <span className="font-mono text-caption tabular-nums text-muted-foreground">{share(activePart.value)}</span>
      </div>
    </div>
  ) : null;

  const showLegend = legend !== false;
  const legendNode = showLegend ? (
    <ChartLegendList
      layout="column"
      activeKey={activePart?.key ?? null}
      items={parts.map((p) => ({ key: p.key, label: p.label, color: p.color, pattern: p.pattern, value: fmt(p.value), share: share(p.value) }))}
      onPointerLeave={() => setActive(null)}
    />
  ) : null;

  return (
    <ChartFrame
      data-slot="donut-chart"
      data-variant={variant}
      summary={summary}
      tableCaption={label ?? summary}
      table={{ columns: [...l.columns], rows: parts.map((p) => [p.label, fmt(p.value), share(p.value)]) }}
      height="auto"
      legend={legendNode}
      legendPosition={legend === "bottom" ? "bottom" : "side"}
      loading={loading}
      empty={!rows.length || total === 0}
      emptyMessage={emptyMessage}
      points={tooltip ? parts.length : 0}
      activeIndex={active}
      onActiveIndexChange={setActive}
      describePoint={(i) => `${l.point(arcs[i]!.label, fmt(arcs[i]!.value), share(arcs[i]!.value), fmt(total))} ${l.position(i + 1, arcs.length)}`}
      keyboardTooltip={variant === "pie" ? tooltipNode : null}
      pointerTooltip={variant === "pie"}
      labels={labelsProp}
      {...props}
    >
      <div className="relative mx-auto w-full" style={{ maxWidth: half ? height * 1.8 : height }}>
        <svg viewBox={`0 0 ${W} ${H}`} className="block w-full overflow-visible" aria-hidden="true" onPointerLeave={() => setActive(null)}>
          <ChartPatterns id={id} series={parts} />
          {half ? <path d={arcPath(cx, cy, r0, r1, start, start + sweep)} fill="color-mix(in oklab, var(--color-foreground) 15%, var(--chart-surface, var(--color-card)))" /> : null}
          {arcs.map((a) => {
            const on = active === a.i;
            const dx = on ? Math.sin(a.mid) * 4 : 0;
            const dy = on ? -Math.cos(a.mid) * 4 : 0;
            return (
              <path
                key={a.key}
                data-slot="donut-chart-segment"
                data-chart-index={a.i}
                data-state={on ? "active" : active != null ? "inactive" : undefined}
                d={arcPath(cx, cy, r0, r1, a.a0, a.a1)}
                fill={seriesFill(id, a)}
                stroke="var(--chart-surface, var(--color-card))"
                strokeWidth={2}
                strokeLinejoin="round"
                transform={`translate(${dx.toFixed(2)} ${dy.toFixed(2)})`}
                className={reduced || !animate ? undefined : "transition-[transform,opacity] motion-hover"}
                opacity={active != null && !on ? 0.55 : 1}
                onPointerEnter={() => setActive(a.i)}
              />
            );
          })}
        </svg>
        {variant !== "pie" ? (
          <div
            data-slot="donut-chart-center"
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 grid justify-items-center text-center"
            style={half ? { bottom: 0 } : { top: "50%", marginTop: "-1.6rem" }}
          >
            <span className="max-w-[60%] truncate text-caption text-muted-foreground">{activePart ? activePart.label : centerLabel}</span>
            <span className="font-display text-heading-3 tabular-nums text-foreground">{activePart ? fmt(activePart.value) : (centerValue ?? fmt(total))}</span>
            <span className="h-4 font-mono text-caption tabular-nums text-muted-foreground">{activePart ? share(activePart.value) : ""}</span>
          </div>
        ) : null}
      </div>
    </ChartFrame>
  );
}
