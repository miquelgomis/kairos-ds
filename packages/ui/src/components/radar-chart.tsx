"use client";

import * as React from "react";
import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart as RechartsRadarChart, ResponsiveContainer, Tooltip, usePlotArea } from "recharts";
import {
  ChartFrame,
  ChartPatterns,
  ChartSeriesProvider,
  ChartTooltipContent,
  chartTick,
  niceTicks,
  patternId,
  useCartesianChart,
  type ChartBaseProps,
  type ChartSeries,
} from "./chart.tsx";

export interface RadarChartProps<T extends object> extends ChartBaseProps<T> {
  /** The field that names each spoke: a skill, an eval suite. */
  index: keyof T & string;
  series: ChartSeries;
  /** Top of the scale (100 for scores). Default: a round number above the data. */
  max?: number;
  /** "polygon" (default) or "circle" grid rings. */
  gridShape?: "polygon" | "circle";
  /** Marker on every vertex. Default true. */
  dots?: boolean;
}

/** Spokes from the centre of the chart, one per index value, clockwise from the top. */
function RadarCursor({ index, count, outer, onAnchor }: { index: number | null; count: number; outer: number; onAnchor: (a: { x: number; y: number } | null) => void }) {
  const plot = usePlotArea();
  const geometry = React.useMemo(() => {
    if (index == null || !plot || !count) return null;
    const cx = plot.x + plot.width / 2;
    const cy = plot.y + plot.height / 2;
    const r = (Math.min(plot.width, plot.height) / 2) * outer;
    const angle = ((90 - (360 * index) / count) * Math.PI) / 180;
    return { cx, cy, x: cx + r * Math.cos(angle), y: cy - r * Math.sin(angle) };
  }, [index, plot, count, outer]);
  const key = geometry ? `${Math.round(geometry.x)}:${Math.round(geometry.y)}` : "none";
  // Re-anchor only when the rounded position moves; the exact point and the callback are read live.
  const ref = React.useRef({ onAnchor, geometry });
  React.useLayoutEffect(() => {
    ref.current = { onAnchor, geometry };
  });
  React.useEffect(() => {
    const { onAnchor, geometry } = ref.current;
    if (!geometry) onAnchor(null);
    else onAnchor({ x: geometry.x, y: Math.max(0, geometry.y - 12) });
  }, [key]);
  if (!geometry) return null;
  return <line data-slot="chart-keyboard-cursor" x1={geometry.cx} y1={geometry.cy} x2={geometry.x} y2={geometry.y} stroke="var(--color-ring)" strokeWidth={2} strokeLinecap="round" pointerEvents="none" />;
}

/**
 * A radar (spider) chart for comparing a few profiles across the same
 * measures: eval suites per model, skills per candidate. Best with 3 to 8
 * spokes and at most three series.
 */
export function RadarChart<T extends object>({
  data,
  index,
  series,
  max,
  gridShape = "polygon",
  dots = true,
  label,
  "aria-label": ariaLabel,
  valueFormatter,
  format,
  indexFormatter,
  height = 320,
  legend,
  tooltip = true,
  loading,
  emptyMessage,
  texture = false,
  animate = true,
  initialDimension,
  ...props
}: RadarChartProps<T>) {
  const c = useCartesianChart({
    labels: props.labels,
    kind: "Radar chart",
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
    order: "all-pairs",
  });
  const keys = c.resolved.map((s) => s.key);
  const top = max ?? niceTicks(0, Math.max(0, ...c.rows.flatMap((r) => keys.map((k) => Number(r[k]) || 0))), 5).at(-1)!;
  const outer = 0.72;
  return (
    <ChartFrame
      data-slot="radar-chart"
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
          <RechartsRadarChart data={c.rows as Record<string, unknown>[]} outerRadius={`${outer * 100}%`} margin={{ top: 8, right: 24, bottom: 8, left: 24 }} accessibilityLayer={false}>
            <ChartPatterns id={c.id} series={c.resolved} />
            <PolarGrid gridType={gridShape} stroke="var(--color-border)" />
            <PolarAngleAxis dataKey={index as string} tick={{ ...chartTick, fill: "var(--color-foreground)" }} tickFormatter={(v) => c.idxFmt(v)} />
            <PolarRadiusAxis domain={[0, top]} angle={90 - 180 / Math.max(3, c.rows.length)} tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} tickFormatter={(v: number) => c.fmt(v)} axisLine={false} tickCount={5} />
            {c.resolved.map((s) => (
              <Radar
                key={s.key}
                dataKey={s.key}
                name={s.label}
                stroke={s.color}
                strokeWidth={2}
                fill={s.pattern === "solid" ? s.color : `url(#${patternId(c.id, s.key)})`}
                fillOpacity={s.pattern === "solid" ? 0.14 : 0.4}
                dot={dots ? { r: 3.5, fill: s.color, stroke: "var(--chart-surface)", strokeWidth: 2, fillOpacity: 1 } : false}
                activeDot={{ r: 5, fill: s.color, stroke: "var(--chart-surface)", strokeWidth: 2 }}
                isAnimationActive={c.animate}
                animationDuration={600}
              />
            ))}
            <RadarCursor index={c.active} count={c.rows.length} outer={outer} onAnchor={c.setAnchor} />
            {tooltip ? <Tooltip isAnimationActive={false} cursor={{ stroke: "var(--color-rule)" }} content={<ChartTooltipContent valueFormatter={(v) => c.fmt(Number(v))} labelFormatter={(l) => c.idxFmt(l)} />} /> : null}
          </RechartsRadarChart>
        </ResponsiveContainer>
      </ChartSeriesProvider>
    </ChartFrame>
  );
}
