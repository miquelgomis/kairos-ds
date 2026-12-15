"use client";

import * as React from "react";
import { CartesianGrid, Line, LineChart as RechartsLineChart, ReferenceArea, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  ChartEndLabels,
  ChartFrame,
  ChartKeyboardCursor,
  ChartSeriesProvider,
  ChartTooltipContent,
  chartTick,
  defaultChartLabels,
  niceTicks,
  referenceLabelWidth,
  renderReferences,
  useAxisFormatter,
  useCartesianChart,
  valueAxisWidth,
  type ChartBand,
  type ChartBaseProps,
  type ChartReference,
  type ChartSeries,
} from "./chart.tsx";

export type ChartCurve = "linear" | "monotone" | "step" | "natural";

export interface LineChartProps<T extends object> extends ChartBaseProps<T> {
  /** The x field: a date, a month, a step. */
  index: keyof T & string;
  /** The value fields to draw. `dashed` draws a whole series dashed (a target, last year). */
  series: ChartSeries<{ dashed?: boolean }>;
  /** Line shape. Default "monotone" (smooth, never overshoots the data). */
  curve?: ChartCurve;
  /** Markers on every point. Default false: the hover dot and end labels carry the points. */
  dots?: boolean;
  /** Draw everything after this x value dashed and shaded as a forecast. */
  forecast?: { from: unknown; label?: string };
  /** Names at the end of each line. Default "auto": on past two series. */
  endLabels?: boolean | "auto";
  /** Dashed lines for targets, limits, averages. */
  referenceLines?: readonly ChartReference[];
  /** Shaded ranges: a normal band, an incident window. */
  referenceBands?: readonly ChartBand[];
  /** Start the value axis at zero. Default false: lines show change, not size. */
  zeroBaseline?: boolean;
  /** Bridge gaps (null values) instead of breaking the line. Default false. */
  connectNulls?: boolean;
  /** Horizontal grid lines. Default true. */
  grid?: boolean;
}

/** Lines for change over time: several series, references, bands and a dashed forecast. */
export function LineChart<T extends object>({
  data,
  index,
  series,
  curve = "monotone",
  dots = false,
  forecast,
  endLabels = "auto",
  referenceLines = [],
  referenceBands = [],
  zeroBaseline = false,
  connectNulls = false,
  grid = true,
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
  texture,
  animate = true,
  initialDimension,
  ...props
}: LineChartProps<T>) {
  const c = useCartesianChart({
    labels: props.labels,
    kind: "Line chart",
    data,
    index,
    series,
    label,
    ariaLabel,
    valueFormatter,
    format,
    indexFormatter,
    texture: false,
    animate,
    legend,
    swatch: (key) => (series[key]?.dashed ? "dashed" : "line"),
    extra: forecast ? (props.labels?.forecastFrom ?? defaultChartLabels.forecastFrom)(indexFormatter ? indexFormatter(forecast.from) : String(forecast.from)) : undefined,
  });
  void texture;
  const keys = c.resolved.map((s) => s.key);
  const values = c.rows.flatMap((r) => keys.filter((k) => r[k] != null).map((k) => Number(r[k])).filter(Number.isFinite));
  const refValues = referenceLines.filter((r) => r.axis !== "x" && typeof r.value === "number").map((r) => r.value as number);
  const ticks = niceTicks(Math.min(...values, ...refValues), Math.max(...values, ...refValues), 5, zeroBaseline);
  const axisFmt = useAxisFormatter(c.fmt, Math.max(...ticks.map(Math.abs)));
  const showEnd = endLabels === "auto" ? c.resolved.length > 2 : endLabels;
  const endRoom = showEnd ? referenceLabelWidth(c.resolved.map((s) => s.label)) + 10 : 0;
  const refRoom = referenceLabelWidth(referenceLines.filter((r) => r.axis !== "x").map((r) => `${r.label} ${typeof r.value === "number" ? c.fmt(r.value) : r.value}`));

  // A forecast splits each series in two keys: solid up to `from`, dashed from it on.
  const forecastIndex = forecast ? c.rows.findIndex((r) => r[index] === forecast.from) : -1;
  const { plotRows, aliases } = React.useMemo(() => {
    if (forecastIndex < 0) return { plotRows: c.rows, aliases: undefined };
    const keys = c.resolved.map((s) => s.key);
    const map: Record<string, string> = {};
    for (const k of keys) map[`${k}__forecast`] = k;
    const rows = c.rows.map((r, i) => {
      const next: Record<string, unknown> = { ...r };
      for (const k of keys) {
        next[`${k}__forecast`] = i >= forecastIndex ? r[k] : null;
        if (i > forecastIndex) next[k] = null;
      }
      return next;
    });
    return { plotRows: rows, aliases: map };
  }, [c.rows, c.resolved, forecastIndex]);
  const last = c.rows[c.rows.length - 1];

  return (
    <ChartFrame
      data-slot="line-chart"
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
      describePoint={(i) => c.describePoint(i) + (forecastIndex >= 0 && i > forecastIndex ? " Forecast." : "")}
      keyboardTooltip={c.keyboardTooltip}
      keyboardAnchor={c.anchor}
      {...props}
    >
      <ChartSeriesProvider series={c.resolved} aliases={aliases}>
        <ResponsiveContainer width="100%" height="100%" initialDimension={initialDimension}>
          <RechartsLineChart data={plotRows as Record<string, unknown>[]} margin={{ top: 12, right: Math.max(16, endRoom, refRoom), bottom: 0, left: 0 }} accessibilityLayer={false}>
            {grid ? <CartesianGrid vertical={false} /> : null}
            <XAxis dataKey={index as string} tickLine={false} axisLine={false} tick={chartTick} tickMargin={8} tickFormatter={(v) => c.idxFmt(v)} minTickGap={16} padding={{ left: 8, right: 8 }} />
            <YAxis width={valueAxisWidth(axisFmt, ticks)} tickLine={false} axisLine={false} tick={chartTick} tickFormatter={axisFmt} domain={[ticks[0]!, ticks[ticks.length - 1]!]} ticks={ticks} />
            {forecastIndex >= 0 && last ? (
              <ReferenceArea
                x1={forecast!.from as string}
                x2={last[index] as string}
                fill="var(--color-foreground)"
                fillOpacity={0.07}
                stroke="none"
                label={{ value: forecast!.label ?? props.labels?.forecast ?? defaultChartLabels.forecast, position: "insideTopLeft", fill: "var(--color-muted-foreground)", fontSize: 12 }}
              />
            ) : null}
            {renderReferences({ lines: referenceLines, bands: referenceBands, format: c.fmt })}
            <ChartKeyboardCursor value={c.activeValue} kind="line" onAnchor={c.setAnchor} />
            {c.resolved.flatMap((s) => {
              const dashed = series[s.key]?.dashed;
              const common = {
                type: curve,
                stroke: s.color,
                strokeWidth: 2,
                strokeLinecap: "round" as const,
                strokeLinejoin: "round" as const,
                connectNulls,
                isAnimationActive: c.animate,
                animationDuration: 600,
                dot: dots ? { r: 4, fill: s.color, stroke: "var(--chart-surface)", strokeWidth: 2 } : false,
                activeDot: { r: 5, fill: s.color, stroke: "var(--chart-surface)", strokeWidth: 2 },
              };
              return [
                <Line key={s.key} {...common} dataKey={s.key} name={s.label} strokeDasharray={dashed ? "6 4" : undefined} />,
                ...(forecastIndex >= 0
                  ? [<Line key={`${s.key}__forecast`} {...common} dataKey={`${s.key}__forecast`} name={`${s.label} forecast`} strokeDasharray="5 5" legendType="none" activeDot={false} />]
                  : []),
              ];
            })}
            {showEnd ? <ChartEndLabels rows={c.rows} index={index} series={c.resolved} /> : null}
            {tooltip ? (
              <Tooltip
                cursor={{ stroke: "var(--color-rule)", strokeWidth: 1 }}
                isAnimationActive={false}
                content={<ChartTooltipContent valueFormatter={(v) => c.fmt(Number(v))} labelFormatter={(l) => c.idxFmt(l)} />}
              />
            ) : null}
          </RechartsLineChart>
        </ResponsiveContainer>
      </ChartSeriesProvider>
    </ChartFrame>
  );
}
