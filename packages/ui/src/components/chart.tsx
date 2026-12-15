"use client";

/**
 * The Recharts layer of the chart kit: ChartContainer, tooltip and legend
 * bindings, the keyboard cursor, reference lines and end labels. Everything
 * that needs no Recharts (palette, formatting, ChartFrame, legends, tables)
 * lives in lib/chart-core.tsx and is re-exported here, so this module still
 * offers the whole kit. Needs the optional peer `recharts`.
 */

import * as React from "react";
import { Legend, ReferenceArea, ReferenceLine, ResponsiveContainer, Tooltip, usePlotArea, useXAxisScale, useYAxisScale } from "recharts";
import type { LegendPayload } from "recharts";
import { cn } from "../lib/cn.ts";
import { ChartContext, chartSurfaceClasses, chartVar, toneOf, useChart, type ChartBand, type ChartConfig, type ChartReference, type ChartValueFormatter, type ResolvedSeries } from "../lib/chart-core.tsx";

export * from "../lib/chart-core.tsx";

export interface ChartContainerProps extends Omit<React.ComponentProps<"div">, "children"> {
  config: ChartConfig;
  /** One Recharts chart (LineChart, BarChart, AreaChart…), imported from "recharts". */
  children: React.ComponentProps<typeof ResponsiveContainer>["children"];
  /** Accessible name: what the chart shows. Pair it with a visible title or a data table. */
  "aria-label"?: string;
  /** Size used before the container is measured (server render, tests). */
  initialDimension?: { width: number; height: number };
}

/**
 * The low-level wrapper for hand-built Recharts charts: sizes the chart to its
 * box and turns `config` into CSS variables, so a series keyed "spend" is drawn
 * with `stroke="var(--color-spend)"`. The ready-made charts (BarChart,
 * LineChart…) use it underneath.
 */
export function ChartContainer({ config, className, style, children, initialDimension, ...props }: ChartContainerProps) {
  const vars = Object.fromEntries(Object.keys(config).map((key) => [chartVar(key), toneOf(config, key)]));
  return (
    <ChartContext value={{ config }}>
      <div
        data-slot="chart"
        role="figure"
        className={cn("flex aspect-video w-full justify-center", chartSurfaceClasses, className)}
        style={{ ...vars, ...style } as React.CSSProperties}
        {...props}
      >
        <ResponsiveContainer initialDimension={initialDimension}>{children}</ResponsiveContainer>
      </div>
    </ChartContext>
  );
}

export const ChartTooltip = Tooltip;

export const ChartLegend = Legend;

export interface ChartLegendContentProps extends React.ComponentProps<"ul"> {
  payload?: readonly LegendPayload[];
  verticalAlign?: "top" | "middle" | "bottom";
  hideIcon?: boolean;
}

/** Recharts legend content: a swatch and a label per series, never colour alone. */
/** Props Recharts hands to a custom legend `content`: they are not DOM attributes. */
const rechartsLegendProps = [
  "align", "layout", "iconSize", "iconType", "inactiveColor", "itemSorter", "formatter", "labelStyle",
  "wrapperStyle", "chartWidth", "chartHeight", "margin", "width", "height", "content", "onBBoxUpdate", "legendPayload", "portal",
];

export function ChartLegendContent({ payload, verticalAlign = "bottom", hideIcon = false, className, ...rest }: ChartLegendContentProps) {
  const props = Object.fromEntries(Object.entries(rest).filter(([k]) => !rechartsLegendProps.includes(k))) as React.ComponentProps<"ul">;
  const { config } = useChart();
  if (!payload?.length) return null;
  return (
    <ul
      data-slot="chart-legend"
      className={cn("flex flex-wrap items-center justify-center gap-x-4 gap-y-1", verticalAlign === "top" ? "pb-3" : "pt-3", className)}
      {...props}
    >
      {payload.map((item, i) => {
        const key = String(item.dataKey ?? item.value ?? i);
        const entry = config[key];
        const Icon = entry?.icon;
        return (
          <li key={key} data-slot="chart-legend-item" data-inactive={item.inactive || undefined} className="flex items-center gap-1.5 text-body-sm text-muted-foreground data-inactive:opacity-50">
            {Icon && !hideIcon ? (
              <Icon className="size-3" />
            ) : (
              <span aria-hidden="true" className="size-2.5 shrink-0 rounded-xs bg-(--swatch)" style={{ "--swatch": item.color ?? toneOf(config, key) } as React.CSSProperties} />
            )}
            {entry?.label ?? item.value}
          </li>
        );
      })}
    </ul>
  );
}

/* -------------------------------------------------------------------------- */
/* Keyboard layer for Recharts                                                 */
/* -------------------------------------------------------------------------- */

export interface ChartKeyboardCursorProps {
  /** The category (or x value) of the focused point; null hides the cursor. */
  value: unknown;
  /** y value for a single point (scatter); omit for a whole category. */
  y?: number;
  /** "vertical" bars run up (category on x); "horizontal" bars run sideways (category on y). */
  layout?: "vertical" | "horizontal";
  /** "band" shades the whole category, "line" draws a hairline, "point" rings one point. */
  kind?: "band" | "line" | "point";
  xAxisId?: string | number;
  yAxisId?: string | number;
  /** Receives the anchor of the tooltip, in px from the chart's top-left. */
  onAnchor: (anchor: { x: number; y: number } | null) => void;
}

/**
 * Draws the keyboard cursor inside a Recharts chart (bars: a band; lines: a
 * hairline; scatter: a ring) and reports where the tooltip should sit.
 * Render it as a child of the Recharts chart.
 */
export function ChartKeyboardCursor({ value, y, layout = "vertical", kind = "band", xAxisId, yAxisId, onAnchor }: ChartKeyboardCursorProps) {
  const xScale = useXAxisScale(xAxisId);
  const yScale = useYAxisScale(yAxisId);
  const plot = usePlotArea();
  let geometry: { x: number; y: number; w: number; h: number; ax: number; ay: number } | null = null;
  if (value != null && plot && xScale && yScale) {
    if (kind === "point" && y != null) {
      const px = xScale(value);
      const py = yScale(y);
      if (px != null && py != null) geometry = { x: px, y: py, w: 0, h: 0, ax: px, ay: Math.max(0, py - 24) };
    } else if (layout === "horizontal") {
      const start = yScale(value, { position: "start" });
      const end = yScale(value, { position: "end" });
      if (start != null && end != null) geometry = { x: plot.x, y: start, w: plot.width, h: Math.max(1, end - start), ax: plot.x + plot.width * 0.6, ay: start };
    } else {
      const start = xScale(value, { position: "start" });
      const end = xScale(value, { position: "end" });
      const mid = xScale(value, { position: "middle" });
      if (start != null && end != null && mid != null) {
        geometry = kind === "line" ? { x: mid, y: plot.y, w: 0, h: plot.height, ax: mid, ay: plot.y } : { x: start, y: plot.y, w: Math.max(1, end - start), h: plot.height, ax: end, ay: plot.y };
      }
    }
  }
  const key = geometry ? `${Math.round(geometry.ax)}:${Math.round(geometry.ay)}` : "none";
  const anchorRef = React.useRef(onAnchor);
  React.useLayoutEffect(() => {
    anchorRef.current = onAnchor;
  });
  React.useEffect(() => {
    if (key === "none") anchorRef.current(null);
    else {
      const [ax, ay] = key.split(":").map(Number);
      anchorRef.current({ x: ax!, y: ay! });
    }
  }, [key]);
  if (!geometry) return null;
  if (kind === "point") {
    return <circle data-slot="chart-keyboard-cursor" cx={geometry.x} cy={geometry.y} r={9} fill="none" stroke="var(--color-ring)" strokeWidth={2} pointerEvents="none" />;
  }
  if (kind === "line") {
    return <line data-slot="chart-keyboard-cursor" x1={geometry.x} x2={geometry.x} y1={geometry.y} y2={geometry.y + geometry.h} stroke="var(--color-ring)" strokeWidth={1.5} pointerEvents="none" />;
  }
  return <rect data-slot="chart-keyboard-cursor" x={geometry.x} y={geometry.y} width={geometry.w} height={geometry.h} rx={4} fill="var(--color-foreground)" fillOpacity={0.08} stroke="var(--color-ring)" strokeWidth={1.5} pointerEvents="none" />;
}

/**
 * Reference lines and bands as Recharts children. Lines are 1.5px dashed in
 * the secondary ink and end in their name and value; bands are a muted wash.
 * `valueAxis` is the axis that carries values ("y" for columns and lines).
 */
export function renderReferences({
  lines = [],
  bands = [],
  valueAxis = "y",
  format,
  yAxisId,
}: {
  lines?: readonly ChartReference[];
  bands?: readonly ChartBand[];
  valueAxis?: "x" | "y";
  format: ChartValueFormatter;
  yAxisId?: string;
}) {
  const other = valueAxis === "y" ? "x" : "y";
  const onValue = (axis?: "x" | "y") => (axis ?? "y") === "y";
  return [
    ...bands.map((b) => {
      const axis = onValue(b.axis) ? valueAxis : other;
      return (
        <ReferenceArea
          key={`band-${b.label}`}
          {...(axis === "x" ? { x1: b.from, x2: b.to } : { y1: b.from, y2: b.to })}
          {...(yAxisId ? { yAxisId } : {})}
          fill="var(--color-foreground)"
          fillOpacity={0.07}
          stroke="none"
          ifOverflow="extendDomain"
          label={{ value: b.label, position: "insideTopLeft", fill: "var(--color-muted-foreground)", fontSize: 12 }}
        />
      );
    }),
    ...lines.map((r) => {
      const axis = onValue(r.axis) ? valueAxis : other;
      return (
        <ReferenceLine
          key={`line-${r.label}`}
          {...(axis === "x" ? { x: r.value } : { y: r.value })}
          {...(yAxisId ? { yAxisId } : {})}
          stroke="var(--color-muted-foreground)"
          strokeWidth={1.5}
          strokeDasharray="6 4"
          ifOverflow="extendDomain"
          label={{
            value: typeof r.value === "number" ? `${r.label} ${format(r.value)}` : r.label,
            position: axis === "y" ? "right" : "top",
            fill: "var(--color-muted-foreground)",
            fontSize: 12,
          }}
        />
      );
    }),
  ];
}

/**
 * Series names at the end of their lines, nudged apart when they would touch.
 * Render inside a Recharts line or area chart; keep `margin.right` wide enough.
 */
export function ChartEndLabels({
  rows,
  index,
  series,
  yAxisId,
  stackedTotals,
}: {
  rows: readonly Record<string, unknown>[];
  index: string;
  series: readonly ResolvedSeries[];
  yAxisId?: string;
  /** For stacked areas: the running total that positions each label. */
  stackedTotals?: boolean;
}) {
  const xScale = useXAxisScale();
  const yScale = useYAxisScale(yAxisId);
  if (!xScale || !yScale) return null;
  const placed: { key: string; label: string; x: number; y: number; dot: number; color: string }[] = [];
  let running = 0;
  for (const s of series) {
    let last: Record<string, unknown> | undefined;
    for (let i = rows.length - 1; i >= 0; i--) {
      if (rows[i]![s.key] != null && Number.isFinite(Number(rows[i]![s.key]))) {
        last = rows[i];
        break;
      }
    }
    if (!last) continue;
    running += Number(last[s.key]);
    const x = xScale(last[index], { position: "middle" });
    const y = yScale(stackedTotals ? running : Number(last[s.key]));
    if (x == null || y == null) continue;
    placed.push({ key: s.key, label: s.label, x, y, dot: y, color: s.color });
  }
  placed.sort((a, b) => a.y - b.y);
  for (let i = 1; i < placed.length; i++) {
    if (placed[i]!.y - placed[i - 1]!.y < 14) placed[i]!.y = placed[i - 1]!.y + 14;
  }
  return (
    <g data-slot="chart-end-labels" aria-hidden="true">
      {placed.map((p) => (
        <g key={p.key}>
          <circle cx={p.x} cy={p.dot} r={4} fill={p.color} stroke="var(--chart-surface, var(--color-card))" strokeWidth={2} />
          <text x={p.x + 10} y={p.y} dy="0.35em" fontSize={12} fill="var(--color-foreground)">
            {p.label}
          </text>
        </g>
      ))}
    </g>
  );
}

