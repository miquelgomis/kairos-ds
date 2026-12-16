"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { revealPastStickyStart } from "../lib/sticky-focus.ts";
import { formatNumber } from "../lib/format.ts";
import { CheckIcon, InfoIcon, MinusIcon } from "../lib/icons.tsx";
import { useLocale } from "./locale-provider.tsx";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./tooltip.tsx";

/** true = included, false = not included, string/number/node = a value. */
export type ComparisonValue = boolean | string | number | null | undefined | React.ReactElement;

export interface ComparisonItem {
  id: string;
  name: React.ReactNode;
  /** Small line under the name: price, model size, plan cadence. */
  description?: React.ReactNode;
  /** Usually a button. Rendered at the bottom of the column (and under the name on mobile). */
  action?: React.ReactNode;
  /** Short tag on the header, e.g. "Recommended". */
  badge?: React.ReactNode;
}

export interface ComparisonFeature {
  id: string;
  name: React.ReactNode;
  /** Explains the feature in a tooltip. */
  hint?: React.ReactNode;
  /** Feature id → value per item id. */
  values: Record<string, ComparisonValue>;
}

export interface ComparisonSection {
  id: string;
  title?: React.ReactNode;
  features: readonly ComparisonFeature[];
}

export interface ComparisonTableProps extends React.ComponentProps<"div"> {
  items: readonly ComparisonItem[];
  /** Flat features, or sections with a title row. */
  features?: readonly ComparisonFeature[];
  sections?: readonly ComparisonSection[];
  /** Item to highlight: the recommendation, the winner, the current plan. */
  highlight?: string;
  /** Accessible name / caption. */
  caption: React.ReactNode;
  /** Show the caption visually. Default false (sr-only). */
  showCaption?: boolean;
  /** Width of the feature column. Default "14rem". */
  featureWidth?: string;
  /** Below this container width only one or two items show with a picker. Default 640px. */
  compactBelow?: number;
  /** Items visible side by side in compact mode. Default 1. */
  compactColumns?: 1 | 2;
  /** Every string, for translation. Defaults in defaultComparisonTableLabels. */
  labels?: Partial<ComparisonTableLabels>;
}

export interface ComparisonTableLabels {
  /** Cells, for screen readers. */
  included: string;
  notIncluded: string;
  /** Compact picker captions: one slot, or numbered slots (number formatted in the locale). */
  showing: string;
  compare: (slot: string) => string;
  /** After the highlighted item in the picker. */
  recommended: string;
  /** Name of a feature's hint button. */
  moreAbout: string;
}

export const defaultComparisonTableLabels: ComparisonTableLabels = {
  included: "Included",
  notIncluded: "Not included",
  showing: "Showing",
  compare: (slot) => `Compare ${slot}`,
  recommended: " (recommended)",
  moreAbout: "More about this feature",
};

function renderValue(value: ComparisonValue, labels: ComparisonTableLabels) {
  if (value === true)
    return (
      <>
        <CheckIcon aria-hidden="true" className="size-4 text-foreground" />
        <span className="sr-only">{labels.included}</span>
      </>
    );
  if (value === false || value == null || value === "")
    return (
      <>
        <MinusIcon aria-hidden="true" className="size-4 text-muted-foreground/60" />
        <span className="sr-only">{labels.notIncluded}</span>
      </>
    );
  return value;
}

function useContainerWidth(ref: React.RefObject<HTMLElement | null>) {
  const [width, setWidth] = React.useState(0);
  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => setWidth(el.getBoundingClientRect().width);
    read();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return width;
}

/**
 * Feature × item matrix: plans, models, eval runs. Sticky header and feature
 * column, one highlighted column, and on narrow screens a picker shows one
 * (or two) items at a time instead of squeezing every column.
 */
export function ComparisonTable({
  items,
  features,
  sections,
  highlight,
  caption,
  showCaption = false,
  featureWidth = "14rem",
  compactBelow = 640,
  compactColumns = 1,
  labels: labelsProp,
  className,
  ...props
}: ComparisonTableProps) {
  const { locale } = useLocale();
  const labels = { ...defaultComparisonTableLabels, ...labelsProp };
  const rootRef = React.useRef<HTMLDivElement>(null);
  const width = useContainerWidth(rootRef);
  const compact = width > 0 && width < compactBelow && items.length > compactColumns;
  const initial = React.useMemo(() => {
    const start = Math.max(0, items.findIndex((i) => i.id === highlight));
    return items.slice(start, start + compactColumns).map((i) => i.id);
  }, [items, highlight, compactColumns]);
  const [picked, setPicked] = React.useState<string[]>(initial);
  const shown = compact ? items.filter((i) => picked.includes(i.id)).slice(0, compactColumns) : items;
  const visible = shown.length ? shown : items.slice(0, compactColumns);
  const groups: readonly ComparisonSection[] = sections ?? [{ id: "all", features: features ?? [] }];
  const pickerId = React.useId();

  const colClass = (id: string) => (id === highlight ? "bg-raised" : undefined);

  return (
    <TooltipProvider>
    <div
      ref={rootRef}
      data-slot="comparison-table"
      data-layout={compact ? "compact" : "full"}
      className={cn("flex min-w-0 flex-col gap-3", className)}
      {...props}
    >
      {compact ? (
        <div data-slot="comparison-table-picker" className="flex gap-2">
          {Array.from({ length: compactColumns }, (_, slot) => (
            <label key={slot} className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="text-caption text-muted-foreground">{compactColumns > 1 ? labels.compare(formatNumber(slot + 1, locale)) : labels.showing}</span>
              <select
                id={`${pickerId}-${slot}`}
                value={visible[slot]?.id ?? ""}
                onChange={(e) => {
                  const next = [...visible.map((v) => v.id)];
                  next[slot] = e.target.value;
                  setPicked(next);
                }}
                className="h-11 w-full rounded-lg border border-input bg-background px-3 text-body-sm shadow-xs focus-ring"
              >
                {items.map((item) => (
                  <option key={item.id} value={item.id}>
                    {typeof item.name === "string" ? item.name : item.id}
                    {item.id === highlight ? labels.recommended : ""}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
      ) : null}
      <div data-slot="comparison-table-viewport" onFocus={revealPastStickyStart} className="relative min-w-0 overflow-auto overscroll-x-contain rounded-2xl border border-border bg-card text-card-foreground">
        <table className="w-full border-separate border-spacing-0 text-body-sm" style={{ minWidth: compact ? undefined : `calc(${featureWidth} + ${items.length} * 9rem)` }}>
          <caption className={cn(showCaption ? "caption-top px-4 pt-4 pb-2 text-start font-display text-heading-4 text-balance" : "sr-only")}>{caption}</caption>
          <colgroup>
            <col style={{ width: compact ? "45%" : featureWidth }} />
            {visible.map((item) => (
              <col key={item.id} />
            ))}
          </colgroup>
          <thead>
            <tr>
              <td className="sticky top-0 start-0 z-[3] border-b border-border bg-card" />
              {visible.map((item) => (
                <th
                  key={item.id}
                  scope="col"
                  data-highlighted={item.id === highlight || undefined}
                  className={cn(
                    "sticky top-0 z-[2] border-b border-border bg-card p-3 text-start align-bottom font-normal",
                    // the recommended column: a raised tone and a 2px foreground cap
                    item.id === highlight && "border-t-2 border-t-foreground bg-raised",
                  )}
                >
                  <div className="flex flex-col gap-1">
                    {item.badge ? <span data-slot="comparison-table-badge" className="inline-flex w-fit items-center gap-1 rounded-full bg-foreground px-2 py-0.5 text-caption font-semibold text-background animate-snap-in [&_svg]:size-3 [&_svg]:shrink-0">{item.badge}</span> : null}
                    <span className="font-display text-heading-4 text-foreground">{item.name}</span>
                    {item.description ? <span className="text-caption text-muted-foreground">{item.description}</span> : null}
                    {compact && item.action ? <div className="mt-2">{item.action}</div> : null}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          {groups.map((group) => (
            <tbody key={group.id} data-slot="comparison-table-section">
              {group.title ? (
                <tr>
                  <th
                    scope="colgroup"
                    colSpan={visible.length + 1}
                    className="sticky start-0 border-b border-border bg-card px-3 pt-5 pb-2 text-start text-label text-foreground"
                  >
                    {group.title}
                  </th>
                </tr>
              ) : null}
              {group.features.map((feature) => (
                <tr key={feature.id} className="group/row">
                  <th
                    scope="row"
                    className="sticky start-0 z-[1] border-e border-b border-border bg-card p-3 text-start font-normal text-foreground transition-colors motion-hover group-hover/row:bg-raised"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      {feature.name}
                      {feature.hint ? (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <button
                              type="button"
                              aria-label={labels.moreAbout}
                              className="inline-flex size-6 items-center justify-center rounded-full text-muted-foreground transition-colors motion-hover hover:bg-accent hover:text-foreground pressable focus-ring pointer-coarse:size-11"
                            >
                              <InfoIcon aria-hidden="true" className="size-3.5" />
                            </button>
                          </TooltipTrigger>
                          <TooltipContent className="max-w-64">{feature.hint}</TooltipContent>
                        </Tooltip>
                      ) : null}
                    </span>
                  </th>
                  {visible.map((item) => {
                    const value = feature.values[item.id];
                    return (
                      <td key={item.id} className={cn("border-b border-border p-3 align-middle tabular-nums transition-colors motion-hover group-hover/row:bg-raised [&_svg:not([class*='size-'])]:size-4 [&_svg]:shrink-0", colClass(item.id))}>
                        <span className="inline-flex items-center gap-1.5">{renderValue(value, labels)}</span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          ))}
          {!compact && items.some((i) => i.action) ? (
            <tfoot>
              <tr>
                <td className="sticky start-0 border-e border-border bg-card" />
                {visible.map((item) => (
                  <td key={item.id} className={cn("p-3", colClass(item.id))}>
                    {item.action}
                  </td>
                ))}
              </tr>
            </tfoot>
          ) : null}
        </table>
      </div>
    </div>
    </TooltipProvider>
  );
}
