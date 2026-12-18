"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { formatNumber, formatPercent } from "../lib/format.ts";
import { Slot } from "../lib/slot.tsx";
import { sanitizeUrl } from "../lib/url.ts";
import { useLocale } from "./locale-provider.tsx";
import { chartTones, useChartFormatter, type ChartFormat, type ChartTone, type ChartValueFormatter } from "../lib/chart-core.tsx";

export interface BarListItem {
  /** Row name: a page path, a referrer, a product. */
  name: string;
  value: number;
  /** Makes the row a link. */
  href?: string;
  /** Icon or favicon before the name. */
  icon?: React.ReactNode;
  /** Stable key when names repeat. */
  key?: string;
}

export interface BarListProps extends Omit<React.ComponentProps<"ul">, "children"> {
  items: readonly BarListItem[];
  /** "descending" (default), "ascending" or "none" to keep the given order. */
  sort?: "descending" | "ascending" | "none";
  valueFormatter?: ChartValueFormatter;
  format?: ChartFormat;
  /** Print each row's share of the total next to the value. */
  showShare?: boolean;
  /** Tone of the bars. Default "pine". */
  tone?: ChartTone;
  /** Show this many rows, with a button for the rest. Default: all. */
  limit?: number;
  /** Text of the expand button. Default "Show all {n}". */
  showAllLabel?: string;
  /** Called with the item when a row without href is pressed; rows become buttons. */
  onItemSelect?: (item: BarListItem) => void;
  /** The name of the list, read by screen readers: "Top pages". */
  "aria-label"?: string;
  /** Render a row link with your router's component: return the link element wrapping `children`. */
  renderLink?: (item: BarListItem, children: React.ReactNode) => React.ReactNode;
  /** Every string, for translation (showAllLabel wins). Defaults in defaultBarListLabels. */
  labels?: Partial<BarListLabels>;
}

export interface BarListLabels {
  /** Count formatted in the locale. */
  showAll: (count: string) => string;
  showFewer: string;
}

export const defaultBarListLabels: BarListLabels = {
  showAll: (count) => `Show all ${count}`,
  showFewer: "Show fewer",
};

/**
 * Ranked rows with a bar behind each name and the value at the end: top
 * pages, referrers, products. Plain HTML, so it reads as a list of names
 * and numbers and needs no data table.
 */
export function BarList({
  items,
  sort = "descending",
  valueFormatter,
  format,
  showShare = false,
  tone = "pine",
  limit,
  showAllLabel,
  onItemSelect,
  renderLink,
  labels: labelsProp,
  className,
  ...props
}: BarListProps) {
  const labels = { ...defaultBarListLabels, ...labelsProp };
  const { locale } = useLocale();
  const fmt = useChartFormatter(valueFormatter, format);
  const [expanded, setExpanded] = React.useState(false);
  const sorted = React.useMemo(
    () => (sort === "none" ? [...items] : [...items].sort((a, b) => (sort === "descending" ? b.value - a.value : a.value - b.value))),
    [items, sort],
  );
  // Values that can't be read (NaN, Infinity) and negatives add nothing to the bars' scale or the total.
  const usable = (v: number) => (Number.isFinite(v) && v > 0 ? v : 0);
  const max = Math.max(0, ...sorted.map((i) => usable(i.value)));
  const total = sorted.reduce((a, i) => a + usable(i.value), 0);
  const shown = limit && !expanded ? sorted.slice(0, limit) : sorted;
  const hasIcons = items.some((i) => i.icon != null);
  const color = chartTones[tone];

  return (
    <div data-slot="bar-list" className={cn("grid gap-2", className)}>
      <ul className="grid gap-1" {...props}>
        {shown.map((item) => {
          const width = max > 0 ? (usable(item.value) / max) * 100 : 0;
          const body = (
            <>
              <span
                data-slot="bar-list-bar"
                aria-hidden="true"
                className="absolute inset-y-0 start-0 rounded-md transition-[width] motion-layout"
                style={{ width: `${Math.max(width, 0.5)}%`, background: `color-mix(in oklab, ${color} 24%, transparent)` }}
              />
              <span className="relative flex min-w-0 items-center gap-2 ps-2.5">
                {hasIcons ? <span data-slot="bar-list-icon" aria-hidden="true" className="flex size-4 shrink-0 items-center justify-center overflow-hidden text-muted-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-4 [&_img]:size-4 [&_img]:rounded-xs">{item.icon}</span> : null}
                <span data-slot="bar-list-name" className="truncate">
                  {item.name}
                </span>
              </span>
              <span className="relative flex shrink-0 items-baseline gap-2 pe-1">
                <span data-slot="bar-list-value" className="font-mono text-code tabular-nums text-foreground">
                  {Number.isFinite(item.value) ? fmt(item.value) : "—"}
                </span>
                {showShare ? (
                  <span className="w-11 text-end font-mono text-caption tabular-nums text-muted-foreground">{Number.isFinite(item.value) && total ? formatPercent(usable(item.value) / total, locale) : "—"}</span>
                ) : null}
              </span>
            </>
          );
          const rowClass =
            "relative flex h-8 w-full items-center justify-between gap-4 rounded-md text-body-sm text-foreground";
          const interactive = "focus-ring transition-colors motion-hover hover:bg-accent/60";
          // An href from data that isn't a safe link (data:, vbscript:…) leaves the row unlinked.
          const href = sanitizeUrl(item.href);
          return (
            <li key={item.key ?? item.name} data-slot="bar-list-item">
              {href ? (
                renderLink ? (
                  <Slot className={cn(rowClass, interactive)}>{renderLink({ ...item, href }, body) as React.ReactElement}</Slot>
                ) : (
                  <a href={href} className={cn(rowClass, interactive)}>
                    {body}
                  </a>
                )
              ) : onItemSelect ? (
                <button type="button" onClick={() => onItemSelect(item)} className={cn(rowClass, interactive, "pressable text-start")}>
                  {body}
                </button>
              ) : (
                <div className={rowClass}>{body}</div>
              )}
            </li>
          );
        })}
      </ul>
      {limit && sorted.length > limit ? (
        <button
          type="button"
          data-slot="bar-list-toggle"
          aria-expanded={expanded}
          onClick={() => setExpanded((e) => !e)}
          className="inline-flex h-8 items-center justify-self-start rounded-full px-3 text-label text-muted-foreground transition-colors motion-hover pressable focus-ring hover:bg-accent hover:text-accent-foreground"
        >
          {expanded ? labels.showFewer : (showAllLabel ?? labels.showAll(formatNumber(sorted.length, locale)))}
        </button>
      ) : null}
    </div>
  );
}
