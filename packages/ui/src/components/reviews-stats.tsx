"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { formatNumber, formatPercent } from "../lib/format.ts";
import { BarChart } from "./bar-chart.tsx";
import { LineChart } from "./line-chart.tsx";
import { useLocale } from "./locale-provider.tsx";
import { formatReplyTime } from "./review-inbox.tsx";
import { Stat, StatDelta, StatLabel, StatSparkline, StatValue } from "./stat.tsx";

export interface ReviewsStatFigure {
  value: number;
  /** The previous period's value, for the delta. */
  previous?: number;
  /** Recent values, oldest first, drawn as a sparkline. */
  trend?: readonly number[];
}

export interface ReviewsStatsPeriod {
  /** "Jul", "2026-07", a week label. */
  period: string;
  /** Average rating in that period. */
  average: number;
  /** Reviews received in that period. */
  reviews: number;
}

export interface ReviewsStatsProps extends Omit<React.ComponentProps<"section">, "title"> {
  average: ReviewsStatFigure;
  count: ReviewsStatFigure;
  /** Share of reviews with a reply, 0 to 1. */
  replyRate?: ReviewsStatFigure;
  /** Median time to reply, in hours. Lower is better. */
  medianReplyHours?: ReviewsStatFigure;
  /** 5 (default) or 10: the top of the rating scale. */
  scale?: 5 | 10;
  /** The comparison, read with each delta: "vs last 30 days". */
  periodLabel?: string;
  /** Per-period history for the charts: average rating trend and reviews received. */
  history?: readonly ReviewsStatsPeriod[];
  /** Heading. Default "Reviews". */
  title?: React.ReactNode;
  headingLevel?: 2 | 3;
  /** Size used before the charts are measured (server render, tests). */
  chartInitialDimension?: { width: number; height: number };
}

/**
 * The reviews dashboard header: average rating, reviews received, reply rate
 * and median reply time, each against the last period, then the rating trend
 * and the volume per period.
 */
export function ReviewsStats({
  average,
  count,
  replyRate,
  medianReplyHours,
  scale = 5,
  periodLabel = "vs previous period",
  history,
  title = "Reviews",
  headingLevel = 2,
  chartInitialDimension,
  className,
  ...props
}: ReviewsStatsProps) {
  const { locale } = useLocale();
  const Heading = `h${headingLevel}` as "h2";
  const headingId = React.useId();
  const one = (n: number) => formatNumber(n, locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });

  const tile = (
    key: string,
    label: string,
    fig: ReviewsStatFigure,
    value: string,
    delta: { value: number; format: (abs: number) => string; upIsGood?: boolean } | null,
  ) => (
    <Stat key={key} data-slot="reviews-stats-tile" className="rounded-2xl border border-border bg-card p-4 text-card-foreground sm:p-5">
      <StatLabel>{label}</StatLabel>
      <StatValue className="text-heading-3 sm:text-heading-2">{value}</StatValue>
      {delta ? (
        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
          <StatDelta value={delta.value} format={delta.format} upIsGood={delta.upIsGood} className="whitespace-nowrap" />
          <span className="text-caption text-muted-foreground">{periodLabel}</span>
        </div>
      ) : null}
      {fig.trend && fig.trend.length > 1 ? <StatSparkline data={fig.trend} className="mt-1" /> : null}
    </Stat>
  );

  const tiles = [
    tile(
      "average",
      "Average rating",
      average,
      `${one(average.value)}`,
      average.previous !== undefined ? { value: average.value - average.previous, format: (n) => one(n) } : null,
    ),
    tile(
      "count",
      "Reviews",
      count,
      formatNumber(count.value, locale),
      count.previous ? { value: (count.value - count.previous) / count.previous, format: (n) => formatPercent(n, locale, { maximumFractionDigits: 0 }) } : null,
    ),
    replyRate
      ? tile(
          "reply-rate",
          "Reply rate",
          replyRate,
          formatPercent(replyRate.value, locale, { maximumFractionDigits: 0 }),
          replyRate.previous !== undefined
            ? { value: replyRate.value - replyRate.previous, format: (n) => `${formatNumber(Math.round(n * 100), locale)} pts` }
            : null,
        )
      : null,
    medianReplyHours
      ? tile(
          "reply-time",
          "Median reply time",
          medianReplyHours,
          formatReplyTime(medianReplyHours.value, locale),
          medianReplyHours.previous !== undefined
            ? { value: medianReplyHours.value - medianReplyHours.previous, format: (n) => formatReplyTime(n, locale), upIsGood: false }
            : null,
        )
      : null,
  ].filter(Boolean);

  return (
    <section data-slot="reviews-stats" aria-labelledby={headingId} className={cn("grid min-w-0 gap-4", className)} {...props}>
      <Heading id={headingId} className="font-display text-heading-3">
        {title}
      </Heading>
      <div className={cn("grid grid-cols-2 gap-3", tiles.length > 2 && "lg:grid-cols-4")}>{tiles}</div>
      {history && history.length > 1 ? (
        <div className="grid gap-3 lg:grid-cols-2">
          <div className="grid min-w-0 gap-3 rounded-2xl border border-border bg-card p-4 text-card-foreground sm:p-5">
            <p aria-hidden="true" className="text-label">Average rating</p>
            <LineChart
              data={history as ReviewsStatsPeriod[]}
              index="period"
              series={{ average: { label: "Average rating" } }}
              label="Average rating by period"
              valueFormatter={one}
              height={200}
              dots
              referenceLines={[{ value: scale === 10 ? 8 : 4, label: "Goal" }]}
              initialDimension={chartInitialDimension}
            />
          </div>
          <div className="grid min-w-0 gap-3 rounded-2xl border border-border bg-card p-4 text-card-foreground sm:p-5">
            <p aria-hidden="true" className="text-label">Reviews received</p>
            <BarChart
              data={history as ReviewsStatsPeriod[]}
              index="period"
              series={{ reviews: { label: "Reviews received" } }}
              label="Reviews received by period"
              height={200}
              initialDimension={chartInitialDimension}
            />
          </div>
        </div>
      ) : null}
    </section>
  );
}
