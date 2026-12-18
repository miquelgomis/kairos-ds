"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { formatNumber } from "../lib/format.ts";
import { useLocale } from "./locale-provider.tsx";

export interface ReviewCategory {
  /** "Cleanliness", "Accuracy", "Check-in", "Battery". */
  label: string;
  /** Average on `scale`. */
  value: number;
  /** Any icon: lucide, heroicons, an icon font span, an <img>. */
  icon?: React.ReactNode;
  /** Optional note under the label: "Based on 84 ratings". */
  description?: React.ReactNode;
}

export interface ReviewCategoryBreakdownProps extends React.ComponentProps<"div"> {
  categories: readonly ReviewCategory[];
  /** Top of the scale: 5 (default), 10 or 100. */
  scale?: number;
  /** "bars": label, bar and score per row (default). "tiles": icon, label and score in a grid, Airbnb style. */
  layout?: "bars" | "tiles";
  /** Columns from sm up. Default 2 for bars, 3 for tiles (6 on lg). One column on phones (two for tiles). */
  columns?: 1 | 2 | 3;
  /** Name of the list. Default "Ratings by category". */
  label?: string;
  locale?: string;
  /** Every string, for translation (label wins). Defaults in defaultReviewCategoryBreakdownLabels. */
  labels?: Partial<ReviewCategoryBreakdownLabels>;
}

export interface ReviewCategoryBreakdownLabels {
  label: string;
  /** Spoken after each score: the top of the scale formatted in the locale. */
  outOf: (scale: string) => string;
  /** Read aloud instead of a score that is not a number (NaN, missing): "No score". */
  noScore: string;
}

export const defaultReviewCategoryBreakdownLabels: ReviewCategoryBreakdownLabels = {
  label: "Ratings by category",
  outOf: (scale) => ` out of ${scale}`,
  noScore: "No score",
};

/**
 * Averages per category (cleanliness 4.9, location 4.7…) as labelled bars or
 * an icon grid. Pairs with ReviewSummary.
 */
export function ReviewCategoryBreakdown({
  categories,
  scale = 5,
  layout = "bars",
  columns,
  label: labelProp,
  locale: localeProp,
  labels: labelsProp,
  className,
  ...props
}: ReviewCategoryBreakdownProps) {
  const { locale } = useLocale(localeProp);
  const l = { ...defaultReviewCategoryBreakdownLabels, ...labelsProp };
  const label = labelProp ?? l.label;
  const outOf = l.outOf(formatNumber(Number.isFinite(scale) && scale > 0 ? scale : 5, locale));
  const fmt = (n: number) => formatNumber(n, locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  // A value outside [0, scale] is capped to it; one that is not a number shows "—" and is never stated.
  const top = Number.isFinite(scale) && scale > 0 ? scale : 5;
  const valueOf = (n: number) => (Number.isFinite(n) ? Math.min(top, Math.max(0, n)) : null);
  const scoreOf = (n: number) => {
    const v = valueOf(n);
    return v === null ? (
      <>
        <span aria-hidden="true">—</span>
        <span className="sr-only">{l.noScore}</span>
      </>
    ) : (
      <>
        {fmt(v)}
        <span className="sr-only">{outOf}</span>
      </>
    );
  };
  const cols = columns ?? (layout === "tiles" ? 3 : 2);

  if (layout === "tiles") {
    return (
      <div data-slot="review-category-breakdown" data-layout="tiles" className={cn("min-w-0", className)} {...props}>
        <ul
          aria-label={label}
          className={cn(
            "grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border",
            cols === 2 && "sm:grid-cols-2",
            cols === 3 && "sm:grid-cols-3 lg:grid-cols-6",
            cols === 1 && "grid-cols-1",
          )}
        >
          {categories.map((c) => (
            <li key={c.label} data-slot="review-category" className="grid content-between gap-6 bg-card p-4">
              <div className="grid gap-0.5">
                <span className="text-label text-foreground">{c.label}</span>
                <span className="font-display text-heading-4 tabular-nums">
                  {scoreOf(c.value)}
                </span>
              </div>
              {c.icon ? (
                <span
                  aria-hidden="true"
                  className="text-foreground [&_svg]:size-6 [&_svg]:shrink-0 [&_[data-icon]]:inline-flex [&_[data-icon]]:size-6 [&_[data-icon]]:items-center [&_img]:size-6"
                >
                  {c.icon}
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div data-slot="review-category-breakdown" data-layout="bars" className={cn("min-w-0", className)} {...props}>
      <ul aria-label={label} className={cn("grid gap-x-12 gap-y-3", cols === 2 && "sm:grid-cols-2", cols === 3 && "sm:grid-cols-2 lg:grid-cols-3")}>
        {categories.map((c) => {
          const pct = ((valueOf(c.value) ?? 0) / top) * 100;
          return (
            <li key={c.label} data-slot="review-category" className="grid gap-1.5">
              <div className="flex items-baseline justify-between gap-3">
                <span className="flex min-w-0 items-center gap-2 text-body-sm text-foreground [&_svg]:size-4 [&_svg]:shrink-0 [&_[data-icon]]:inline-flex [&_[data-icon]]:size-4 [&_img]:size-4">
                  {c.icon ? <span aria-hidden="true" className="inline-flex text-muted-foreground">{c.icon}</span> : null}
                  <span className="truncate">{c.label}</span>
                </span>
                <span className="font-mono text-label text-foreground tabular-nums">
                  {scoreOf(c.value)}
                </span>
              </div>
              <span aria-hidden="true" data-slot="review-category-track" className="relative h-1.5 overflow-hidden rounded-full bg-foreground/15">
                <span className="absolute inset-y-0 start-0 rounded-full bg-foreground" style={{ width: `${pct}%` }} />
              </span>
              {c.description ? <span className="text-caption text-muted-foreground">{c.description}</span> : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
