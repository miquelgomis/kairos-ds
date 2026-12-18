"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { getWeekdayNames } from "../lib/format.ts";
import { scrollRegionFocus, useScrollRegion } from "./scroll-area.tsx";
import { useLocale } from "./locale-provider.tsx";
import {
  ChartFrame,
  divergingColor,
  sequentialColor,
  useChartFormatter,
  defaultChartLabels,
  type ChartBaseProps,
  type ChartLabels,
  type ChartTone,
} from "../lib/chart-core.tsx";

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/** The chart frame's words plus the heatmap's own: its generated summaries, cell text, table and legend. */
export interface HeatmapLabels extends ChartLabels {
  /** Kinds at the start of the summary; ChartLabels.kind wins. */
  kinds: Record<"calendar" | "matrix", string>;
  /** Calendar summary. Dates and numbers arrive formatted; unit is " contributions" or "". busiest is undefined without activity. */
  calendarSummary: (
    kind: string,
    label: string | undefined,
    days: number,
    from: string,
    to: string,
    total: string,
    unit: string,
    activeDays: number,
    busiest: { date: string; value: string } | undefined,
  ) => string;
  /** Matrix summary; highest and lowest arrive as "row col value". */
  matrixSummary: (kind: string, label: string | undefined, rows: number, columns: number, highest: string | undefined, lowest: string | undefined) => string;
  /** Spoken when there is nothing to show. */
  noDataSummary: string;
  /** A calendar day outside the range: spoken and in the tooltip. */
  outsideRange: string;
  outsideRangeTip: string;
  /** A matrix cell without a value: spoken and in the tooltip. */
  noValue: string;
  noValueTip: string;
  dateColumn: string;
  valueColumn: string;
  /** Sequential legend ends. */
  legendLess: string;
  legendMore: string;
}

export const defaultHeatmapLabels: HeatmapLabels = {
  ...defaultChartLabels,
  kinds: { calendar: "Calendar heatmap", matrix: "Heatmap" },
  calendarSummary: (kind, label, days, from, to, total, unit, activeDays, busiest) =>
    `${kind}${label ? `, ${lowerFirst(label)}` : ""}, ${days} days from ${from} to ${to}. Total ${total}${unit}, ${activeDays} days with activity${busiest ? `, busiest ${busiest.date} with ${busiest.value}` : ""}.`,
  matrixSummary: (kind, label, rows, columns, highest, lowest) =>
    `${kind}${label ? `, ${lowerFirst(label)}` : ""}, ${rows} rows by ${columns} columns${highest ? `, highest ${highest}` : ""}${lowest ? `, lowest ${lowest}` : ""}.`,
  noDataSummary: "Heatmap, no data.",
  outsideRange: "outside the range",
  outsideRangeTip: "Outside the range",
  noValue: "no value",
  noValueTip: "No value",
  dateColumn: "Date",
  valueColumn: "Value",
  legendLess: "Less",
  legendMore: "More",
};

export interface HeatmapProps<T extends object> extends Omit<ChartBaseProps<T>, "legend" | "height"> {
  /** "calendar": one cell per day, weeks as columns (contributions). "matrix": rows × columns from two fields. */
  variant?: "calendar" | "matrix";
  /** Calendar: the date field (Date or ISO string). */
  index?: keyof T & string;
  /** Matrix: the column field. */
  x?: keyof T & string;
  /** Matrix: the row field. */
  y?: keyof T & string;
  /** The field with each cell's value. */
  value: keyof T & string;
  /** "sequential" (one hue, more is stronger) or "diverging" (two hues around `center`). */
  scale?: "sequential" | "diverging";
  /** Midpoint for a diverging scale. Default 0. */
  center?: number;
  /** Sequential tone. Default "pine". */
  tone?: ChartTone;
  /** Number of colour steps. Default 5. */
  levels?: number;
  /** Calendar range. Default: the first and last dates in the data. */
  from?: Date;
  to?: Date;
  /** Matrix: print values in cells. Default true up to 12 columns. */
  showValues?: boolean;
  /** Column and row names for the matrix table and readout: "Hour", "Day". */
  xLabel?: string;
  yLabel?: string;
  /** Legend of the colour steps. Default true. */
  legend?: boolean;
  /** Unit word for the calendar readout: "contributions". */
  unit?: string;
  /** Matrix cell height in px. Default 32. */
  cellHeight?: number;
  /** Every string, including the generated summaries, for translation. */
  labels?: Partial<HeatmapLabels>;
}

const DAY = 86_400_000;
const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const toDate = (v: unknown) => {
  if (v instanceof Date) return new Date(v.getFullYear(), v.getMonth(), v.getDate());
  const s = String(v);
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date(s);
};

/**
 * A grid of cells coloured by value: a calendar of daily activity or a
 * matrix of two dimensions (hour × weekday, model × eval). Steps come from
 * one hue (or two around a midpoint), and every value is in the readout,
 * the tooltip and the table.
 */
export function Heatmap<T extends object>({
  data,
  variant = "calendar",
  index,
  x,
  y,
  value,
  scale = "sequential",
  center = 0,
  tone = "pine",
  levels = 5,
  from,
  to,
  showValues,
  xLabel,
  yLabel,
  legend = true,
  unit,
  cellHeight = 32,
  label,
  "aria-label": ariaLabel,
  valueFormatter,
  format,
  indexFormatter,
  tooltip = true,
  loading,
  emptyMessage,
  texture,
  animate,
  initialDimension,
  labels: labelsProp,
  ...props
}: HeatmapProps<T>) {
  const l = { ...defaultHeatmapLabels, ...labelsProp };
  void texture;
  void animate;
  void initialDimension;
  const { locale, weekStartsOn } = useLocale();
  const fmt = useChartFormatter(valueFormatter, format);
  const [active, setActive] = React.useState<number | null>(null);
  const rows = data as unknown as Record<string, unknown>[];
  const dateFmt = React.useMemo(() => new Intl.DateTimeFormat(locale, { weekday: "short", month: "short", day: "numeric", year: "numeric" }), [locale]);
  const monthFmt = React.useMemo(() => new Intl.DateTimeFormat(locale, { month: "short" }), [locale]);

  /* ---- Calendar ---------------------------------------------------------- */
  const calendar = React.useMemo(() => {
    if (variant !== "calendar" || !index) return null;
    const byDay = new Map<string, number>();
    for (const r of rows) {
      const d = toDate(r[index]);
      if (Number.isNaN(d.valueOf())) continue;
      // NaN/Infinity is no reading: the day keeps what other rows gave it, never ∞ in the total.
      const n = Number(r[value]);
      byDay.set(dayKey(d), (byDay.get(dayKey(d)) ?? 0) + (Number.isFinite(n) ? n : 0));
    }
    const dates = [...byDay.keys()].map((k) => toDate(k).valueOf());
    if (!dates.length && !from) return { cells: [], weeks: 0, start: new Date(), end: new Date(), byDay };
    const start = from ? toDate(from) : new Date(Math.min(...dates));
    const end = to ? toDate(to) : new Date(Math.max(...dates));
    const offset = (start.getDay() - weekStartsOn + 7) % 7;
    const gridStart = new Date(start.getFullYear(), start.getMonth(), start.getDate() - offset);
    const days = Math.round((end.valueOf() - gridStart.valueOf()) / DAY) + 1;
    const weeks = Math.ceil(days / 7);
    const cells = Array.from({ length: weeks * 7 }, (_, i) => {
      const week = Math.floor(i / 7);
      const row = i % 7;
      const date = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i);
      const inRange = date >= start && date <= end;
      return { i, week, row, date, inRange, value: inRange ? (byDay.get(dayKey(date)) ?? 0) : undefined };
    });
    return { cells, weeks, start, end, byDay };
  }, [variant, index, rows, value, from, to, weekStartsOn]);

  // The scale spans what cells show: per-day sums in the calendar (rows on one day add up), raw values otherwise.
  const values = calendar
    ? calendar.cells.flatMap((c) => (c.value === undefined ? [] : [c.value]))
    : rows.map((r) => Number(r[value])).filter(Number.isFinite);
  const max = Math.max(0, ...values);
  const min = Math.min(0, ...values);
  const spread = Math.max(Math.abs(max - center), Math.abs(min - center)) || 1;

  const level = (v: number | undefined) => {
    if (v == null || !Number.isFinite(v)) return null;
    if (scale === "diverging") return Math.round(((v - center) / spread) * levels) / levels;
    if (v <= 0) return 0;
    return Math.max(1, Math.ceil((v / (max || 1)) * levels)) / levels;
  };
  const colorOf = (lv: number | null) =>
    lv == null ? "transparent" : scale === "diverging" ? divergingColor(lv) : lv === 0 ? "color-mix(in oklab, var(--color-foreground) 15%, var(--chart-surface, var(--color-card)))" : sequentialColor(lv, tone);
  const inkOn = (lv: number | null) => (lv != null && Math.abs(lv) > 0.55 ? "var(--chart-surface, var(--color-card))" : "var(--color-foreground)");

  /* ---- Matrix ------------------------------------------------------------ */
  const matrix = React.useMemo(() => {
    if (variant !== "matrix" || !x || !y) return null;
    const cols = [...new Set(rows.map((r) => r[x]))];
    const rws = [...new Set(rows.map((r) => r[y]))];
    const at = new Map(rows.map((r) => [`${String(r[y])}\u0000${String(r[x])}`, Number(r[value])]));
    const cells = rws.flatMap((rv, ri) => cols.map((cv, ci) => ({ i: ri * cols.length + ci, ri, ci, row: rv, col: cv, value: at.get(`${String(rv)}\u0000${String(cv)}`) })));
    return { cols, rows: rws, cells };
  }, [variant, x, y, rows, value]);

  const name = (v: unknown) => (indexFormatter ? indexFormatter(v) : String(v));
  const unitWord = unit ? ` ${unit}` : "";

  let summary: string;
  let table: { columns: string[]; rows: string[][] };
  let points = 0;
  let step = { x: 1, y: 1 };
  let describePoint: (i: number) => string = () => "";
  let tip: React.ReactNode = null;

  if (calendar) {
    const inRange = calendar.cells.filter((c) => c.inRange);
    const total = inRange.reduce((a, c) => a + (c.value ?? 0), 0);
    const top = inRange.reduce<(typeof inRange)[number] | undefined>((a, c) => (!a || (c.value ?? 0) > (a.value ?? 0) ? c : a), undefined);
    // Any non-zero day counts, like the table: a negative day is in the total, so it's a day with activity too.
    const activeDays = inRange.filter((c) => (c.value ?? 0) !== 0).length;
    summary =
      ariaLabel ??
      l.calendarSummary(
        l.kind ?? l.kinds.calendar,
        label,
        inRange.length,
        dateFmt.format(calendar.start),
        dateFmt.format(calendar.end),
        fmt(total),
        unitWord,
        activeDays,
        top && (top.value ?? 0) > 0 ? { date: dateFmt.format(top.date), value: fmt(top.value!) } : undefined,
      );
    table = { columns: [l.dateColumn, unit ? unit.charAt(0).toUpperCase() + unit.slice(1) : l.valueColumn], rows: inRange.filter((c) => (c.value ?? 0) !== 0).map((c) => [dateFmt.format(c.date), fmt(c.value!)]) };
    points = calendar.cells.length;
    step = { x: 7, y: 1 };
    describePoint = (i) => {
      const c = calendar.cells[i];
      if (!c) return "";
      return c.inRange ? `${dateFmt.format(c.date)}: ${fmt(c.value ?? 0)}${unitWord}.` : `${dateFmt.format(c.date)}: ${l.outsideRange}.`;
    };
    const c = active != null ? calendar.cells[active] : undefined;
    tip = c ? tipBox(dateFmt.format(c.date), c.inRange ? `${fmt(c.value ?? 0)}${unitWord}` : l.outsideRangeTip) : null;
  } else if (matrix) {
    const filled = matrix.cells.filter((c) => c.value != null && Number.isFinite(c.value));
    const hi = filled.reduce<(typeof filled)[number] | undefined>((a, c) => (!a || c.value! > a.value! ? c : a), undefined);
    const lo = filled.reduce<(typeof filled)[number] | undefined>((a, c) => (!a || c.value! < a.value! ? c : a), undefined);
    summary =
      ariaLabel ??
      l.matrixSummary(
        l.kind ?? l.kinds.matrix,
        label,
        matrix.rows.length,
        matrix.cols.length,
        hi ? `${name(hi.row)} ${name(hi.col)} ${fmt(hi.value!)}` : undefined,
        lo && lo !== hi ? `${name(lo.row)} ${name(lo.col)} ${fmt(lo.value!)}` : undefined,
      );
    table = { columns: [yLabel ?? String(y), ...matrix.cols.map(name)], rows: matrix.rows.map((rv) => [name(rv), ...matrix.cols.map((cv) => {
      const v = matrix.cells.find((c) => c.row === rv && c.col === cv)?.value;
      return v == null || !Number.isFinite(v) ? "–" : fmt(v);
    })]) };
    points = matrix.cells.length;
    step = { x: 1, y: matrix.cols.length };
    describePoint = (i) => {
      const c = matrix.cells[i];
      if (!c) return "";
      return `${yLabel ? `${yLabel} ` : ""}${name(c.row)}, ${xLabel ? `${xLabel} ` : ""}${name(c.col)}: ${c.value == null ? l.noValue : fmt(c.value)}.`;
    };
    const c = active != null ? matrix.cells[active] : undefined;
    tip = c ? tipBox(`${name(c.row)} · ${name(c.col)}`, c.value == null ? l.noValueTip : fmt(c.value)) : null;
  } else {
    summary = ariaLabel ?? l.noDataSummary;
    table = { columns: [], rows: [] };
  }

  const legendSteps =
    scale === "diverging"
      ? Array.from({ length: levels * 2 + 1 }, (_, i) => (i - levels) / levels)
      : Array.from({ length: levels + 1 }, (_, i) => i / levels);
  const legendNode = legend ? (
    <div data-slot="heatmap-legend" className="flex items-center gap-2 text-caption text-muted-foreground">
      <span className="font-mono tabular-nums">{scale === "diverging" ? fmt(center - spread) : l.legendLess}</span>
      <span className="flex gap-[3px]" aria-hidden="true">
        {legendSteps.map((lv) => (
          <span key={lv} className="size-3 rounded-xs" style={{ background: colorOf(lv) }} />
        ))}
      </span>
      <span className="font-mono tabular-nums">{scale === "diverging" ? fmt(center + spread) : l.legendMore}</span>
    </div>
  ) : null;

  const cellsEmpty = calendar ? calendar.cells.length === 0 : matrix ? matrix.cells.length === 0 : true;

  return (
    <ChartFrame
      data-slot="heatmap"
      data-variant={variant}
      summary={summary}
      tableCaption={label ?? summary}
      table={table}
      height="auto"
      legend={legendNode}
      legendPosition="bottom"
      loading={loading}
      empty={!rows.length || cellsEmpty}
      emptyMessage={emptyMessage}
      points={tooltip ? points : 0}
      step={step}
      activeIndex={active}
      onActiveIndexChange={setActive}
      describePoint={describePoint}
      keyboardTooltip={tip}
      pointerTooltip
      labels={labelsProp}
      {...props}
    >
      {calendar ? (
        <CalendarGrid
          cells={calendar.cells}
          weeks={calendar.weeks}
          locale={locale}
          weekStartsOn={weekStartsOn}
          monthFmt={monthFmt}
          active={active}
          onActive={setActive}
          colorOf={(v) => colorOf(level(v))}
          scrollLabel={label ?? ariaLabel ?? l.kind ?? l.kinds.calendar}
        />
      ) : matrix ? (
        <div
          className="grid gap-[3px] text-caption"
          style={{ gridTemplateColumns: `auto repeat(${matrix.cols.length}, minmax(0, 1fr))` }}
          aria-hidden="true"
          onPointerLeave={() => setActive(null)}
        >
          <span />
          {matrix.cols.map((cv) => (
            <span key={String(cv)} className="truncate pb-1 text-center text-muted-foreground tabular-nums">
              {name(cv)}
            </span>
          ))}
          {matrix.rows.map((rv, ri) => (
            <React.Fragment key={String(rv)}>
              <span className="flex items-center truncate pe-2 text-muted-foreground">{name(rv)}</span>
              {matrix.cols.map((cv, ci) => {
                const cell = matrix.cells[ri * matrix.cols.length + ci]!;
                const lv = level(cell.value);
                const printed = showValues ?? matrix.cols.length <= 12;
                return (
                  <span
                    key={String(cv)}
                    data-slot="heatmap-cell"
                    data-chart-index={cell.i}
                    data-state={active === cell.i ? "active" : undefined}
                    onPointerEnter={() => setActive(cell.i)}
                    className={cn(
                      "grid min-w-0 place-items-center rounded-xs font-mono tabular-nums outline-offset-1 data-[state=active]:outline-2 data-[state=active]:outline-ring",
                      lv == null && "border border-dashed border-border",
                    )}
                    style={{ height: cellHeight, background: colorOf(lv), color: inkOn(lv) }}
                  >
                    {printed && cell.value != null ? fmt(cell.value) : null}
                  </span>
                );
              })}
            </React.Fragment>
          ))}
        </div>
      ) : null}
    </ChartFrame>
  );
}

function tipBox(title: string, valueText: string) {
  return (
    <div data-slot="chart-tooltip" className="grid min-w-28 gap-1 rounded-md border border-border bg-popover px-3 py-2 text-popover-foreground shadow-md">
      <div className="text-caption text-muted-foreground">{title}</div>
      <div className="font-mono text-code font-medium tabular-nums">{valueText}</div>
    </div>
  );
}

function CalendarGrid({
  cells,
  weeks,
  locale,
  weekStartsOn,
  monthFmt,
  active,
  onActive,
  colorOf,
  scrollLabel,
}: {
  cells: { i: number; week: number; row: number; date: Date; inRange: boolean; value?: number }[];
  scrollLabel: string;
  weeks: number;
  locale: string;
  weekStartsOn: number;
  monthFmt: Intl.DateTimeFormat;
  active: number | null;
  onActive: (i: number | null) => void;
  colorOf: (v: number | undefined) => string;
}) {
  const size = 12;
  const gap = 3;
  const left = 30;
  const top = 18;
  const weekdays = getWeekdayNames(locale, "short", weekStartsOn as 0 | 1 | 2 | 3 | 4 | 5 | 6);
  const months: { week: number; text: string }[] = [];
  for (const c of cells) {
    if (c.inRange && c.date.getDate() <= 7 && c.row === 0) {
      if (!months.length || c.week - months[months.length - 1]!.week >= 3) months.push({ week: c.week, text: monthFmt.format(c.date) });
    }
  }
  const width = left + weeks * (size + gap);
  const height = top + 7 * (size + gap);
  const scroller = React.useRef<HTMLDivElement>(null);
  // On narrow screens the grid scrolls sideways: then the scroller is a focusable, named region.
  const region = useScrollRegion(scroller, { axis: "x", label: scrollLabel });
  // The latest weeks matter most: on narrow screens start scrolled to the end.
  React.useLayoutEffect(() => {
    const el = scroller.current;
    if (el) el.scrollLeft = getComputedStyle(el).direction === "rtl" ? -el.scrollWidth : el.scrollWidth;
  }, [weeks]);
  React.useEffect(() => {
    if (active == null) return;
    scroller.current?.querySelector(`[data-chart-index="${active}"]`)?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
  }, [active]);
  return (
    <div ref={scroller} data-slot="heatmap-scroller" {...region} className={cn("overflow-x-auto pb-1", scrollRegionFocus)}>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true" className="block" onPointerLeave={() => onActive(null)}>
        {months.map((m) => (
          <text key={m.week} x={left + m.week * (size + gap)} y={11} fontSize={11} fill="var(--color-muted-foreground)">
            {m.text}
          </text>
        ))}
        {[1, 3, 5].map((r) => (
          <text key={r} x={0} y={top + r * (size + gap) + size - 2} fontSize={11} fill="var(--color-muted-foreground)">
            {weekdays[r]}
          </text>
        ))}
        {cells.map((c) =>
          c.inRange ? (
            <rect
              key={c.i}
              data-slot="heatmap-cell"
              data-chart-index={c.i}
              data-state={active === c.i ? "active" : undefined}
              x={left + c.week * (size + gap)}
              y={top + c.row * (size + gap)}
              width={size}
              height={size}
              rx={2.5}
              fill={colorOf(c.value)}
              stroke={active === c.i ? "var(--color-ring)" : "none"}
              strokeWidth={2}
              onPointerEnter={() => onActive(c.i)}
            />
          ) : null,
        )}
      </svg>
    </div>
  );
}
