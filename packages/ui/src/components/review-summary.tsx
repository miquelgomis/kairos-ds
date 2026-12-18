"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { formatNumber } from "../lib/format.ts";
import { toCount } from "../lib/review-figures.ts";
import { useLocale } from "./locale-provider.tsx";
import { Rating } from "./rating.tsx";

export interface ReviewSummaryBucket<V extends number | string = number | string> {
  /** What `onSelect` receives: a star value, or your own key ("9+", "superb"). */
  value: V;
  /** Row label, e.g. "5 stars" or "Superb 9+". */
  label: string;
  count: number;
}

export interface ReviewSummaryProps<V extends number | string = number> extends Omit<React.ComponentProps<"div">, "onSelect"> {
  /** Average score, e.g. 4.6 (or 8.7 on a 10-point scale). */
  average: number;
  /** Total reviews. */
  count: number;
  /** 5 (stars, default) or 10 (a numeric score tile, Booking style). */
  scale?: 5 | 10;
  /** Reviews per star: { 5: 98, 4: 21, … }. Rows go 5 to 1. */
  distribution?: Partial<Record<number, number>>;
  /** Your own rows instead of `distribution`, e.g. score bands on a 10-point scale. Highest first. */
  buckets?: readonly ReviewSummaryBucket<V>[];
  /** A word for the score: "Excellent", "Guest favourite". */
  label?: React.ReactNode;
  /** Something next to the figure, e.g. a badge or an award mark. */
  badge?: React.ReactNode;
  /** Make each bar a filter button. Receives the bucket value. */
  onSelect?: (value: V) => void;
  /** The bar (or bars) filtering, shown pressed. */
  selected?: V | readonly V[];
  /** "split": figure beside the bars (default); "stacked": figure above; "compact": one line, no bars. */
  layout?: "split" | "stacked" | "compact";
  /** Word for the count. Default { one: "review", other: "reviews" }. */
  noun?: { one: string; other: string };
  /** Default: the nearest LocaleProvider. */
  locale?: string;
  /** Every string, for translation (noun wins). Defaults in defaultReviewSummaryLabels. */
  labels?: Partial<ReviewSummaryLabels>;
}

export interface ReviewSummaryLabels {
  /** Word for the count. */
  noun: { one: string; other: string };
  /** The score as read aloud: "4.8 out of 5" (numbers formatted in the locale). */
  score: (score: string, scale: string) => string;
  /** Row names for star distributions: "5 stars". */
  stars: (star: string, n: number) => string;
  /** Name of the bars. */
  distribution: string;
  /** Read aloud when the average is not a number (NaN, missing): "No rating yet". */
  noRating: string;
}

export const defaultReviewSummaryLabels: ReviewSummaryLabels = {
  noun: { one: "review", other: "reviews" },
  score: (score, scale) => `${score} out of ${scale}`,
  stars: (star, n) => `${star} ${n === 1 ? "star" : "stars"}`,
  distribution: "Rating distribution",
  noRating: "No rating yet",
};

/**
 * The score, the stars, how many people gave it and how the votes spread.
 * With `onSelect` each bar becomes a toggle that filters the list below.
 */
export function ReviewSummary<V extends number | string = number>({
  average: averageProp,
  count: countProp,
  scale = 5,
  distribution,
  buckets: bucketsProp,
  label,
  badge,
  onSelect,
  selected,
  layout = "split",
  noun: nounProp,
  locale: localeProp,
  labels: labelsProp,
  className,
  ...props
}: ReviewSummaryProps<V>) {
  const { locale } = useLocale(localeProp);
  const l = { ...defaultReviewSummaryLabels, ...labelsProp };
  // An average outside the scale is capped to it; one that is not a number shows "—" and is never stated.
  const rated = Number.isFinite(averageProp);
  const average = rated ? Math.min(scale, Math.max(0, averageProp)) : 0;
  const count = Number.isFinite(countProp) ? Math.max(0, Math.round(countProp)) : 0;
  const noun = nounProp ?? l.noun;
  const plural = new Intl.PluralRules(locale).select(count) === "one" ? noun.one : noun.other;
  const figure = rated ? formatNumber(average, locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : "—";
  const rawRows: readonly ReviewSummaryBucket<V>[] =
    // without buckets the values are star numbers, so V is number
    bucketsProp ??
    (distribution
      ? [5, 4, 3, 2, 1].map((star) => ({ value: star as V, label: l.stars(formatNumber(star, locale), star), count: distribution[star] ?? 0 }))
      : []);
  // Bar counts from data: NaN, Infinity, negatives and fractions become whole counts from 0, never "NaN" or "-3" (or a bar wider than its track).
  const rows = rawRows.map((r) => ({ ...r, count: toCount(r.count) ?? 0 }));
  const total = rows.reduce((sum, r) => sum + r.count, 0) || count;
  const isSelected = (v: V) => (Array.isArray(selected) ? (selected as readonly V[]).includes(v) : selected === v);
  const anySelected = Array.isArray(selected) ? selected.length > 0 : selected !== undefined;

  const score = (
    <div data-slot="review-summary-score" className={cn("grid content-start gap-1.5", layout === "compact" && "flex flex-wrap items-center gap-x-3 gap-y-1")}>
      <div className="flex items-center gap-3">
        {scale === 10 && rated ? (
          <Rating variant="numeric" readOnly value={average} max={10} size={layout === "compact" ? "md" : "xl"} getValueText={(v) => l.score(formatNumber(v, locale, { maximumFractionDigits: 1 }), formatNumber(10, locale))} />
        ) : (
          <p className={cn("font-display font-bold tabular-nums", layout === "compact" ? "text-heading-3" : "text-figure")}>
            <span aria-hidden="true">{figure}</span>
            <span className="sr-only">{rated ? l.score(figure, formatNumber(scale, locale)) : l.noRating}</span>
          </p>
        )}
        {badge}
      </div>
      {label ? <p data-slot="review-summary-label" className="font-display text-heading-4 text-balance">{label}</p> : null}
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {scale === 5 && rated ? <Rating readOnly value={average} step={0.5} size="sm" /> : null}
        <p className="text-caption text-muted-foreground">{`${formatNumber(count, locale)} ${plural}`}</p>
      </div>
    </div>
  );

  return (
    <div
      data-slot="review-summary"
      data-layout={layout}
      className={cn("grid gap-5", layout === "split" && "sm:grid-cols-[auto_1fr] sm:gap-10", className)}
      {...props}
    >
      {score}
      {rows.length && layout !== "compact" ? (
        <ul aria-label={l.distribution} className="grid content-start gap-1">
          {rows.map((row) => {
            const pct = total > 0 ? (row.count / total) * 100 : 0;
            const pressed = isSelected(row.value);
            const inner = (
              <>
                <span className="w-16 shrink-0 text-caption text-foreground tabular-nums">{row.label}</span>
                <span aria-hidden="true" data-slot="review-summary-track" className="relative h-2 flex-1 overflow-hidden rounded-full bg-foreground/15">
                  <span
                    data-slot="review-summary-fill"
                    className="absolute inset-y-0 start-0 rounded-full bg-foreground transition-[width] motion-layout"
                    style={{ width: `${pct}%` }}
                  />
                </span>
                <span className="w-12 shrink-0 text-end font-mono text-caption text-muted-foreground tabular-nums">
                  {formatNumber(row.count, locale)}
                  <span className="sr-only"> {row.count === 1 ? noun.one : noun.other}</span>
                </span>
              </>
            );
            return (
              <li key={String(row.value)}>
                {onSelect ? (
                  <button
                    type="button"
                    aria-pressed={pressed}
                    disabled={row.count === 0}
                    data-state={pressed ? "on" : "off"}
                    onClick={() => onSelect(row.value)}
                    className={cn(
                      "focus-ring flex w-full items-center gap-3 rounded-full px-2 py-1 text-start transition-[opacity,background-color] motion-hover",
                      "hover:bg-accent disabled:pointer-events-none disabled:opacity-40",
                      "aria-pressed:bg-highlight aria-pressed:text-highlight-foreground aria-pressed:[&_*]:text-highlight-foreground",
                      "aria-pressed:[&_[data-slot=review-summary-track]]:bg-highlight-foreground/20 aria-pressed:[&_[data-slot=review-summary-fill]]:bg-highlight-foreground",
                      anySelected && !pressed && "opacity-60 hover:opacity-100",
                    )}
                  >
                    {inner}
                  </button>
                ) : (
                  <div className="flex items-center gap-3 px-2 py-1">{inner}</div>
                )}
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
