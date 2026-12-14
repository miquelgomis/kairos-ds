"use client";

import * as React from "react";
import { Legend, ReferenceArea, ReferenceLine, ResponsiveContainer, Tooltip, usePlotArea, useXAxisScale, useYAxisScale } from "recharts";
import type { LegendPayload, TooltipContentProps } from "recharts";
import { cn } from "../lib/cn.ts";
import { formatCompact, formatCurrency, formatList, formatNumber, formatPercent } from "../lib/format.ts";
import { useLocale } from "./locale-provider.tsx";

/* -------------------------------------------------------------------------- */
/* Palette                                                                     */
/* -------------------------------------------------------------------------- */

/**
 * Series colours, all from tokens. The categorical order (pine, blue, green,
 * sun, pink) was chosen by running the dataviz validator over every order of
 * the five chart tokens, in both themes, on the card surface: adjacent pairs
 * clear ΔE 10.9 (dark) / 11.4 (light) under protan and deutan simulation and
 * 15.7 / 19.0 under normal vision. Pink comes last on purpose: in Kairos it
 * means "a person acts here", so it is the emphasis tone first.
 *
 * Status tones (success, warning, danger, info) are reserved for series that
 * mean good or bad, never for "series 4".
 */
export const chartTones = {
  pine: "var(--color-chart-2)",
  blue: "var(--color-chart-4)",
  green: "var(--color-chart-5)",
  sun: "var(--color-chart-3)",
  pink: "var(--color-chart-1)",
  /** The one series or mark a person must look at. */
  highlight: "var(--color-chart-1)",
  ink: "var(--color-foreground)",
  /** De-emphasis: context series behind the one that matters. */
  muted: "var(--color-muted-foreground)",
  success: "var(--color-success)",
  warning: "var(--color-warning)",
  danger: "var(--color-destructive)",
  info: "var(--color-info)",
  /** @deprecated Use "pine". */
  steel: "var(--color-chart-2)",
  /** @deprecated Use "muted". */
  slate: "var(--color-muted-foreground)",
} as const;

export type ChartTone = keyof typeof chartTones;

/** The fixed categorical order. Slots 6 to 8 reuse the first three hues with a texture, never a generated hue. */
export const chartCategoricalOrder = ["pine", "blue", "green", "sun", "pink"] as const satisfies readonly ChartTone[];

/**
 * The order for forms where any two marks can touch (scatter, radar,
 * treemap): pine, blue, sun pass the all-pairs checks in both themes
 * (ΔE 15.0 dark / 16.8 light simulated, 15.4 / 19.0 normal). These forms
 * carry three groups; fold the rest into "Other".
 */
export const chartAllPairsOrder = ["pine", "blue", "sun"] as const satisfies readonly ChartTone[];

/** Most series a categorical chart carries. Past this, fold the tail into "Other". */
export const CHART_MAX_SERIES = 8;

/** A one-hue ramp for magnitude (heatmaps): step 0 is near the surface, step 1 is the full tone. */
export function sequentialColor(t: number, tone: ChartTone = "pine"): string {
  const pct = Math.round(12 + Math.min(1, Math.max(0, t)) * 88);
  return `color-mix(in oklab, ${chartTones[tone]} ${pct}%, var(--chart-surface, var(--color-card)))`;
}

/** Two arms and a neutral midpoint, for values either side of a baseline. t runs from -1 to 1. */
export function divergingColor(t: number, negative: ChartTone = "pink", positive: ChartTone = "blue"): string {
  const v = Math.min(1, Math.max(-1, t));
  const mid = "color-mix(in oklab, var(--color-foreground) 15%, var(--chart-surface, var(--color-card)))";
  if (Math.abs(v) < 0.04) return mid;
  const pct = Math.round(18 + Math.abs(v) * 82);
  return `color-mix(in oklab, ${chartTones[v < 0 ? negative : positive]} ${pct}%, ${mid})`;
}

/** The grey a de-emphasised mark takes when one mark is highlighted. */
export const chartContextColor = "color-mix(in oklab, var(--color-muted-foreground) 45%, var(--chart-surface, var(--color-card)))";

/* -------------------------------------------------------------------------- */
/* Config and context (the low-level API)                                      */
/* -------------------------------------------------------------------------- */

export type ChartConfig = Record<
  string,
  {
    /** Name for legends, tooltips and screen readers. */
    label: React.ReactNode;
    /** A token tone. Omit for the validated categorical order. */
    tone?: ChartTone;
    /** Optional icon shown instead of the colour swatch. */
    icon?: React.ComponentType<{ className?: string }>;
  }
>;

interface ChartContextValue {
  config: ChartConfig;
  /** Resolved colour per series key (and per alias key, e.g. a forecast segment). */
  colors?: Record<string, string>;
  /** Alias keys that stand for another series (forecast segments). */
  aliases?: Record<string, string>;
}

const ChartContext = React.createContext<ChartContextValue | null>(null);

export function useChart() {
  const context = React.use(ChartContext);
  if (!context) throw new Error("useChart must be used within <ChartContainer> or a Kairos chart");
  return context;
}

/** The CSS colour of a series: its tone, or its slot in the categorical order. */
export function toneOf(config: ChartConfig, key: string): string | undefined {
  const entry = config[key];
  if (!entry) return undefined;
  if (entry.tone) return chartTones[entry.tone];
  const untoned = Object.keys(config).filter((k) => !config[k]!.tone);
  return chartTones[chartCategoricalOrder[untoned.indexOf(key) % chartCategoricalOrder.length]!];
}

/** A CSS-safe custom property name for a series key. */
export function chartVar(key: string): string {
  return `--color-${key.replace(/[^a-zA-Z0-9_-]/g, "_")}`;
}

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

/** Recharts internals tuned to the language: hairline grid, quiet sans ticks, no default outlines. */
export const chartSurfaceClasses = [
  "text-caption tabular-nums [--chart-surface:var(--color-card)]",
  "[&_.recharts-cartesian-axis-tick_text]:fill-muted-foreground [&_.recharts-polar-angle-axis-tick_text]:fill-muted-foreground [&_.recharts-polar-radius-axis-tick_text]:fill-muted-foreground",
  "[&_.recharts-cartesian-grid_line]:stroke-border [&_.recharts-polar-grid_line]:stroke-border [&_.recharts-polar-grid_polygon]:stroke-border [&_.recharts-polar-grid_circle]:stroke-border",
  "[&_.recharts-cartesian-axis-line]:stroke-rule",
  "[&_.recharts-curve.recharts-tooltip-cursor]:stroke-rule [&_.recharts-rectangle.recharts-tooltip-cursor]:fill-foreground/10",
  "[&_.recharts-layer]:outline-none [&_.recharts-surface]:outline-none [&_.recharts-wrapper]:outline-none [&_.recharts-sector]:outline-none",
].join(" ");

export const ChartTooltip = Tooltip;

export interface ChartTooltipContentProps extends Partial<Pick<TooltipContentProps<number, string>, "active" | "payload" | "label">> {
  className?: string;
  /** Series key: "line" (default, a short stroke), "dot" or "dashed". */
  indicator?: "dot" | "line" | "dashed";
  hideLabel?: boolean;
  hideIndicator?: boolean;
  /** Format the heading (usually the x value). */
  labelFormatter?: (label: React.ReactNode) => React.ReactNode;
  /** Format each value, e.g. as money or tokens. */
  valueFormatter?: (value: number | string, key: string) => React.ReactNode;
  /** Add each value's share of the row total, for 100% stacks. */
  showShare?: boolean;
  /** Add a total row. */
  showTotal?: boolean;
  /** Label of the total row. Default "Total". */
  totalLabel?: string;
}

type TooltipItem = NonNullable<ChartTooltipContentProps["payload"]>[number];

/**
 * The tooltip surface. The value leads and the series name follows: the
 * reader already has the series and wants the number.
 */
export function ChartTooltipContent({
  active,
  payload,
  label,
  className,
  indicator = "line",
  hideLabel = false,
  hideIndicator = false,
  labelFormatter,
  valueFormatter,
  showShare = false,
  showTotal = false,
  totalLabel = "Total",
}: ChartTooltipContentProps) {
  const { config, colors, aliases } = useChart();
  const { locale } = useLocale();
  if (!active || !payload?.length) return null;
  // Forecast segments arrive as alias keys: keep one row per real series.
  const rows: { key: string; item: TooltipItem }[] = [];
  for (const item of payload) {
    const raw = String(item.dataKey ?? item.name ?? "");
    const key = aliases?.[raw] ?? raw;
    if (item.value == null) continue;
    if (rows.some((r) => r.key === key)) continue;
    rows.push({ key, item });
  }
  const numeric = rows.map((r) => (Array.isArray(r.item.value) ? NaN : Number(r.item.value))).filter((n) => Number.isFinite(n));
  const total = numeric.reduce((a, b) => a + b, 0);
  const fmt = (value: number | string, key: string) => (valueFormatter ? valueFormatter(value, key) : typeof value === "number" ? formatNumber(value, locale) : value);
  return (
    <div
      data-slot="chart-tooltip"
      className={cn("grid min-w-36 gap-1.5 rounded-md border border-border bg-popover px-3 py-2 text-popover-foreground shadow-md", className)}
    >
      {!hideLabel && label != null && label !== "" ? (
        <div data-slot="chart-tooltip-label" className="text-caption text-muted-foreground">
          {labelFormatter ? labelFormatter(label) : label}
        </div>
      ) : null}
      <div className="grid gap-1">
        {rows.map(({ key, item }) => {
          const entry = config[key];
          const color = colors?.[key] ?? toneOf(config, key) ?? item.color;
          const Icon = entry?.icon;
          const value = item.value as unknown;
          const shown = Array.isArray(value) ? value.map((v) => fmt(v as number, key)).reduce<React.ReactNode[]>((acc, v, i) => (i ? [...acc, " – ", v] : [v]), []) : fmt(value as number, key);
          return (
            <div key={key} data-slot="chart-tooltip-item" className="flex items-center gap-2 text-body-sm">
              {Icon ? (
                <Icon className="size-3 text-muted-foreground" />
              ) : !hideIndicator ? (
                <span
                  aria-hidden="true"
                  className={cn(
                    "shrink-0",
                    indicator === "dot" && "size-2 rounded-xs bg-(--swatch)",
                    indicator === "line" && "h-0.5 w-3 rounded-full bg-(--swatch)",
                    indicator === "dashed" && "h-0 w-3 border-t-2 border-dashed border-(--swatch)",
                  )}
                  style={{ "--swatch": color } as React.CSSProperties}
                />
              ) : null}
              <span className="font-mono text-code font-medium tabular-nums text-foreground">{shown}</span>
              {showShare && total ? (
                <span className="font-mono text-caption tabular-nums text-muted-foreground">{formatPercent(Number(value) / total, locale)}</span>
              ) : null}
              <span className="ml-auto ps-3 text-muted-foreground">{entry?.label ?? item.name}</span>
            </div>
          );
        })}
        {showTotal && rows.length > 1 ? (
          <div data-slot="chart-tooltip-total" className="mt-0.5 flex items-center gap-2 border-t border-border pt-1.5 text-body-sm">
            <span className="font-mono text-code font-medium tabular-nums text-foreground">{fmt(total, "total")}</span>
            <span className="ml-auto ps-3 text-muted-foreground">{totalLabel}</span>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export const ChartLegend = Legend;

export interface ChartLegendContentProps extends React.ComponentProps<"ul"> {
  payload?: readonly LegendPayload[];
  verticalAlign?: "top" | "middle" | "bottom";
  hideIcon?: boolean;
}

/** Recharts legend content: a swatch and a label per series, never colour alone. */
export function ChartLegendContent({ payload, verticalAlign = "bottom", hideIcon = false, className, ...props }: ChartLegendContentProps) {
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
/* Series, textures and formatting (shared by the ready-made charts)           */
/* -------------------------------------------------------------------------- */

export interface ChartSeriesOptions {
  /** Name in legends, tooltips, the data table and the spoken summary. */
  label: string;
  /** Token tone. Omit to take the next slot of the categorical order. */
  tone?: ChartTone;
}

/** Series keyed by the data field they read: `{ revenue: { label: "Revenue" } }`. */
export type ChartSeries<Extra = object> = Record<string, ChartSeriesOptions & Extra>;

export type ChartPattern = "solid" | "diagonal" | "diagonal-reverse" | "dots" | "cross" | "diagonal-wide" | "diagonal-reverse-wide" | "grid";
const patternOrder: readonly ChartPattern[] = ["solid", "diagonal", "diagonal-reverse", "dots", "cross", "diagonal-wide", "diagonal-reverse-wide", "grid"];

export interface ResolvedSeries {
  key: string;
  label: string;
  /** CSS colour (a token var or a color-mix of tokens). */
  color: string;
  /** Texture drawn over the colour, so identity never rests on colour alone. */
  pattern: ChartPattern;
  /** 0-based position in the series list. */
  slot: number;
}

/**
 * Gives each series its colour and texture. Untoned series take the
 * categorical order; slots 6 to 8 repeat the first hues with a texture
 * (composite encoding). With `texture` on, every slot after the first gets
 * its own texture: the default once a chart has more than two series.
 */
export function resolveSeries(series: ChartSeries, texture: boolean | "auto" = "auto", order: "categorical" | "all-pairs" = "categorical"): ResolvedSeries[] {
  const keys = Object.keys(series);
  const textured = texture === "auto" ? keys.length > 2 : texture;
  const tones: readonly ChartTone[] = order === "all-pairs" ? chartAllPairsOrder : chartCategoricalOrder;
  let untoned = 0;
  return keys.map((key, slot) => {
    const entry = series[key]!;
    const tone = entry.tone ?? tones[untoned++ % tones.length]!;
    const forced = !entry.tone && untoned > tones.length;
    const pattern = textured || forced ? patternOrder[slot % patternOrder.length]! : "solid";
    return { key, label: entry.label, color: chartTones[tone], pattern: forced && pattern === "solid" ? "diagonal" : pattern, slot };
  });
}

/** Element id of a series texture inside one chart. */
export function patternId(chartId: string, key: string) {
  return `${chartId}-p-${key.replace(/[^a-zA-Z0-9_-]/g, "_")}`;
}

/** The fill of a mark: its colour, or its texture when it has one. */
export function seriesFill(chartId: string, s: Pick<ResolvedSeries, "key" | "color" | "pattern">) {
  return s.pattern === "solid" ? s.color : `url(#${patternId(chartId, s.key)})`;
}

function PatternMarks({ pattern }: { pattern: ChartPattern }) {
  const ink = { stroke: "var(--chart-surface, var(--color-card))", strokeOpacity: 0.6, strokeWidth: 1.5 } as const;
  switch (pattern) {
    case "diagonal":
    case "diagonal-reverse":
      return <line x1="0" y1="0" x2="0" y2="6" {...ink} />;
    case "diagonal-wide":
    case "diagonal-reverse-wide":
      return <line x1="0" y1="0" x2="0" y2="9" {...ink} strokeWidth={2.5} />;
    case "dots":
      return <circle cx="3" cy="3" r="1.25" fill="var(--chart-surface, var(--color-card))" fillOpacity={0.6} />;
    case "cross":
      return (
        <>
          <line x1="0" y1="0" x2="0" y2="6" {...ink} />
          <line x1="0" y1="0" x2="6" y2="0" {...ink} />
        </>
      );
    case "grid":
      return <rect x="2" y="2" width="2" height="2" fill="var(--chart-surface, var(--color-card))" fillOpacity={0.6} />;
    default:
      return null;
  }
}

function patternSize(p: ChartPattern) {
  return p === "diagonal-wide" || p === "diagonal-reverse-wide" ? 9 : 6;
}
function patternAngle(p: ChartPattern) {
  if (p === "diagonal" || p === "diagonal-wide" || p === "cross") return 45;
  if (p === "diagonal-reverse" || p === "diagonal-reverse-wide") return 135;
  return 0;
}

/** `<defs>` with one texture per series. Render it inside the chart's `<svg>`. */
export function ChartPatterns({ id, series }: { id: string; series: readonly Pick<ResolvedSeries, "key" | "color" | "pattern">[] }) {
  const textured = series.filter((s) => s.pattern !== "solid");
  if (!textured.length) return null;
  return (
    <defs>
      {textured.map((s) => {
        const size = patternSize(s.pattern);
        return (
          <pattern
            key={s.key}
            id={patternId(id, s.key)}
            patternUnits="userSpaceOnUse"
            width={size}
            height={size}
            patternTransform={`rotate(${patternAngle(s.pattern)})`}
          >
            <rect width={size} height={size} fill={s.color} />
            <PatternMarks pattern={s.pattern} />
          </pattern>
        );
      })}
    </defs>
  );
}

export interface ChartSwatchProps extends React.ComponentProps<"svg"> {
  color: string;
  pattern?: ChartPattern;
  /** "rect" for bars and areas, "line" for lines, "dashed" for forecasts and references; point shapes for scatter. */
  shape?: "rect" | "line" | "dashed" | "circle" | "square" | "diamond" | "triangle";
}

/** The key next to a legend entry: it mirrors the mark, texture included. */
export function ChartSwatch({ color, pattern = "solid", shape = "rect", className, ...props }: ChartSwatchProps) {
  const id = React.useId().replace(/:/g, "");
  if (shape === "line" || shape === "dashed") {
    return (
      <svg data-slot="chart-swatch" aria-hidden="true" viewBox="0 0 14 10" className={cn("h-2.5 w-3.5 shrink-0", className)} {...props}>
        <line x1="1" y1="5" x2="13" y2="5" stroke={color} strokeWidth={2} strokeLinecap="round" strokeDasharray={shape === "dashed" ? "3 3" : undefined} />
      </svg>
    );
  }
  return (
    <svg data-slot="chart-swatch" aria-hidden="true" viewBox="0 0 10 10" className={cn("size-2.5 shrink-0", className)} {...props}>
      <ChartPatterns id={id} series={[{ key: "s", color, pattern }]} />
      {shape === "circle" ? (
        <circle cx="5" cy="5" r="5" fill={seriesFill(id, { key: "s", color, pattern })} />
      ) : shape === "diamond" ? (
        <path d="M5 0L10 5L5 10L0 5Z" fill={color} />
      ) : shape === "triangle" ? (
        <path d="M5 0.5L10 9.5H0Z" fill={color} />
      ) : shape === "square" ? (
        <rect x="1" y="1" width="8" height="8" rx="1" fill={color} />
      ) : (
        <rect width="10" height="10" rx="2" fill={seriesFill(id, { key: "s", color, pattern })} />
      )}
    </svg>
  );
}

export type ChartFormat =
  | "number"
  | "compact"
  | "percent"
  | "currency"
  | { style: "currency"; currency?: string; compact?: boolean; maximumFractionDigits?: number }
  | { style: "unit"; unit: string; compact?: boolean }
  | Intl.NumberFormatOptions;

export type ChartValueFormatter = (value: number) => string;

/**
 * One number formatter for a chart, from LocaleProvider. "percent" reads
 * ratios (0.12 → 12%); "currency" uses the provider's currency.
 */
export function useChartFormatter(valueFormatter?: ChartValueFormatter, format: ChartFormat = "number"): ChartValueFormatter {
  const { locale, currency } = useLocale();
  return React.useMemo(() => {
    if (valueFormatter) return valueFormatter;
    if (format === "number") return (n: number) => formatNumber(n, locale, { maximumFractionDigits: 2 });
    if (format === "compact") return (n: number) => formatCompact(n, locale);
    if (format === "percent") return (n: number) => formatPercent(n, locale);
    if (format === "currency") return (n: number) => formatCurrency(n, currency, locale, { maximumFractionDigits: Math.abs(n) >= 1000 ? 0 : undefined });
    if ("style" in format && format.style === "currency" && "compact" in format) {
      const f = format as { currency?: string; compact?: boolean; maximumFractionDigits?: number };
      return (n: number) => formatCurrency(n, f.currency ?? currency, locale, { compact: f.compact, maximumFractionDigits: f.maximumFractionDigits });
    }
    if ("style" in format && format.style === "unit" && "unit" in format) {
      const f = format as { unit: string; compact?: boolean };
      return (n: number) => formatNumber(n, locale, { style: "unit", unit: f.unit, unitDisplay: "short", maximumFractionDigits: 1, ...(f.compact ? { notation: "compact" } : {}) });
    }
    const options = { ...(format as Intl.NumberFormatOptions) };
    if (options.style === "currency" && !options.currency) options.currency = currency;
    return (n: number) => formatNumber(n, locale, options);
  }, [valueFormatter, format, locale, currency]);
}

/** Short axis ticks: compact once the axis reaches 10,000, in full below. */
export function useAxisFormatter(format: ChartValueFormatter, max: number): ChartValueFormatter {
  const { locale } = useLocale();
  return React.useCallback((n: number) => (Math.abs(max) >= 10_000 ? formatCompact(n, locale) : format(n)), [format, max, locale]);
}

/** Turns an index value (a date, a number, a string) into words for labels and summaries. */
export function defaultIndexFormatter(value: unknown, locale: string): string {
  if (value instanceof Date) return new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(value);
  if (typeof value === "number") return formatNumber(value, locale);
  return String(value ?? "");
}

function lowerFirst(text: string) {
  // Keep acronyms (MRR, CPU) as written.
  return /^[A-Z][A-Z0-9]/.test(text) ? text : text.charAt(0).toLowerCase() + text.slice(1);
}

export interface DescribeChartOptions {
  /** "Bar chart", "Line chart"… */
  kind: string;
  /** What it shows: "Revenue by month". */
  label?: string;
  data: readonly Record<string, unknown>[];
  /** The category field. */
  index?: string;
  series: readonly { key: string; label: string }[];
  format: ChartValueFormatter;
  indexFormatter?: (value: unknown) => string;
  locale: string;
  /** Sentence appended at the end, e.g. a reference line. */
  extra?: string;
  /** A different formatter per series (a rate on a second axis). */
  formatFor?: (key: string) => ChartValueFormatter | undefined;
}

/**
 * The spoken summary of a chart, built from its data:
 * "Bar chart, revenue by month, highest March 12,400 €, lowest August 7,100 €."
 */
export function describeChart({ kind, label, data, index, series, format: baseFormat, indexFormatter, locale, extra, formatFor }: DescribeChartOptions): string {
  const name = (row: Record<string, unknown>) => (indexFormatter ?? ((v: unknown) => defaultIndexFormatter(v, locale)))(index ? row[index] : undefined);
  const title = label ?? formatList(series.map((s) => s.label), locale);
  const head = `${kind}, ${label ? lowerFirst(title) : title}`;
  if (!data.length) return `${head}, no data.`;
  const extremes = (key: string) => {
    const format = formatFor?.(key) ?? baseFormat;
    let hi: Record<string, unknown> | undefined;
    let lo: Record<string, unknown> | undefined;
    for (const row of data) {
      const v = Number(row[key]);
      if (!Number.isFinite(v)) continue;
      if (!hi || v > Number(hi[key])) hi = row;
      if (!lo || v < Number(lo[key])) lo = row;
    }
    if (!hi || !lo) return "";
    const h = `highest ${name(hi)} ${format(Number(hi[key]))}`;
    return hi === lo ? h : `${h}, lowest ${name(lo)} ${format(Number(lo[key]))}`;
  };
  const range = index && data.length > 1 ? `, ${data.length} points from ${name(data[0]!)} to ${name(data[data.length - 1]!)}` : "";
  const tail = extra ? ` ${extra}` : "";
  if (series.length === 1) return `${head}${range}, ${extremes(series[0]!.key)}.${tail}`;
  const parts = series.slice(0, 4).map((s) => `${s.label}: ${extremes(s.key)}`);
  const more = series.length > 4 ? ` And ${series.length - 4} more series in the data table.` : "";
  return `${head}${range}. ${parts.join(". ")}.${more}${tail}`;
}

/** True when motion should stop: a `data-motion="reduced|off"` ancestor or the OS setting. */
export function useChartReducedMotion(ref?: React.RefObject<Element | null>): boolean {
  const [reduced, setReduced] = React.useState(false);
  React.useEffect(() => {
    const read = () => {
      const tier = (ref?.current ?? document.documentElement).closest("[data-motion]")?.getAttribute("data-motion");
      setReduced(tier === "reduced" || tier === "off" ? true : tier === "full" ? false : Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches));
    };
    read();
    const query = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    query?.addEventListener?.("change", read);
    return () => query?.removeEventListener?.("change", read);
  }, [ref]);
  return reduced;
}

/* -------------------------------------------------------------------------- */
/* Frame: summary, keyboard, tooltip, legend, table, states                    */
/* -------------------------------------------------------------------------- */

export interface ChartLegendItem {
  key: string;
  label: string;
  color: string;
  pattern?: ChartPattern;
  shape?: ChartSwatchProps["shape"];
  /** Formatted value shown after the label (donut and pie legends). */
  value?: string;
  /** Formatted share shown after the value. */
  share?: string;
}

export interface ChartLegendListProps extends React.ComponentProps<"ul"> {
  items: readonly ChartLegendItem[];
  /** Key of the entry to emphasise (the hovered or focused one). */
  activeKey?: string | null;
  /** "row" wraps entries in a line; "column" stacks them with values aligned. */
  layout?: "row" | "column";
}

/** A legend in HTML: a swatch that mirrors the mark, a label, optionally a value and share. */
export function ChartLegendList({ items, activeKey, layout = "row", className, ...props }: ChartLegendListProps) {
  return (
    <ul
      data-slot="chart-legend"
      data-layout={layout}
      className={cn(layout === "row" ? "flex flex-wrap items-center gap-x-4 gap-y-1.5" : "grid gap-1.5", className)}
      {...props}
    >
      {items.map((item) => (
        <li
          key={item.key}
          data-slot="chart-legend-item"
          data-active={activeKey === item.key || undefined}
          data-inactive={(activeKey != null && activeKey !== item.key) || undefined}
          className={cn(
            "flex min-w-0 items-center gap-2 text-body-sm text-muted-foreground transition-opacity motion-hover data-active:text-foreground data-inactive:opacity-60",
            layout === "column" && "justify-between",
          )}
        >
          <span className="flex min-w-0 items-center gap-2">
            <ChartSwatch color={item.color} pattern={item.pattern} shape={item.shape} />
            <span className="truncate">{item.label}</span>
          </span>
          {item.value != null ? (
            <span className="flex shrink-0 items-baseline gap-2 ps-2">
              <span className="font-mono text-code tabular-nums text-foreground">{item.value}</span>
              {item.share != null ? <span className="w-12 text-end font-mono text-caption tabular-nums text-muted-foreground">{item.share}</span> : null}
            </span>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

export interface ChartTableData {
  /** Column headings, the first one names the rows. */
  columns: readonly string[];
  /** Pre-formatted cells, one array per row. */
  rows: readonly (readonly string[])[];
}

export interface ChartDataTableProps extends React.ComponentProps<"table"> {
  caption: string;
  table: ChartTableData;
}

/** The chart's numbers as a plain table: the equivalent for screen readers, keyboards and anyone who wants exact values. */
export function ChartDataTable({ caption, table, className, ...props }: ChartDataTableProps) {
  return (
    <table data-slot="chart-table" className={cn("w-full border-collapse text-body-sm", className)} {...props}>
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr className="border-b border-border">
          {table.columns.map((c, i) => (
            <th key={c + i} scope="col" className={cn("px-2 py-1.5 text-caption text-muted-foreground", i === 0 ? "text-start" : "text-end")}>
              {c}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {table.rows.map((row, r) => (
          <tr key={r} className="border-b border-border last:border-0">
            {row.map((cell, i) =>
              i === 0 ? (
                <th key={i} scope="row" className="px-2 py-1.5 text-start font-normal text-foreground">
                  {cell}
                </th>
              ) : (
                <td key={i} className="px-2 py-1.5 text-end font-mono text-code tabular-nums text-foreground">
                  {cell}
                </td>
              ),
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export interface ChartFrameProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** The spoken summary: the plot's accessible name. */
  summary: string;
  /** Caption for the data table, usually the chart's label. */
  tableCaption: string;
  table: ChartTableData;
  /** The plot (a ResponsiveContainer or an SVG). */
  children: React.ReactNode;
  /** Plot height in px. Use "auto" for plots that size themselves (heatmap, bar list). */
  height?: number | "auto";
  legend?: React.ReactNode;
  /** "side" puts the legend beside the plot when there is room (donut, radial bars). */
  legendPosition?: "top" | "bottom" | "side";
  loading?: boolean;
  /** No data: shows the empty message instead of a plot. */
  empty?: boolean;
  emptyMessage?: React.ReactNode;
  /** Number of keyboard-reachable points. 0 turns keyboard navigation off. */
  points?: number;
  /** Index step for each arrow: x for Left/Right, y for Up/Down. Default 1 and 1. */
  step?: { x: number; y: number };
  activeIndex: number | null;
  onActiveIndexChange: (index: number | null) => void;
  /** Words read when a point gets focus, e.g. "March, revenue 12,400 €". */
  describePoint?: (index: number) => string;
  /** Tooltip shown while a point is reached by keyboard. */
  keyboardTooltip?: React.ReactNode;
  /**
   * Where that tooltip points, in px from the plot's top-left. Leave it
   * undefined to anchor on the mark carrying `data-chart-index` = the index.
   */
  keyboardAnchor?: { x: number; y: number } | null;
  /** Show the tooltip for pointer hover too (charts that manage hover themselves). */
  pointerTooltip?: boolean;
  /** Show the "Show data as table" toggle. Default true. */
  tableToggle?: boolean;
}

/**
 * The accessible shell every Kairos chart shares: the plot is an image whose
 * name is a summary built from the data; arrow keys walk the data points
 * with a tooltip and a spoken readout; a "Show data as table" toggle (hidden
 * until focused) opens the numbers as a table. It also owns the loading,
 * refetching and empty states.
 */
export function ChartFrame({
  summary,
  tableCaption,
  table,
  children,
  height = 260,
  legend,
  legendPosition = "bottom",
  loading = false,
  empty = false,
  emptyMessage = "No data for this period",
  points = 0,
  step = { x: 1, y: 1 },
  activeIndex,
  onActiveIndexChange,
  describePoint,
  keyboardTooltip,
  keyboardAnchor,
  pointerTooltip = false,
  tableToggle = true,
  className,
  ...props
}: ChartFrameProps) {
  const [tableOpen, setTableOpen] = React.useState(false);
  const [keyboard, setKeyboard] = React.useState(false);
  const [plotWidth, setPlotWidth] = React.useState(0);
  const plotRef = React.useRef<HTMLDivElement>(null);
  const uid = React.useId();
  const hintId = `${uid}-hint`;
  const tableId = `${uid}-table`;
  const state = loading && empty ? "loading" : empty ? "empty" : loading ? "refreshing" : "ready";
  const navigable = points > 0 && (state === "ready" || state === "refreshing");

  const move = (next: number) => {
    const clamped = Math.max(0, Math.min(points - 1, next));
    setKeyboard(true);
    setPlotWidth(plotRef.current?.clientWidth ?? 0);
    onActiveIndexChange(clamped);
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!navigable) return;
    const current = activeIndex;
    const from = (delta: number) => (current == null ? (delta > 0 ? 0 : points - 1) : current + delta);
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    switch (event.key) {
      case "ArrowRight":
        move(from(rtl ? -step.x : step.x));
        break;
      case "ArrowLeft":
        move(from(rtl ? step.x : -step.x));
        break;
      case "ArrowDown":
        move(from(step.y));
        break;
      case "ArrowUp":
        move(from(-step.y));
        break;
      case "Home":
        move(0);
        break;
      case "End":
        move(points - 1);
        break;
      case "Escape":
        if (current == null) return;
        setKeyboard(false);
        onActiveIndexChange(null);
        break;
      default:
        return;
    }
    event.preventDefault();
  };

  const legendNode = legend && state !== "loading" && state !== "empty" ? legend : null;
  const [domAnchor, setDomAnchor] = React.useState<{ x: number; y: number } | null>(null);
  React.useLayoutEffect(() => {
    if (keyboardAnchor !== undefined || activeIndex == null) return setDomAnchor(null);
    const plot = plotRef.current;
    const mark = plot?.querySelector(`[data-chart-index="${activeIndex}"]`);
    if (!plot || !mark) return setDomAnchor(null);
    const p = plot.getBoundingClientRect();
    const m = mark.getBoundingClientRect();
    setPlotWidth(plot.clientWidth);
    setDomAnchor({ x: m.right - p.left, y: Math.max(0, m.top - p.top) });
  }, [activeIndex, keyboardAnchor]);
  const showTooltip = activeIndex != null && (keyboard || pointerTooltip);
  const anchor = showTooltip ? (keyboardAnchor === undefined ? domAnchor : keyboardAnchor) : null;
  const flip = anchor ? anchor.x > plotWidth / 2 : false;

  return (
    <div
      data-slot="chart-frame"
      data-state={state}
      className={cn("grid min-w-0 gap-3 [--chart-surface:var(--color-card)]", className)}
      {...props}
    >
      {legendPosition === "top" ? legendNode : null}
      <div className={cn("min-w-0", legendPosition === "side" && "@container")}>
      <div className={cn(legendPosition === "side" && legendNode && "grid items-center gap-5 @md:grid-cols-[minmax(0,1fr)_minmax(12rem,18rem)]")}>
      <div className="relative min-w-0">
        {state === "empty" ? (
          <div
            data-slot="chart-empty"
            role="img"
            aria-label={`${summary.split(",")[0]}: ${typeof emptyMessage === "string" ? emptyMessage : "no data"}`}
            className="grid place-items-center rounded-xl border-2 border-dashed border-border px-6 text-center text-body-sm text-muted-foreground"
            style={{ height: height === "auto" ? 160 : height }}
          >
            {emptyMessage}
          </div>
        ) : state === "loading" ? (
          <div
            data-slot="chart-loading"
            role="img"
            aria-busy="true"
            aria-label="Loading chart data"
            className="flex items-end gap-2 rounded-xl px-2 pb-2"
            style={{ height: height === "auto" ? 160 : height }}
          >
            {[0.45, 0.7, 0.55, 0.85, 0.6, 0.75, 0.4, 0.65].map((h, i) => (
              <span key={i} aria-hidden="true" className="flex-1 rounded-t-xs bg-foreground/15" style={{ height: `${h * 100}%` }} />
            ))}
          </div>
        ) : (
          <div
            ref={plotRef}
            data-slot="chart-plot"
            role="img"
            aria-label={summary}
            aria-describedby={navigable ? hintId : undefined}
            aria-busy={state === "refreshing" || undefined}
            tabIndex={navigable ? 0 : undefined}
            onKeyDown={onKeyDown}
            onBlur={() => {
              if (keyboard) onActiveIndexChange(null);
              setKeyboard(false);
            }}
            onPointerMove={() => {
              if (keyboard) setKeyboard(false);
            }}
            className={cn(
              "relative min-w-0 rounded-lg focus-ring transition-opacity motion-hover",
              state === "refreshing" && "opacity-50",
              chartSurfaceClasses,
            )}
            style={height === "auto" ? undefined : { height }}
          >
            {children}
          </div>
        )}
        {anchor && keyboardTooltip ? (
          <div
            data-slot="chart-keyboard-tooltip"
            aria-hidden="true"
            className="pointer-events-none absolute z-10"
            style={{ top: Math.max(0, anchor.y), ...(flip ? { right: Math.max(0, plotWidth - anchor.x + 12) } : { left: anchor.x + 12 }) }}
          >
            {keyboardTooltip}
          </div>
        ) : null}
        {navigable ? (
          <>
            <p id={hintId} className="sr-only">
              Arrow keys move between data points. Escape clears the selection.
            </p>
            <div data-slot="chart-live" aria-live="polite" aria-atomic="true" className="sr-only">
              {keyboard && activeIndex != null && describePoint ? describePoint(activeIndex) : ""}
            </div>
          </>
        ) : null}
      </div>
      {legendPosition === "side" ? legendNode : null}
      </div>
      </div>
      {legendPosition === "bottom" ? legendNode : null}
      {tableToggle && state !== "loading" && state !== "empty" ? (
        <div data-slot="chart-table-region" className={cn(!tableOpen && "h-0")}>
          <button
            type="button"
            data-slot="chart-table-toggle"
            aria-expanded={tableOpen}
            aria-controls={tableId}
            onClick={() => setTableOpen((o) => !o)}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-full border border-input bg-card px-3 text-label text-foreground pressable focus-ring hover:bg-accent",
              !tableOpen && "sr-only focus-visible:not-sr-only focus-visible:absolute",
            )}
          >
            <TableGlyph className="size-4" />
            {tableOpen ? "Hide table" : "Show data as table"}
          </button>
          <div id={tableId} hidden={!tableOpen} className="mt-3 max-h-80 overflow-auto rounded-lg border border-border">
            {tableOpen ? <ChartDataTable caption={tableCaption} table={table} /> : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function TableGlyph(props: React.ComponentProps<"svg">) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <rect x="2" y="3" width="12" height="10" rx="2" />
      <path d="M2 6.5h12M6 6.5V13" />
    </svg>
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
  anchorRef.current = onAnchor;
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

/** Provides series colours and labels to ChartTooltipContent inside a ready-made chart. */
export function ChartSeriesProvider({
  series,
  aliases,
  children,
}: {
  series: readonly ResolvedSeries[];
  aliases?: Record<string, string>;
  children: React.ReactNode;
}) {
  const value = React.useMemo<ChartContextValue>(() => {
    const config: ChartConfig = {};
    const colors: Record<string, string> = {};
    for (const s of series) {
      config[s.key] = { label: s.label };
      colors[s.key] = s.color;
    }
    return { config, colors, aliases };
  }, [series, aliases]);
  return <ChartContext value={value}>{children}</ChartContext>;
}

/** Shared props of the ready-made charts. */
export interface ChartBaseProps<T> extends Omit<React.ComponentProps<"div">, "children"> {
  data: readonly T[];
  /** What the chart shows, in sentence case: "Revenue by month". Feeds the spoken summary and the table caption. */
  label?: string;
  /** Overrides the generated summary entirely. */
  "aria-label"?: string;
  /** Format values (axis, tooltip, labels, table, summary). Wins over `format`. */
  valueFormatter?: ChartValueFormatter;
  /** Preset formats through LocaleProvider: "number", "compact", "percent" (ratios), "currency" or Intl options. */
  format?: ChartFormat;
  /** Format the category value (dates, ids). */
  indexFormatter?: (value: unknown) => string;
  /** Plot height in px. Default 260. */
  height?: number;
  /** Legend placement, or false to hide it. Default: shown at the bottom when there are two or more series. */
  legend?: boolean | "top" | "bottom";
  /** Show the hover and keyboard tooltip. Default true. */
  tooltip?: boolean;
  /** Data is loading: a quiet placeholder, or the last render dimmed while refetching. */
  loading?: boolean;
  /** Shown when `data` is empty. */
  emptyMessage?: React.ReactNode;
  /** Textures over fills so identity never rests on colour alone. Default "auto": on past two series. */
  texture?: boolean | "auto";
  /** Animate marks in. Always off under reduced motion. Default true. */
  animate?: boolean;
  /** Size used before the container is measured (server render, tests). */
  initialDimension?: { width: number; height: number };
}

/* -------------------------------------------------------------------------- */
/* Shared plumbing for the category charts (bar, line, area, combo)            */
/* -------------------------------------------------------------------------- */

export interface ChartReference {
  /** Where the line sits, on the value axis (or the category axis with axis "x"). */
  value: number | string;
  /** Its name, printed at the end of the line with the value: "Target 40,000". */
  label: string;
  axis?: "x" | "y";
}

export interface ChartBand {
  from: number | string;
  to: number | string;
  label: string;
  axis?: "x" | "y";
}

export interface UseCartesianChartOptions<T> {
  kind: string;
  data: readonly T[];
  index: string;
  series: ChartSeries;
  label?: string;
  ariaLabel?: string;
  valueFormatter?: ChartValueFormatter;
  format?: ChartFormat;
  indexFormatter?: (value: unknown) => string;
  texture?: boolean | "auto";
  animate?: boolean;
  legend?: boolean | "top" | "bottom";
  /** Swatch shape per series key (line for lines, rect for bars and areas). */
  swatch?: (key: string) => ChartSwatchProps["shape"];
  /** Extra sentence for the summary. */
  extra?: string;
  /** Tooltip extras for the keyboard tooltip. */
  tooltipProps?: Partial<ChartTooltipContentProps>;
  /** A different formatter per series (a rate on a second axis). */
  formatFor?: (key: string) => ChartValueFormatter | undefined;
  /** Colour order: "all-pairs" for forms where any two series touch (radar). */
  order?: "categorical" | "all-pairs";
}

/** The state and derived values every category chart needs. */
export function useCartesianChart<T>({
  kind,
  data,
  index,
  series,
  label,
  ariaLabel,
  valueFormatter,
  format,
  indexFormatter,
  texture = "auto",
  animate = true,
  legend,
  swatch = () => "rect",
  extra,
  tooltipProps,
  formatFor,
  order = "categorical",
}: UseCartesianChartOptions<T>) {
  const { locale } = useLocale();
  const rows = data as unknown as readonly Record<string, unknown>[];
  const resolved = React.useMemo(() => resolveSeries(series, texture, order), [series, texture, order]);
  const fmt = useChartFormatter(valueFormatter, format);
  const fmtOf = React.useCallback((key: string) => formatFor?.(key) ?? fmt, [formatFor, fmt]);
  const idxFmt = React.useCallback((v: unknown) => (indexFormatter ? indexFormatter(v) : defaultIndexFormatter(v, locale)), [indexFormatter, locale]);
  const [active, setActive] = React.useState<number | null>(null);
  const [anchor, setAnchor] = React.useState<{ x: number; y: number } | null>(null);
  const reduced = useChartReducedMotion();
  const id = React.useId().replace(/:/g, "");
  const summary =
    ariaLabel ?? describeChart({ kind, label, data: rows, index, series: resolved, format: fmt, indexFormatter: idxFmt, locale, extra, formatFor });
  const table: ChartTableData = React.useMemo(
    () => ({
      columns: [index.charAt(0).toUpperCase() + index.slice(1), ...resolved.map((s) => s.label)],
      rows: rows.map((row) => [idxFmt(row[index]), ...resolved.map((s) => (row[s.key] == null ? "–" : Array.isArray(row[s.key]) ? (row[s.key] as number[]).map(fmtOf(s.key)).join(" – ") : fmtOf(s.key)(Number(row[s.key]))))]),
    }),
    [rows, index, resolved, fmtOf, idxFmt],
  );
  const describePoint = (i: number) => {
    const row = rows[i];
    if (!row) return "";
    const values = resolved.filter((s) => row[s.key] != null).map((s) => `${s.label} ${Array.isArray(row[s.key]) ? (row[s.key] as number[]).map(fmtOf(s.key)).join(" to ") : fmtOf(s.key)(Number(row[s.key]))}`);
    return `${idxFmt(row[index])}: ${values.join(", ")}. ${i + 1} of ${rows.length}.`;
  };
  const activeRow = active != null ? rows[active] : undefined;
  const keyboardTooltip = activeRow ? (
    <ChartSeriesProvider series={resolved}>
    <ChartTooltipContent
      active
      label={idxFmt(activeRow[index])}
      payload={resolved
        .filter((s) => activeRow[s.key] != null)
        .map((s) => ({ dataKey: s.key, name: s.label, value: activeRow[s.key] as number, color: s.color, payload: activeRow }) as unknown as TooltipItem)}
      valueFormatter={(v, key) => fmtOf(key)(Number(v))}
      {...tooltipProps}
    />
    </ChartSeriesProvider>
  ) : null;
  const showLegend = legend === undefined ? resolved.length > 1 : legend !== false;
  const legendNode = showLegend ? (
    <ChartLegendList items={resolved.map((s) => ({ key: s.key, label: s.label, color: s.color, pattern: s.pattern, shape: swatch(s.key) }))} />
  ) : null;
  return {
    id,
    rows,
    resolved,
    fmt,
    idxFmt,
    active,
    setActive,
    anchor,
    setAnchor,
    animate: animate && !reduced,
    summary,
    table,
    describePoint,
    keyboardTooltip,
    legendNode,
    legendPosition: (legend === "top" ? "top" : "bottom") as "top" | "bottom",
    activeValue: activeRow ? activeRow[index] : null,
  };
}

/** Width for a category axis that holds labels like "Accessories": an estimate, clamped. */
export function categoryAxisWidth(labels: readonly string[], min = 40, max = 160) {
  const longest = labels.reduce((m, l) => Math.max(m, l.length), 0);
  return Math.max(min, Math.min(max, Math.round(longest * 6.6 + 12)));
}

/** Width for a value axis from its formatted extremes. */
export function valueAxisWidth(format: ChartValueFormatter, values: readonly number[]) {
  const finite = values.filter((v) => Number.isFinite(v));
  if (!finite.length) return 40;
  const longest = [Math.max(...finite), Math.min(...finite)].map((v) => format(v).length).reduce((a, b) => Math.max(a, b), 0);
  return Math.max(32, Math.min(96, Math.round(longest * 7 + 10)));
}

/**
 * The path of a bar: 4px rounded at the data end, square at the baseline.
 * `end` says which side is the data end.
 */
export function barPath(x: number, y: number, w: number, h: number, end: "top" | "bottom" | "left" | "right" | "none", radius = 4): string {
  const r = Math.max(0, Math.min(radius, w / 2, h / 2));
  const tl = end === "top" || end === "left" ? r : 0;
  const tr = end === "top" || end === "right" ? r : 0;
  const br = end === "bottom" || end === "right" ? r : 0;
  const bl = end === "bottom" || end === "left" ? r : 0;
  return [
    `M${x + tl},${y}`,
    `H${x + w - tr}`,
    tr ? `A${tr},${tr} 0 0 1 ${x + w},${y + tr}` : "",
    `V${y + h - br}`,
    br ? `A${br},${br} 0 0 1 ${x + w - br},${y + h}` : "",
    `H${x + bl}`,
    bl ? `A${bl},${bl} 0 0 1 ${x},${y + h - bl}` : "",
    `V${y + tl}`,
    tl ? `A${tl},${tl} 0 0 1 ${x + tl},${y}` : "",
    "Z",
  ].join(" ");
}

/** Shared tick props: quiet sans captions, no tick marks. */
export const chartTick = { fontSize: 12, fill: "var(--color-muted-foreground)" } as const;

/** Round axis ticks (0, 10K, 20K…) that cover min and max, zero included. */
export function niceTicks(min: number, max: number, count = 5, includeZero = true): number[] {
  let lo = includeZero ? Math.min(0, min) : min;
  let hi = includeZero ? Math.max(0, max) : max;
  if (lo === hi) hi = lo + 1;
  const raw = (hi - lo) / Math.max(1, count - 1);
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = ([1, 2, 2.5, 5, 10].find((m) => m * mag >= raw) ?? 10) * mag;
  lo = Math.floor(lo / step) * step;
  hi = Math.ceil(hi / step) * step;
  const ticks: number[] = [];
  for (let v = lo; v <= hi + step / 2; v += step) ticks.push(Math.round(v / step) * step);
  return ticks;
}

/** Room to keep at the plot's end for reference line names. */
export function referenceLabelWidth(labels: readonly string[]) {
  if (!labels.length) return 0;
  return Math.min(140, Math.round(labels.reduce((m, l) => Math.max(m, l.length), 0) * 6.4 + 12));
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
