"use client";

import * as React from "react";
import { CartesianGrid, ResponsiveContainer, Scatter, ScatterChart as RechartsScatterChart, Tooltip, XAxis, YAxis, ZAxis } from "recharts";
import {
  ChartFrame,
  ChartKeyboardCursor,
  ChartLegendList,
  chartAllPairsOrder,
  chartTick,
  chartTones,
  niceTicks,
  referenceLabelWidth,
  renderReferences,
  useAxisFormatter,
  useChartFormatter,
  useChartReducedMotion,
  valueAxisWidth,
  defaultChartLabels,
  type ChartBaseProps,
  type ChartLabels,
  type ChartFormat,
  type ChartReference,
  type ChartTone,
  type ChartValueFormatter,
} from "./chart.tsx";

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/** The chart frame's words plus the scatter chart's own: its generated summary, point names and table. */
export interface ScatterChartLabels extends ChartLabels {
  /** Kind at the start of the summary; ChartLabels.kind wins. */
  kinds: Record<"scatter" | "bubble", string>;
  /** "Scatter chart, price vs rating": the start of the summary. */
  head: (kind: string, label: string | undefined, yName: string) => string;
  /** The rest; groups are the group names when there is a category. topY and topX come worded as points. */
  summary: (head: string, points: number, groups: string[] | undefined, xName: string, yName: string, topY: string, topX: string) => string;
  /** Name of a point without a name field. */
  point: string;
  /** Group of the categories past the first two. */
  other: string;
  columns: { name: string; point: string; group: string };
}

export const defaultScatterChartLabels: ScatterChartLabels = {
  ...defaultChartLabels,
  kinds: { scatter: "Scatter chart", bubble: "Bubble chart" },
  head: (kind, label, yName) => `${kind}, ${label ? lowerFirst(label) : yName}`,
  summary: (head, n, groups, xName, yName, topY, topX) =>
    `${head}, ${n} points${groups ? ` in ${groups.length} groups (${groups.join(", ")})` : ""}. ${xName} on the horizontal axis, ${yName} on the vertical. Highest ${yName}: ${topY}. Highest ${xName}: ${topX}.`,
  point: "Point",
  other: "Other",
  columns: { name: "Name", point: "Point", group: "Group" },
};

type Shape = "circle" | "square" | "diamond" | "triangle";
const shapeOrder: readonly Shape[] = ["circle", "square", "diamond", "triangle"];

export interface ScatterChartProps<T extends object> extends Omit<ChartBaseProps<T>, "valueFormatter" | "format"> {
  /** Field on the horizontal axis. */
  x: keyof T & string;
  /** Field on the vertical axis. */
  y: keyof T & string;
  /** Field that sizes each dot (a bubble chart). */
  size?: keyof T & string;
  /** Field that groups points into series. */
  category?: keyof T & string;
  /** Field that names each point in the tooltip and table: a model, a store. */
  name?: keyof T & string;
  /** Labels and tones per category value. Default: the values themselves, in order of appearance. */
  series?: Record<string, { label?: string; tone?: ChartTone }>;
  /** Axis names, read in tooltips, the table and the summary. */
  xLabel?: string;
  yLabel?: string;
  sizeLabel?: string;
  xFormatter?: ChartValueFormatter;
  yFormatter?: ChartValueFormatter;
  sizeFormatter?: ChartValueFormatter;
  xFormat?: ChartFormat;
  yFormat?: ChartFormat;
  sizeFormat?: ChartFormat;
  /** Dashed reference lines; `axis: "x"` for a vertical one. */
  referenceLines?: readonly ChartReference[];
  /** Start both axes at zero. Default false. */
  zeroBaseline?: boolean;
  /** Every string, including the generated summary, for translation. */
  labels?: Partial<ScatterChartLabels>;
}

interface Point {
  i: number;
  group: string;
  name: string;
  x: number;
  y: number;
  z?: number;
  row: Record<string, unknown>;
}

/**
 * Dots for the relationship between two measures, optionally sized by a
 * third (bubbles) and grouped by category. Groups past two also differ by
 * shape, so identity never rests on colour alone.
 */
export function ScatterChart<T extends object>({
  data,
  x,
  y,
  size,
  category,
  name,
  series,
  xLabel,
  yLabel,
  sizeLabel,
  xFormatter,
  yFormatter,
  sizeFormatter,
  xFormat,
  yFormat,
  sizeFormat,
  referenceLines = [],
  zeroBaseline = false,
  label,
  "aria-label": ariaLabel,
  indexFormatter,
  height = 300,
  legend,
  tooltip = true,
  loading,
  emptyMessage,
  texture = "auto",
  animate = true,
  initialDimension,
  labels: labelsProp,
  ...props
}: ScatterChartProps<T>) {
  void indexFormatter;
  const l = React.useMemo(() => ({ ...defaultScatterChartLabels, ...labelsProp }), [labelsProp]);
  const fx = useChartFormatter(xFormatter, xFormat);
  const fy = useChartFormatter(yFormatter, yFormat);
  const fz = useChartFormatter(sizeFormatter, sizeFormat);
  const reduced = useChartReducedMotion();
  const rows = data as unknown as Record<string, unknown>[];
  const xName = xLabel ?? x;
  const yName = yLabel ?? y;
  const zName = sizeLabel ?? size ?? "";

  // A row without a readable x and y (null, NaN, Infinity) draws no dot, so it names no group either.
  const plotted = React.useMemo(() => {
    const read = (v: unknown) => (v === null || v === undefined || v === "" ? Number.NaN : Number(v));
    return rows.filter((r) => Number.isFinite(read(r[x])) && Number.isFinite(read(r[y])));
  }, [rows, x, y]);

  // Any two dots can sit side by side, so groups use the all-pairs order and stop at three; the rest fold into "Other".
  const groups = React.useMemo(() => {
    const values = category ? [...new Set(plotted.map((r) => String(r[category])))] : ["all"];
    const ordered = series ? [...Object.keys(series).filter((k) => values.includes(k)), ...values.filter((v) => !(v in series))] : values;
    const kept = ordered.length > 3 ? ordered.slice(0, 2) : ordered;
    let untoned = 0;
    const shaped = texture === "auto" ? Math.min(ordered.length, 3) > 2 : texture;
    const list = kept.map((key, slot) => {
      const entry = series?.[key];
      const tone = entry?.tone ?? chartAllPairsOrder[untoned++ % chartAllPairsOrder.length]!;
      return { key, label: entry?.label ?? (category ? key : yName), color: chartTones[tone], shape: shaped ? shapeOrder[slot % shapeOrder.length]! : ("circle" as Shape) };
    });
    if (kept.length < ordered.length) list.push({ key: "__other", label: l.other, color: chartTones.muted, shape: shaped ? shapeOrder[2]! : "circle" });
    return list;
  }, [plotted, category, series, texture, yName, l]);
  const groupOf = React.useCallback((row: Record<string, unknown>) => {
    if (!category) return "all";
    const g = String(row[category]);
    return groups.some((gr) => gr.key === g) ? g : "__other";
  }, [category, groups]);

  const points: Point[] = React.useMemo(
    () =>
      plotted
        .map((row, i) => ({
          i,
          group: groupOf(row),
          name: name ? String(row[name]) : `${fx(Number(row[x]))}, ${fy(Number(row[y]))}`,
          x: Number(row[x]),
          y: Number(row[y]),
          z: size ? Number(row[size]) : undefined,
          row,
        }))
        .sort((a, b) => a.x - b.x || a.y - b.y),
    [plotted, groupOf, name, x, y, size, fx, fy],
  );

  const [active, setActive] = React.useState<number | null>(null);
  const [anchor, setAnchor] = React.useState<{ x: number; y: number } | null>(null);
  const xTicks = niceTicks(Math.min(...points.map((p) => p.x)), Math.max(...points.map((p) => p.x)), 6, zeroBaseline);
  const yTicks = niceTicks(Math.min(...points.map((p) => p.y)), Math.max(...points.map((p) => p.y)), 5, zeroBaseline);
  const xAxisFmt = useAxisFormatter(fx, xTicks[xTicks.length - 1]!);
  const yAxisFmt = useAxisFormatter(fy, yTicks[yTicks.length - 1]!);
  const refRoom = referenceLabelWidth(referenceLines.filter((r) => r.axis !== "x").map((r) => `${r.label} ${typeof r.value === "number" ? fy(r.value) : r.value}`));

  const pointText = React.useCallback(
    (p: Point) => {
      const g = groups.find((gr) => gr.key === p.group);
      const parts = [`${xName} ${fx(p.x)}`, `${yName} ${fy(p.y)}`, ...(p.z != null ? [`${zName} ${fz(p.z)}`] : [])];
      return `${name ? `${p.name}${category ? ` (${g?.label})` : ""}` : category ? g?.label : l.point}: ${parts.join(", ")}`;
    },
    [groups, xName, yName, zName, fx, fy, fz, name, category, l],
  );

  const summary = React.useMemo(() => {
    if (ariaLabel) return ariaLabel;
    const head = l.head(l.kind ?? l.kinds[size ? "bubble" : "scatter"], label, yName);
    if (!points.length) return `${head}, ${l.noData}.`;
    const top = points.reduce((a, b) => (b.y > a.y ? b : a));
    const right = points.reduce((a, b) => (b.x > a.x ? b : a));
    return l.summary(head, points.length, category ? groups.map((g) => g.label) : undefined, xName, yName, pointText(top), pointText(right));
  }, [ariaLabel, points, groups, label, xName, yName, size, category, pointText, l]);

  const table = React.useMemo(
    () => ({
      columns: [name ? l.columns.name : l.columns.point, ...(category ? [l.columns.group] : []), xName, yName, ...(size ? [zName] : [])],
      rows: points.map((p, n) => [
        name ? p.name : String(n + 1),
        ...(category ? [groups.find((g) => g.key === p.group)?.label ?? p.group] : []),
        fx(p.x),
        fy(p.y),
        ...(p.z != null ? [fz(p.z)] : []),
      ]),
    }),
    [points, groups, name, category, size, xName, yName, zName, fx, fy, fz, l],
  );

  const activePoint = active != null ? points[active] : undefined;
  const tooltipFor = (p: Point) => {
    const g = groups.find((gr) => gr.key === p.group);
    return (
      <div data-slot="chart-tooltip" className="grid min-w-36 gap-1.5 rounded-md border border-border bg-popover px-3 py-2 text-popover-foreground shadow-md">
        <div className="flex items-center gap-2 text-caption text-muted-foreground">
          {g ? <span aria-hidden="true" className="size-2 rounded-full bg-(--swatch)" style={{ "--swatch": g.color } as React.CSSProperties} /> : null}
          {name ? p.name : g?.label}
          {name && category ? <span>· {g?.label}</span> : null}
        </div>
        {[
          [xName, fx(p.x)],
          [yName, fy(p.y)],
          ...(p.z != null ? [[zName, fz(p.z)]] : []),
        ].map(([k, v]) => (
          <div key={k} className="flex items-center gap-3 text-body-sm">
            <span className="font-mono text-code font-medium tabular-nums text-foreground">{v}</span>
            <span className="ml-auto text-muted-foreground">{k}</span>
          </div>
        ))}
      </div>
    );
  };

  const showLegend = legend === undefined ? groups.length > 1 : legend !== false;
  const sizes = points.map((p) => p.z ?? 0);

  return (
    <ChartFrame
      data-slot="scatter-chart"
      summary={summary}
      tableCaption={label ?? summary}
      table={table}
      height={height}
      legend={showLegend ? <ChartLegendList items={groups.map((g) => ({ key: g.key, label: g.label, color: g.color, shape: g.shape }))} /> : null}
      legendPosition={legend === "top" ? "top" : "bottom"}
      loading={loading}
      empty={!points.length}
      emptyMessage={emptyMessage}
      points={tooltip ? points.length : 0}
      activeIndex={active}
      onActiveIndexChange={setActive}
      describePoint={(i) => `${pointText(points[i]!)}. ${l.position(i + 1, points.length)}`}
      keyboardTooltip={activePoint ? tooltipFor(activePoint) : null}
      keyboardAnchor={anchor}
      labels={labelsProp}
      {...props}
    >
      <ResponsiveContainer width="100%" height="100%" initialDimension={initialDimension}>
        <RechartsScatterChart margin={{ top: 12, right: Math.max(16, refRoom), bottom: 16, left: 0 }} accessibilityLayer={false}>
          <CartesianGrid />
          <XAxis
            type="number"
            dataKey="x"
            name={xName}
            tickLine={false}
            axisLine={{ stroke: "var(--color-rule)" }}
            tick={chartTick}
            tickFormatter={xAxisFmt}
            domain={[xTicks[0]!, xTicks[xTicks.length - 1]!]}
            ticks={xTicks}
            label={{ value: xName, position: "insideBottomRight", offset: -12, fill: "var(--color-muted-foreground)", fontSize: 12 }}
          />
          <YAxis
            type="number"
            dataKey="y"
            name={yName}
            width={valueAxisWidth(yAxisFmt, yTicks)}
            tickLine={false}
            axisLine={false}
            tick={chartTick}
            tickFormatter={yAxisFmt}
            domain={[yTicks[0]!, yTicks[yTicks.length - 1]!]}
            ticks={yTicks}
          />
          {size ? <ZAxis type="number" dataKey="z" range={[60, 900]} domain={[Math.min(...sizes), Math.max(...sizes)]} name={zName} /> : <ZAxis type="number" range={[64, 64]} />}
          {renderReferences({ lines: referenceLines, format: fy })}
          {groups.map((g) => (
            <Scatter
              key={g.key}
              name={g.label}
              data={points.filter((p) => p.group === g.key)}
              fill={g.color}
              fillOpacity={size ? 0.75 : 1}
              stroke="var(--chart-surface)"
              strokeWidth={2}
              shape={g.shape}
              isAnimationActive={animate && !reduced}
              animationDuration={500}
            />
          ))}
          <ChartKeyboardCursor value={activePoint?.x ?? null} y={activePoint?.y} kind="point" onAnchor={setAnchor} />
          {tooltip ? (
            <Tooltip
              cursor={{ stroke: "var(--color-rule)", strokeDasharray: "0" }}
              isAnimationActive={false}
              content={(p) => {
                const point = (p.payload?.[0]?.payload ?? null) as Point | null;
                return p.active && point ? tooltipFor(point) : null;
              }}
            />
          ) : null}
        </RechartsScatterChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}
