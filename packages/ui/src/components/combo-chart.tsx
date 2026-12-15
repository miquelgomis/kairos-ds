"use client";

import * as React from "react";
import { Bar, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  ChartFrame,
  ChartKeyboardCursor,
  ChartPatterns,
  ChartSeriesProvider,
  ChartTooltipContent,
  barPath,
  chartTick,
  niceTicks,
  referenceLabelWidth,
  renderReferences,
  seriesFill,
  useAxisFormatter,
  useCartesianChart,
  useChartFormatter,
  valueAxisWidth,
  type ChartBaseProps,
  type ChartFormat,
  type ChartReference,
  type ChartSeries,
  type ChartValueFormatter,
} from "./chart.tsx";
import type { ChartCurve } from "./line-chart.tsx";

/** An axis title above the axis, aligned to the plot's outer edge so it never clips. */
function axisTitle(text: string, side: "start" | "end") {
  return function AxisTitle(props: unknown) {
    const vb = (props as { viewBox?: { x: number; y: number; width: number } }).viewBox;
    if (!vb) return null;
    return (
      <text x={side === "start" ? vb.x : vb.x + vb.width} y={vb.y - 12} textAnchor={side} fontSize={12} fill="var(--color-muted-foreground)">
        {text}
      </text>
    );
  };
}

export interface ComboChartProps<T extends object> extends ChartBaseProps<T> {
  index: keyof T & string;
  /**
   * Each series is a bar (default) or a line. Put a line on the "right" axis
   * only when its unit differs (orders vs conversion rate); same-unit series
   * share the left axis.
   */
  series: ChartSeries<{ type?: "bar" | "line"; axis?: "left" | "right"; dashed?: boolean }>;
  curve?: ChartCurve;
  /** Format for right-axis values. Default: `format`. */
  rightFormat?: ChartFormat;
  rightValueFormatter?: ChartValueFormatter;
  referenceLines?: readonly ChartReference[];
  grid?: boolean;
}

/**
 * Bars and lines on one plot: volume as bars, a rate or average as a line.
 * A second axis appears only when a series asks for it, and both axes are
 * labelled with their series so the scales are never confused.
 */
export function ComboChart<T extends object>({
  data,
  index,
  series,
  curve = "monotone",
  rightFormat,
  rightValueFormatter,
  referenceLines = [],
  grid = true,
  label,
  "aria-label": ariaLabel,
  valueFormatter,
  format,
  indexFormatter,
  height = 280,
  legend,
  tooltip = true,
  loading,
  emptyMessage,
  texture = "auto",
  animate = true,
  initialDimension,
  ...props
}: ComboChartProps<T>) {
  const leftFmt = useChartFormatter(valueFormatter, format);
  const rightFmt = useChartFormatter(rightValueFormatter ?? (rightFormat ? undefined : valueFormatter), rightFormat ?? format);
  const isRight = (key: string) => series[key]?.axis === "right";
  const fmtFor = React.useCallback((key: string) => (series[key]?.axis === "right" ? rightFmt : leftFmt), [series, rightFmt, leftFmt]);
  const barKeys = Object.keys(series).filter((k) => (series[k]?.type ?? "bar") === "bar");
  const c = useCartesianChart({
    labels: props.labels,
    kind: "Combined bar and line chart",
    data,
    index,
    series,
    label,
    ariaLabel,
    valueFormatter: leftFmt,
    indexFormatter,
    texture: barKeys.length > 2 ? texture : false,
    animate,
    legend: legend ?? true,
    swatch: (key) => ((series[key]?.type ?? "bar") === "line" ? (series[key]?.dashed ? "dashed" : "line") : "rect"),
    formatFor: fmtFor,
  });
  const dual = c.resolved.some((s) => isRight(s.key));
  const leftKeys = c.resolved.filter((s) => !isRight(s.key)).map((s) => s.key);
  const rightKeys = c.resolved.filter((s) => isRight(s.key)).map((s) => s.key);
  const collect = (ks: string[]) => c.rows.flatMap((r) => ks.map((k) => Number(r[k])).filter(Number.isFinite));
  const leftTicks = niceTicks(Math.min(0, ...collect(leftKeys)), Math.max(0, ...collect(leftKeys), ...referenceLines.map((r) => Number(r.value)).filter(Number.isFinite)));
  const rightValues = collect(rightKeys);
  const rightTicks = rightValues.length ? niceTicks(Math.min(0, ...rightValues), Math.max(...rightValues), leftTicks.length) : [];
  const leftAxisFmt = useAxisFormatter(leftFmt, leftTicks[leftTicks.length - 1]!);
  const rightAxisFmt = useAxisFormatter(rightFmt, rightTicks[rightTicks.length - 1] ?? 0);
  const axisName = (ks: string[]) => ks.map((k) => series[k]!.label).join(", ");
  const refRoom = dual ? 0 : referenceLabelWidth(referenceLines.map((r) => `${r.label} ${typeof r.value === "number" ? leftFmt(r.value) : r.value}`));

  const shapeFor = () =>
    function ComboBar(p: unknown) {
      const { x = 0, y = 0, width = 0, height: h = 0, fill } = p as { x?: number; y?: number; width?: number; height?: number; fill?: string };
      if (!width || !h) return <g />;
      const negative = h < 0;
      return <path d={barPath(x, Math.min(y, y + h), width, Math.abs(h), negative ? "bottom" : "top")} fill={fill} />;
    };

  return (
    <ChartFrame
      data-slot="combo-chart"
      data-dual-axis={dual || undefined}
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
          <ComposedChart data={c.rows as Record<string, unknown>[]} barGap={2} barCategoryGap="24%" margin={{ top: dual ? 24 : 12, right: Math.max(dual ? 0 : 16, refRoom), bottom: 0, left: 0 }} accessibilityLayer={false}>
            <ChartPatterns id={c.id} series={c.resolved} />
            {grid ? <CartesianGrid vertical={false} yAxisId="left" /> : null}
            <XAxis dataKey={index as string} tickLine={false} axisLine={{ stroke: "var(--color-rule)" }} tick={chartTick} tickMargin={8} tickFormatter={(v) => c.idxFmt(v)} minTickGap={12} />
            <YAxis
              yAxisId="left"
              width={valueAxisWidth(leftAxisFmt, leftTicks)}
              tickLine={false}
              axisLine={false}
              tick={chartTick}
              tickFormatter={leftAxisFmt}
              domain={[leftTicks[0]!, leftTicks[leftTicks.length - 1]!]}
              ticks={leftTicks}
              label={dual ? axisTitle(axisName(leftKeys), "start") : undefined}
            />
            {dual ? (
              <YAxis
                yAxisId="right"
                orientation="right"
                width={valueAxisWidth(rightAxisFmt, rightTicks)}
                tickLine={false}
                axisLine={false}
                tick={chartTick}
                tickFormatter={rightAxisFmt}
                domain={[rightTicks[0]!, rightTicks[rightTicks.length - 1]!]}
                ticks={rightTicks}
                label={axisTitle(axisName(rightKeys), "end")}
              />
            ) : null}
            <ChartKeyboardCursor value={c.activeValue} kind="band" yAxisId="left" onAnchor={c.setAnchor} />
            {c.resolved.map((s) =>
              (series[s.key]?.type ?? "bar") === "bar" ? (
                <Bar
                  key={s.key}
                  yAxisId={isRight(s.key) ? "right" : "left"}
                  dataKey={s.key}
                  name={s.label}
                  fill={seriesFill(c.id, s)}
                  maxBarSize={24}
                  shape={shapeFor()}
                  activeBar={false}
                  isAnimationActive={c.animate}
                  animationDuration={500}
                />
              ) : null,
            )}
            {renderReferences({ lines: referenceLines, format: leftFmt, yAxisId: "left" })}
            {c.resolved.map((s) =>
              series[s.key]?.type === "line" ? (
                <Line
                  key={s.key}
                  yAxisId={isRight(s.key) ? "right" : "left"}
                  type={curve}
                  dataKey={s.key}
                  name={s.label}
                  stroke={s.color}
                  strokeWidth={2}
                  strokeDasharray={series[s.key]?.dashed ? "6 4" : undefined}
                  dot={{ r: 3.5, fill: s.color, stroke: "var(--chart-surface)", strokeWidth: 2 }}
                  activeDot={{ r: 5, fill: s.color, stroke: "var(--chart-surface)", strokeWidth: 2 }}
                  isAnimationActive={c.animate}
                  animationDuration={600}
                />
              ) : null,
            )}
            {tooltip ? (
              <Tooltip
                cursor={{ fill: "var(--color-foreground)", fillOpacity: 0.07 }}
                isAnimationActive={false}
                content={<ChartTooltipContent valueFormatter={(v, key) => fmtFor(key)(Number(v))} labelFormatter={(l) => c.idxFmt(l)} />}
              />
            ) : null}
          </ComposedChart>
        </ResponsiveContainer>
      </ChartSeriesProvider>
    </ChartFrame>
  );
}
