"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { formatPercent } from "../lib/format.ts";
import { ArrowDownIcon, ArrowUpIcon } from "../lib/icons.tsx";
import { Card, type CardProps } from "./card.tsx";
import { useLocale } from "./locale-provider.tsx";

const inset = "px-(--card-pad-x,var(--card-pad))";

export type ChartCardProps = CardProps;

/**
 * A card that frames one chart: a metric name, its value and change, a slot
 * for a period select, the chart, and a footer. Every part is optional.
 */
export function ChartCard({ className, ...props }: ChartCardProps) {
  return <Card data-slot="chart-card" className={cn("min-w-0", className)} {...props} />;
}

/** Title block on the start side, actions (a period select) on the end side. */
export function ChartCardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="chart-card-header"
      className={cn("grid items-start gap-x-4 gap-y-1 has-data-[slot=chart-card-actions]:grid-cols-[minmax(0,1fr)_auto]", inset, className)}
      {...props}
    />
  );
}

/** The metric's name: "Monthly recurring revenue". */
export function ChartCardTitle({ className, ...props }: React.ComponentProps<"h3">) {
  return <h3 data-slot="chart-card-title" className={cn("col-start-1 flex items-center gap-2 font-display text-heading-4 text-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-4 [&_svg]:text-muted-foreground", className)} {...props} />;
}

export function ChartCardDescription({ className, ...props }: React.ComponentProps<"p">) {
  return <p data-slot="chart-card-description" className={cn("col-span-full text-body-sm text-pretty text-muted-foreground", className)} {...props} />;
}

/** The headline figure and its delta, on one baseline. */
export function ChartCardValue({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="chart-card-value"
      className={cn("col-span-full mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1 font-display text-heading-2 text-foreground", className)}
      {...props}
    />
  );
}

export interface ChartCardDeltaProps extends Omit<React.ComponentProps<"span">, "children"> {
  /** Signed change as a ratio: 0.12 for +12%. */
  value: number;
  /** Print the magnitude yourself (an amount instead of a percentage). */
  format?: (abs: number) => string;
  /** Whether up is good news. Cost, churn and latency: false. Default true. */
  upIsGood?: boolean;
  /** The comparison: "vs last month". */
  period?: string;
  /** The direction read before the change, for translation. Default "Up", "Down", "No change". */
  labels?: Partial<ChartCardDeltaLabels>;
}

export type ChartCardDeltaLabels = Record<"up" | "down" | "flat" | "noData", string>;

export const defaultChartCardDeltaLabels: ChartCardDeltaLabels = { up: "Up", down: "Down", flat: "No change", noData: "No data" };

/**
 * The change against a named period. The arrow and the words say the
 * direction; colour only says whether it is good news.
 */
export function ChartCardDelta({ value, format, upIsGood = true, period, labels, className, ...props }: ChartCardDeltaProps) {
  const { locale } = useLocale();
  // NaN or Infinity is no figure at all: say "No data", never "No change 0%" or "Up ∞%".
  if (!Number.isFinite(value)) {
    return (
      <span data-slot="chart-card-delta" data-direction="none" data-trend="neutral" className={cn("inline-flex items-center gap-1 whitespace-nowrap font-sans text-body-sm font-semibold text-muted-foreground", className)} {...props}>
        <span className="sr-only">{labels?.noData ?? defaultChartCardDeltaLabels.noData}</span>
        <span aria-hidden="true">—</span>
      </span>
    );
  }
  const direction = value > 0 ? "up" : value < 0 ? "down" : "flat";
  const good = direction === "flat" ? undefined : (direction === "up") === upIsGood;
  const Icon = direction === "up" ? ArrowUpIcon : direction === "down" ? ArrowDownIcon : null;
  const magnitude = format ? format(Math.abs(value)) : formatPercent(Math.abs(value), locale, { maximumFractionDigits: 1 });
  return (
    <span
      data-slot="chart-card-delta"
      data-direction={direction}
      data-trend={good === undefined ? "neutral" : good ? "good" : "bad"}
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap font-sans text-body-sm font-semibold tabular-nums",
        good === true && "text-success",
        good === false && "text-destructive",
        good === undefined && "text-muted-foreground",
        className,
      )}
      {...props}
    >
      {Icon ? <Icon className="size-3.5" /> : null}
      <span className="sr-only">{labels?.[direction] ?? defaultChartCardDeltaLabels[direction]} </span>
      {direction === "flat" ? "0%" : magnitude}
      {period ? <span className="font-normal text-muted-foreground"> {period}</span> : null}
    </span>
  );
}

/** Controls for the chart: a period select, a segmented control, a menu. */
export function ChartCardActions({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="chart-card-actions" className={cn("col-start-2 row-start-1 flex items-center gap-2 justify-self-end [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-4", className)} {...props} />;
}

/** Holds the chart. */
export function ChartCardContent({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="chart-card-content" className={cn("min-w-0", inset, className)} {...props} />;
}

/** Source, update time, a link to the full report. */
export function ChartCardFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="chart-card-footer"
      className={cn("flex flex-wrap items-center justify-between gap-2 border-t border-border pt-(--card-pad) text-caption text-muted-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-4", inset, className)}
      {...props}
    />
  );
}
