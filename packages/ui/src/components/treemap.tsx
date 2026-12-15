"use client";

import * as React from "react";
import { useLocale } from "./locale-provider.tsx";
import { formatPercent } from "../lib/format.ts";
import {
  ChartFrame,
  ChartLegendList,
  chartAllPairsOrder,
  chartTones,
  defaultChartLabels,
  useChartFormatter,
  type ChartBaseProps,
  type ChartLabels,
  type ChartTone,
} from "../lib/chart-core.tsx";

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/** The chart frame's words plus the treemap's own: its generated summary, point text and table. */
export interface TreemapLabels extends ChartLabels {
  /** The kind at the start of the summary; ChartLabels.kind wins. */
  chart: string;
  /** "Treemap, spend, 8 parts, total 1,200. Largest: …." The largest three come worded by `part`. */
  summary: (kind: string, label: string | undefined, parts: number, total: string, largest: string[]) => string;
  part: (name: string, value: string, share: string) => string;
  /** Keyboard text of a tile; group is its group's label, if grouped. Read before ChartLabels.position. */
  point: (name: string, group: string | undefined, value: string, share: string) => string;
  columns: { name: string; group: string; value: string; share: string };
}

export const defaultTreemapLabels: TreemapLabels = {
  ...defaultChartLabels,
  chart: "Treemap",
  summary: (kind, label, n, total, largest) => `${kind}${label ? `, ${lowerFirst(label)}` : ""}, ${n} parts, total ${total}. Largest: ${largest.join(", ")}.`,
  part: (name, value, share) => `${name} ${value} (${share})`,
  point: (name, group, value, share) => `${name}${group ? `, ${group}` : ""}: ${value}, ${share}.`,
  columns: { name: "Name", group: "Group", value: "Value", share: "Share" },
};

export interface TreemapProps<T extends object> extends ChartBaseProps<T> {
  /** The field that names each tile. */
  index: keyof T & string;
  /** The field that sizes each tile. */
  value: keyof T & string;
  /** A field that groups tiles; each group takes a tone. */
  group?: keyof T & string;
  /** Labels and tones per group value. */
  series?: Record<string, { label?: string; tone?: ChartTone }>;
  /** Every string, including the generated summary, for translation. */
  labels?: Partial<TreemapLabels>;
}

interface Tile {
  i: number;
  name: string;
  value: number;
  group: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Squarified layout (Bruls, Huizing, van Wijk): tiles as close to square as the values allow. */
function squarify(items: { i: number; value: number }[], x: number, y: number, w: number, h: number) {
  const out: { i: number; x: number; y: number; w: number; h: number }[] = [];
  const total = items.reduce((a, b) => a + b.value, 0);
  if (!total || w <= 0 || h <= 0) return out;
  const scale = (w * h) / total;
  let rest = items.map((it) => ({ ...it, area: it.value * scale }));
  let box = { x, y, w, h };
  const worst = (row: { area: number }[], side: number) => {
    const s = row.reduce((a, b) => a + b.area, 0);
    const max = Math.max(...row.map((r) => r.area));
    const min = Math.min(...row.map((r) => r.area));
    return Math.max((side * side * max) / (s * s), (s * s) / (side * side * min));
  };
  while (rest.length) {
    const side = Math.min(box.w, box.h);
    const row = [rest[0]!];
    let k = 1;
    while (k < rest.length && worst([...row, rest[k]!], side) <= worst(row, side)) row.push(rest[k++]!);
    const s = row.reduce((a, b) => a + b.area, 0);
    if (box.w >= box.h) {
      const cw = s / box.h;
      let cy = box.y;
      for (const r of row) {
        const rh = r.area / cw;
        out.push({ i: r.i, x: box.x, y: cy, w: cw, h: rh });
        cy += rh;
      }
      box = { x: box.x + cw, y: box.y, w: box.w - cw, h: box.h };
    } else {
      const rh = s / box.w;
      let cx = box.x;
      for (const r of row) {
        const rw = r.area / rh;
        out.push({ i: r.i, x: cx, y: box.y, w: rw, h: rh });
        cx += rw;
      }
      box = { x: box.x, y: box.y + rh, w: box.w, h: box.h - rh };
    }
    rest = rest.slice(k);
  }
  return out;
}

/**
 * Nested rectangles sized by value: spend by model, disk by folder, revenue
 * by product. Tiles are tonal washes so names stay readable in both themes;
 * names and values print only where they fit.
 */
export function Treemap<T extends object>({
  data,
  index,
  value,
  group,
  series,
  label,
  "aria-label": ariaLabel,
  valueFormatter,
  format,
  indexFormatter,
  height = 300,
  legend,
  tooltip = true,
  loading,
  emptyMessage,
  texture,
  animate,
  initialDimension,
  labels: labelsProp,
  ...props
}: TreemapProps<T>) {
  void texture;
  void animate;
  const { locale } = useLocale();
  const l = { ...defaultTreemapLabels, ...labelsProp };
  const fmt = useChartFormatter(valueFormatter, format);
  const [active, setActive] = React.useState<number | null>(null);
  const [width, setWidth] = React.useState(initialDimension?.width ?? 600);
  const boxRef = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const el = boxRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(([entry]) => entry && entry.contentRect.width > 0 && setWidth(Math.round(entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const rows = data as unknown as Record<string, unknown>[];
  const groups = React.useMemo(() => {
    const values = group ? [...new Set(rows.map((r) => String(r[group])))] : ["all"];
    let untoned = 0;
    return values.map((key) => {
      const tone = series?.[key]?.tone ?? chartAllPairsOrder[untoned++ % chartAllPairsOrder.length]!;
      return { key, label: series?.[key]?.label ?? key, color: chartTones[tone] };
    });
  }, [rows, group, series]);

  const tiles: Tile[] = React.useMemo(() => {
    const items = rows
      .map((r, i) => ({ i, value: Math.max(0, Number(r[value]) || 0) }))
      .filter((it) => it.value > 0)
      .sort((a, b) => b.value - a.value);
    return squarify(items, 0, 0, width, height).map((t) => {
      const r = rows[t.i]!;
      return { ...t, name: indexFormatter ? indexFormatter(r[index]) : String(r[index]), value: Number(r[value]), group: group ? String(r[group]) : "all" };
    });
  }, [rows, index, value, group, width, height, indexFormatter]);

  const total = tiles.reduce((a, t) => a + t.value, 0);
  const maxValue = Math.max(0, ...tiles.map((t) => t.value));
  const share = (v: number) => formatPercent(total ? v / total : 0, locale);
  const ordered = [...tiles].sort((a, b) => b.value - a.value);
  const summary =
    ariaLabel ??
    l.summary(
      l.kind ?? l.chart,
      label,
      tiles.length,
      fmt(total),
      ordered.slice(0, 3).map((t) => l.part(t.name, fmt(t.value), share(t.value))),
    );
  const groupLabel = (key: string) => groups.find((g) => g.key === key)?.label ?? key;
  const activeTile = active != null ? ordered[active] : undefined;
  const showLegend = legend === undefined ? groups.length > 1 : legend !== false;

  return (
    <ChartFrame
      data-slot="treemap"
      summary={summary}
      tableCaption={label ?? summary}
      table={{
        columns: [l.columns.name, ...(group ? [l.columns.group] : []), l.columns.value, l.columns.share],
        rows: ordered.map((t) => [t.name, ...(group ? [groupLabel(t.group)] : []), fmt(t.value), share(t.value)]),
      }}
      height={height}
      legend={showLegend ? <ChartLegendList items={groups.map((g) => ({ key: g.key, label: g.label, color: g.color }))} activeKey={activeTile?.group ?? null} /> : null}
      legendPosition={legend === "top" ? "top" : "bottom"}
      loading={loading}
      empty={!tiles.length}
      emptyMessage={emptyMessage}
      points={tooltip ? ordered.length : 0}
      activeIndex={active}
      onActiveIndexChange={setActive}
      describePoint={(i) => `${l.point(ordered[i]!.name, group ? groupLabel(ordered[i]!.group) : undefined, fmt(ordered[i]!.value), share(ordered[i]!.value))} ${l.position(i + 1, ordered.length)}`}
      pointerTooltip
      keyboardTooltip={
        activeTile ? (
          <div data-slot="chart-tooltip" className="grid min-w-32 gap-1 rounded-md border border-border bg-popover px-3 py-2 text-popover-foreground shadow-md">
            <div className="text-caption text-muted-foreground">
              {activeTile.name}
              {group ? ` · ${groupLabel(activeTile.group)}` : ""}
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-code font-medium tabular-nums">{fmt(activeTile.value)}</span>
              <span className="font-mono text-caption tabular-nums text-muted-foreground">{share(activeTile.value)}</span>
            </div>
          </div>
        ) : null
      }
      labels={labelsProp}
      {...props}
    >
      <div ref={boxRef} className="size-full">
        <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true" onPointerLeave={() => setActive(null)} className="block">
          {ordered.map((t, n) => {
            const g = groups.find((gr) => gr.key === t.group) ?? groups[0]!;
            // Magnitude also shows as depth of the wash, within the group's tone.
            const depth = Math.round(24 + (maxValue ? t.value / maxValue : 0) * 34);
            const x = t.x + 1;
            const y = t.y + 1;
            const w = Math.max(0, t.w - 2);
            const h = Math.max(0, t.h - 2);
            const on = active === n;
            const nameFits = w > 64 && h > 34;
            const valueFits = w > 64 && h > 52;
            return (
              <g key={t.i} data-slot="treemap-tile" data-chart-index={n} data-state={on ? "active" : undefined} onPointerEnter={() => setActive(n)}>
                <rect x={x} y={y} width={w} height={h} rx={4} fill={`color-mix(in oklab, ${g.color} ${depth}%, var(--chart-surface, var(--color-card)))`} />
                <rect x={x} y={y} width={3} height={h} rx={1.5} fill={g.color} />
                {on ? <rect x={x + 1} y={y + 1} width={Math.max(0, w - 2)} height={Math.max(0, h - 2)} rx={3} fill="none" stroke="var(--color-ring)" strokeWidth={2} /> : null}
                {nameFits ? (
                  <text x={x + 12} y={y + 20} fontSize={13} fontWeight={600} fill="var(--color-foreground)">
                    {t.name.length * 7.2 > w - 20 ? `${t.name.slice(0, Math.max(1, Math.floor((w - 28) / 7.2)))}…` : t.name}
                  </text>
                ) : null}
                {valueFits ? (
                  <text x={x + 12} y={y + 38} fontSize={12} fill="var(--color-muted-foreground)" className="font-mono tabular-nums">
                    {fmt(t.value)}
                  </text>
                ) : null}
              </g>
            );
          })}
        </svg>
      </div>
    </ChartFrame>
  );
}
