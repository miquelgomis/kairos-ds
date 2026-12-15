"use client";

import * as React from "react";
import { Bar, BarChart as RechartsBarChart, CartesianGrid, Cell, LabelList, ReferenceArea, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useLocale } from "./locale-provider.tsx";
import { formatPercent } from "../lib/format.ts";
import {
  ChartFrame,
  ChartKeyboardCursor,
  ChartPatterns,
  ChartSeriesProvider,
  ChartTooltipContent,
  barPath,
  niceTicks,
  referenceLabelWidth,
  categoryAxisWidth,
  chartContextColor,
  chartTick,
  seriesFill,
  useAxisFormatter,
  useCartesianChart,
  valueAxisWidth,
  type ChartBand,
  type ChartBaseProps,
  type ChartReference,
  type ChartSeries,
} from "./chart.tsx";

export interface BarChartProps<T extends object> extends ChartBaseProps<T> {
  /** The category field: month, product, step. */
  index: keyof T & string;
  /** The value fields to draw, with their labels and optional tones. */
  series: ChartSeries;
  /** "vertical" draws columns; "horizontal" draws bars, better for long category names. Default "vertical". */
  orientation?: "vertical" | "horizontal";
  /** "grouped" side by side (default), "stacked" on one baseline, "percent" stacked to 100%. */
  type?: "grouped" | "stacked" | "percent";
  /** Print each bar's value at its tip (the stack total when stacked). */
  valueLabels?: boolean;
  /** A category to emphasise; the other bars turn grey. */
  highlight?: unknown;
  /** Dashed lines for targets, limits and averages. */
  referenceLines?: readonly ChartReference[];
  /** Shaded ranges, e.g. a normal band. */
  referenceBands?: readonly ChartBand[];
  /** Horizontal grid lines (vertical lines for horizontal bars). Default true. */
  grid?: boolean;
  /** Width of the category axis for horizontal bars. Default: fitted to the labels. */
  categoryWidth?: number;
}

type Row = Record<string, unknown>;

/**
 * Bars for comparing amounts across categories: grouped, stacked, stacked to
 * 100%, vertical or horizontal, with negative values on one baseline.
 */
export function BarChart<T extends object>({
  data,
  index,
  series,
  orientation = "vertical",
  type = "grouped",
  valueLabels = false,
  highlight,
  referenceLines = [],
  referenceBands = [],
  grid = true,
  categoryWidth,
  label,
  "aria-label": ariaLabel,
  valueFormatter,
  format,
  indexFormatter,
  height = 260,
  legend,
  tooltip = true,
  loading,
  emptyMessage,
  texture = "auto",
  animate = true,
  initialDimension,
  ...props
}: BarChartProps<T>) {
  const { locale } = useLocale();
  const percent = type === "percent";
  const stacked = type !== "grouped";
  const horizontal = orientation === "horizontal";
  const c = useCartesianChart({
    labels: props.labels,
    kind: horizontal ? "Horizontal bar chart" : "Bar chart",
    data,
    index,
    series,
    label,
    ariaLabel,
    valueFormatter,
    format,
    indexFormatter,
    texture,
    animate,
    legend,
    tooltipProps: { showShare: percent, showTotal: stacked },
  });
  const keys = c.resolved.map((s) => s.key);
  const values = c.rows.flatMap((r) => keys.map((k) => Number(r[k])).filter(Number.isFinite));
  const totals = c.rows.map((r) => keys.reduce((a, k) => a + (Number(r[k]) || 0), 0));
  const hasNegative = values.some((v) => v < 0);
  const negTotals = c.rows.map((r) => keys.reduce((a, k) => a + Math.min(0, Number(r[k]) || 0), 0));
  const refValues = referenceLines.filter((r) => r.axis !== "x" && typeof r.value === "number").map((r) => r.value as number);
  const max = Math.max(0, ...(stacked ? totals : values), ...refValues);
  const min = Math.min(0, ...(stacked ? negTotals : values), ...refValues);
  const ticks = percent ? [0, 0.25, 0.5, 0.75, 1] : niceTicks(min, max);
  const domain: [number, number] = [ticks[0]!, ticks[ticks.length - 1]!];
  const axisFmt = useAxisFormatter(c.fmt, max);
  const tickFmt = percent ? (v: number) => formatPercent(v, locale, { maximumFractionDigits: 0 }) : axisFmt;
  const valueWidth = percent ? 44 : valueAxisWidth(tickFmt, ticks);
  const refRoom = referenceLabelWidth(referenceLines.filter((r) => r.axis !== "x").map((r) => `${r.label} ${typeof r.value === "number" ? c.fmt(r.value) : r.value}`));
  const catWidth = categoryWidth ?? categoryAxisWidth(c.rows.map((r) => c.idxFmt(r[index])));

  // The outermost segment of each stack, per direction: only it gets a rounded end and the total label.
  const outer = React.useMemo(
    () =>
      c.rows.map((r) => {
        let pos: string | undefined;
        let neg: string | undefined;
        for (const k of c.resolved.map((s) => s.key)) {
          const v = Number(r[k]);
          if (v > 0) pos = k;
          if (v < 0) neg = k;
        }
        return { pos, neg };
      }),
    [c.rows, c.resolved],
  );

  const shapeFor = (key: string) =>
    function BarMark(p: unknown) {
      const { x = 0, y = 0, width = 0, height: h = 0, index: i = 0, fill } = p as { x?: number; y?: number; width?: number; height?: number; index?: number; fill?: string };
      const row = c.rows[i] ?? {};
      const v = Number(row[key]);
      if (!Number.isFinite(v) || v === 0 || !width || !h) return <g />;
      let rx = Math.min(x, x + width);
      let ry = Math.min(y, y + h);
      let rw = Math.abs(width);
      let rh = Math.abs(h);
      const isOuter = !stacked || (v > 0 ? outer[i]?.pos === key : outer[i]?.neg === key);
      const end = !isOuter ? "none" : horizontal ? (v > 0 ? "right" : "left") : v > 0 ? "top" : "bottom";
      // A 2px surface gap between stacked segments: trim the inner end.
      if (stacked && !isOuter) {
        if (horizontal) {
          if (v > 0) rw = Math.max(0, rw - 2);
          else {
            rx += 2;
            rw = Math.max(0, rw - 2);
          }
        } else if (v > 0) {
          ry += 2;
          rh = Math.max(0, rh - 2);
        } else rh = Math.max(0, rh - 2);
      }
      return <path data-slot="bar-chart-bar" d={barPath(rx, ry, rw, rh, end)} fill={fill} />;
    };

  const labelFor = (key: string) =>
    function BarValueLabel(p: unknown) {
      const { x = 0, y = 0, width = 0, height: h = 0, index: i = 0 } = p as { x?: number; y?: number; width?: number; height?: number; index?: number };
      const row = c.rows[i] ?? {};
      const v = Number(row[key]);
      if (!Number.isFinite(v) || v === 0) return null;
      if (stacked && (v > 0 ? outer[i]?.pos !== key : outer[i]?.neg !== key)) return null;
      const shown = stacked ? totals[i]! : v;
      const text = c.fmt(shown);
      const negative = shown < 0;
      const nx = Number(x);
      const ny = Number(y);
      const nw = Number(width);
      const nh = Number(h);
      if (horizontal) {
        const endX = negative ? Math.min(nx, nx + nw) : Math.max(nx, nx + nw);
        return (
          <text x={endX + (negative ? -6 : 6)} y={ny + nh / 2} dy="0.35em" textAnchor={negative ? "end" : "start"} className="fill-foreground font-mono text-caption tabular-nums">
            {text}
          </text>
        );
      }
      const endY = negative ? Math.max(ny, ny + nh) : Math.min(ny, ny + nh);
      return (
        <text x={nx + nw / 2} y={endY + (negative ? 14 : -6)} textAnchor="middle" className="fill-foreground font-mono text-caption tabular-nums">
          {text}
        </text>
      );
    };

  const highlighted = highlight !== undefined;
  const categoryAxis = horizontal ? (
    <YAxis type="category" dataKey={index as string} width={catWidth} tickLine={false} axisLine={false} tick={chartTick} tickFormatter={(v) => c.idxFmt(v)} interval={0} />
  ) : (
    <XAxis type="category" dataKey={index as string} tickLine={false} axisLine={!hasNegative} tick={chartTick} tickMargin={8} tickFormatter={(v) => c.idxFmt(v)} minTickGap={8} />
  );
  const valueAxis = horizontal ? (
    <XAxis type="number" tickLine={false} axisLine={false} tick={chartTick} tickFormatter={tickFmt} domain={domain} ticks={ticks} />
  ) : (
    <YAxis type="number" width={valueWidth} tickLine={false} axisLine={false} tick={chartTick} tickFormatter={tickFmt} domain={domain} ticks={ticks} />
  );

  return (
    <ChartFrame
      data-slot="bar-chart"
      data-orientation={orientation}
      data-type={type}
      summary={c.summary}
      tableCaption={label ?? c.summary}
      table={c.table}
      height={height}
      legend={c.legendNode}
      legendPosition={c.legendPosition}
      loading={loading}
      empty={!data.length}
      emptyMessage={emptyMessage}
      points={tooltip ? c.rows.length : 0}
      activeIndex={c.active}
      onActiveIndexChange={c.setActive}
      describePoint={c.describePoint}
      keyboardTooltip={c.keyboardTooltip}
      keyboardAnchor={c.anchor}
      {...props}
    >
      <ChartSeriesProvider series={c.resolved}>
        <ResponsiveContainer width="100%" height="100%" initialDimension={initialDimension}>
          <RechartsBarChart
            data={c.rows as Row[]}
            layout={horizontal ? "vertical" : "horizontal"}
            stackOffset={percent ? "expand" : stacked && hasNegative ? "sign" : undefined}
            barGap={2}
            barCategoryGap="22%"
            margin={{ top: (valueLabels && !horizontal) || (horizontal && refRoom) ? 20 : 8, right: Math.max(valueLabels && horizontal ? 56 : 12, horizontal ? 12 : refRoom), bottom: 0, left: 0 }}
            accessibilityLayer={false}
          >
            <ChartPatterns id={c.id} series={c.resolved} />
            {grid ? <CartesianGrid vertical={horizontal} horizontal={!horizontal} /> : null}
            {categoryAxis}
            {valueAxis}
            <ChartKeyboardCursor value={c.activeValue} layout={horizontal ? "horizontal" : "vertical"} kind="band" onAnchor={c.setAnchor} />
            {referenceBands.map((b) => (
              <ReferenceArea
                key={b.label}
                {...(horizontal === (b.axis !== "x") ? { x1: b.from, x2: b.to } : { y1: b.from, y2: b.to })}
                fill="var(--color-foreground)"
                fillOpacity={0.07}
                ifOverflow="extendDomain"
                label={{ value: b.label, position: "insideTopLeft", fill: "var(--color-muted-foreground)", fontSize: 12 }}
              />
            ))}
            {c.resolved.map((s) => (
              <Bar
                key={s.key}
                dataKey={s.key}
                name={s.label}
                stackId={stacked ? "stack" : undefined}
                fill={seriesFill(c.id, s)}
                maxBarSize={24}
                shape={shapeFor(s.key)}
                activeBar={false}
                isAnimationActive={c.animate}
                animationDuration={500}
              >
                {highlighted
                  ? c.rows.map((r, i) => <Cell key={i} fill={r[index] === highlight ? seriesFill(c.id, s) : chartContextColor} />)
                  : null}
                {valueLabels && !percent ? <LabelList dataKey={s.key} content={labelFor(s.key)} /> : null}
              </Bar>
            ))}
            {hasNegative ? <ReferenceLine {...(horizontal ? { x: 0 } : { y: 0 })} stroke="var(--color-rule)" strokeWidth={1} /> : null}
            {referenceLines.map((r) => (
              <ReferenceLine
                key={r.label}
                {...(horizontal === (r.axis !== "x") ? { x: r.value } : { y: r.value })}
                stroke="var(--color-muted-foreground)"
                strokeWidth={1.5}
                strokeDasharray="6 4"
                ifOverflow="extendDomain"
                label={{
                  value: `${r.label} ${typeof r.value === "number" ? c.fmt(r.value) : r.value}`,
                  position: horizontal ? "top" : "right",
                  fill: "var(--color-muted-foreground)",
                  fontSize: 12,
                }}
              />
            ))}
            {tooltip ? (
              <Tooltip
                cursor={{ fill: "var(--color-foreground)", fillOpacity: 0.07 }}
                isAnimationActive={false}
                content={<ChartTooltipContent valueFormatter={(v) => c.fmt(Number(v))} labelFormatter={(l) => c.idxFmt(l)} showShare={percent} showTotal={stacked} totalLabel={props.labels?.total} indicator="dot" />}
              />
            ) : null}
          </RechartsBarChart>
        </ResponsiveContainer>
      </ChartSeriesProvider>
    </ChartFrame>
  );
}
