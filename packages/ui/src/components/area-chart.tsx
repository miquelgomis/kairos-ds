"use client";

import * as React from "react";
import { Area, AreaChart as RechartsAreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useLocale } from "./locale-provider.tsx";
import { formatPercent } from "../lib/format.ts";
import {
  ChartEndLabels,
  ChartFrame,
  ChartKeyboardCursor,
  ChartPatterns,
  ChartSeriesProvider,
  ChartTooltipContent,
  chartTick,
  niceTicks,
  patternId,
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
import type { ChartCurve } from "./line-chart.tsx";

export interface AreaChartProps<T extends object> extends ChartBaseProps<T> {
  /** The x field. */
  index: keyof T & string;
  /**
   * The value fields. A series with `range: ["low", "high"]` draws a band
   * between two fields (a forecast interval, p10–p90 latency) instead of
   * reading its own key.
   */
  series: ChartSeries<{ range?: readonly [string, string] }>;
  /** "default" overlaps the areas, "stacked" piles them, "percent" stacks to 100%. */
  type?: "default" | "stacked" | "percent";
  curve?: ChartCurve;
  /** Names at the end of each area. Default "auto": on past two series. */
  endLabels?: boolean | "auto";
  referenceLines?: readonly ChartReference[];
  referenceBands?: readonly ChartBand[];
  /** Horizontal grid lines. Default true. */
  grid?: boolean;
}

/**
 * Areas for volume over time: a flat wash under a 2px line, stacked or to
 * 100%, and range bands. No gradients: the fill is the series tone at low
 * opacity, the line carries the value.
 */
export function AreaChart<T extends object>({
  data,
  index,
  series,
  type = "default",
  curve = "monotone",
  endLabels = "auto",
  referenceLines = [],
  referenceBands = [],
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
  texture = "auto",
  animate = true,
  initialDimension,
  ...props
}: AreaChartProps<T>) {
  const { locale } = useLocale();
  const percent = type === "percent";
  const stacked = type !== "default";
  // Range series read two fields; give them a [low, high] value so tables, tooltips and summaries can print it.
  const rows = React.useMemo(() => {
    const ranges = Object.entries(series).filter(([, s]) => s.range);
    if (!ranges.length) return data as unknown as Record<string, unknown>[];
    return (data as unknown as Record<string, unknown>[]).map((r) => {
      const next = { ...r };
      for (const [key, s] of ranges) next[key] = [Number(r[s.range![0]]), Number(r[s.range![1]])];
      return next;
    });
  }, [data, series]);
  const c = useCartesianChart({
    labels: props.labels,
    kind: stacked ? "Stacked area chart" : "Area chart",
    data: rows,
    index,
    series,
    label,
    ariaLabel,
    valueFormatter,
    format,
    indexFormatter,
    texture: stacked ? texture : false,
    animate,
    legend,
    tooltipProps: { showShare: percent, showTotal: stacked },
  });
  const keys = c.resolved.map((s) => s.key);
  const values = c.rows.flatMap((r) => keys.flatMap((k) => (Array.isArray(r[k]) ? (r[k] as number[]) : [Number(r[k])])).filter(Number.isFinite));
  const totals = c.rows.map((r) => keys.reduce((a, k) => a + (Array.isArray(r[k]) ? 0 : Number(r[k]) || 0), 0));
  const refValues = referenceLines.filter((r) => r.axis !== "x" && typeof r.value === "number").map((r) => r.value as number);
  const ticks = percent ? [0, 0.25, 0.5, 0.75, 1] : niceTicks(Math.min(0, ...values, ...refValues), Math.max(...(stacked ? totals : values), ...refValues));
  const axisFmt = useAxisFormatter(c.fmt, ticks[ticks.length - 1]!);
  const tickFmt = percent ? (v: number) => formatPercent(v, locale, { maximumFractionDigits: 0 }) : axisFmt;
  const showEnd = (endLabels === "auto" ? c.resolved.length > 2 : endLabels) && !percent;
  const endRoom = showEnd ? referenceLabelWidth(c.resolved.map((s) => s.label)) + 10 : 0;
  const refRoom = referenceLabelWidth(referenceLines.filter((r) => r.axis !== "x").map((r) => `${r.label} ${typeof r.value === "number" ? c.fmt(r.value) : r.value}`));

  return (
    <ChartFrame
      data-slot="area-chart"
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
          <RechartsAreaChart
            data={c.rows as Record<string, unknown>[]}
            stackOffset={percent ? "expand" : undefined}
            margin={{ top: 12, right: Math.max(16, endRoom, refRoom), bottom: 0, left: 0 }}
            accessibilityLayer={false}
          >
            <ChartPatterns id={c.id} series={c.resolved} />
            {grid ? <CartesianGrid vertical={false} /> : null}
            <XAxis dataKey={index as string} tickLine={false} axisLine={false} tick={chartTick} tickMargin={8} tickFormatter={(v) => c.idxFmt(v)} minTickGap={16} />
            <YAxis width={percent ? 44 : valueAxisWidth(tickFmt, ticks)} tickLine={false} axisLine={false} tick={chartTick} tickFormatter={tickFmt} domain={[ticks[0]!, ticks[ticks.length - 1]!]} ticks={ticks} />
            {renderReferences({ bands: referenceBands, format: c.fmt })}
            <ChartKeyboardCursor value={c.activeValue} kind="line" onAnchor={c.setAnchor} />
            {c.resolved.map((s) => {
              const range = series[s.key]?.range;
              const textured = s.pattern !== "solid";
              return (
                <Area
                  key={s.key}
                  type={curve}
                  dataKey={range ? (row: Record<string, unknown>) => row[s.key] as [number, number] : s.key}
                  name={s.label}
                  stackId={stacked && !range ? "stack" : undefined}
                  stroke={range ? "none" : s.color}
                  strokeWidth={2}
                  fill={textured ? `url(#${patternId(c.id, s.key)})` : s.color}
                  fillOpacity={range ? 0.22 : textured ? 0.45 : stacked ? 0.28 : 0.14}
                  isAnimationActive={c.animate}
                  animationDuration={600}
                  dot={false}
                  activeDot={range ? false : { r: 5, fill: s.color, stroke: "var(--chart-surface)", strokeWidth: 2 }}
                />
              );
            })}
            {renderReferences({ lines: referenceLines, format: c.fmt })}
            {showEnd ? <ChartEndLabels rows={c.rows} index={index} series={c.resolved.filter((s) => !series[s.key]?.range)} stackedTotals={stacked} /> : null}
            {tooltip ? (
              <Tooltip
                cursor={{ stroke: "var(--color-rule)", strokeWidth: 1 }}
                isAnimationActive={false}
                content={<ChartTooltipContent valueFormatter={(v) => c.fmt(Number(v))} labelFormatter={(l) => c.idxFmt(l)} showShare={percent} showTotal={stacked} totalLabel={props.labels?.total} />}
              />
            ) : null}
          </RechartsAreaChart>
        </ResponsiveContainer>
      </ChartSeriesProvider>
    </ChartFrame>
  );
}
