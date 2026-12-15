"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { SearchIcon } from "../lib/icons.tsx";
import {
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateHeader,
  EmptyStateMedia,
  EmptyStateTitle,
} from "./empty-state.tsx";
import { useLocale } from "./locale-provider.tsx";
import { Skeleton } from "./skeleton.tsx";

export interface ProductGridProps extends React.ComponentProps<"ul"> {
  /**
   * "auto" fills the row with cards no narrower than `minItemWidth`.
   * A number fixes the columns from the `md` breakpoint (2 below it).
   * Default "auto".
   */
  columns?: "auto" | 2 | 3 | 4 | 5 | 6;
  /** Narrowest card for "auto". Default "13rem". */
  minItemWidth?: string;
  /** Results are loading: sets aria-busy so the update is read once, not per card. */
  loading?: boolean;
  /** Accessible name. Default "Products". */
  label?: string;
}

const fixed: Record<number, string> = {
  2: "md:grid-cols-2",
  3: "md:grid-cols-3",
  4: "md:grid-cols-3 lg:grid-cols-4",
  5: "md:grid-cols-3 lg:grid-cols-5",
  6: "md:grid-cols-4 lg:grid-cols-6",
};

/** A responsive list of products. Rows keep their rhythm whatever the titles' length. */
export function ProductGrid({
  columns = "auto",
  minItemWidth = "13rem",
  loading = false,
  label = "Products",
  className,
  style,
  ...props
}: ProductGridProps) {
  return (
    <ul
      data-slot="product-grid"
      data-columns={columns}
      role="list"
      aria-label={label}
      aria-busy={loading || undefined}
      className={cn(
        "grid gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-10",
        columns === "auto"
          ? "grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(min(var(--product-grid-min),100%),1fr))]"
          : cn("grid-cols-2", fixed[columns]),
        className,
      )}
      style={{ "--product-grid-min": minItemWidth, ...style } as React.CSSProperties}
      {...props}
    />
  );
}

export function ProductGridItem({ className, ...props }: React.ComponentProps<"li">) {
  return <li data-slot="product-grid-item" className={cn("min-w-0 animate-fade-in", className)} {...props} />;
}

export interface ProductGridSkeletonProps extends React.ComponentProps<"li"> {
  /** Cards to draw. Default 8. */
  count?: number;
  /** Image ratio, width ÷ height. Default 0.8 (4:5), matching ProductCard. */
  ratio?: number;
}

/** Placeholder cards with the same shape as vertical ProductCards, so nothing jumps when they arrive. */
export function ProductGridSkeleton({ count = 8, ratio = 0.8, className, ...props }: ProductGridSkeletonProps) {
  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <li key={i} data-slot="product-grid-skeleton" aria-hidden="true" className={cn("grid content-start gap-3", className)} {...props}>
          <Skeleton className="w-full rounded-2xl" style={{ aspectRatio: String(ratio) }} />
          <div className="grid gap-2">
            <Skeleton className="h-3 w-1/3" />
            <Skeleton className="h-5 w-4/5" />
            <Skeleton className="mt-1 h-4 w-1/4" />
          </div>
        </li>
      ))}
    </>
  );
}

export interface ProductGridEmptyProps extends Omit<React.ComponentProps<"div">, "title"> {
  title?: React.ReactNode;
  description?: React.ReactNode;
  /** Usually a "Clear filters" button. */
  action?: React.ReactNode;
  /** Replace the search glass with any icon (lucide, inline SVG, a [data-icon] span, an <img>). */
  icon?: React.ReactNode;
}

/** Nothing matched. Says why in plain words and offers the one way out. Render it instead of the grid. */
export function ProductGridEmpty({
  title = "Nothing matches these filters.",
  description = "Try removing a filter or widening the price range.",
  action,
  icon,
  className,
  ...props
}: ProductGridEmptyProps) {
  return (
    <EmptyState data-slot="product-grid-empty" className={className} {...props}>
      <EmptyStateMedia>
        {icon ?? <SearchIcon />}
      </EmptyStateMedia>
      <EmptyStateHeader>
        <EmptyStateTitle>{title}</EmptyStateTitle>
        <EmptyStateDescription>{description}</EmptyStateDescription>
      </EmptyStateHeader>
      {action ? <EmptyStateActions>{action}</EmptyStateActions> : null}
    </EmptyState>
  );
}

export interface ProductGridHeaderLabels {
  /** "2 results": the count arrives formatted in the locale. */
  results: (count: number, formatted: string) => string;
}

export const defaultProductGridHeaderLabels: ProductGridHeaderLabels = {
  results: (count, formatted) => `${formatted} ${count === 1 ? "result" : "results"}`,
};

export interface ProductGridHeaderProps extends React.ComponentProps<"div"> {
  /** Results found. Announced politely when it changes. */
  count?: number;
  /** Locale for the number. Default: the nearest LocaleProvider (en-US without one). */
  locale?: string;
  /** The count's wording, for translation and plurals. */
  labels?: Partial<ProductGridHeaderLabels>;
}

/** Above the grid: the result count on the left, sort and view controls on the right. */
export function ProductGridHeader({ count, locale: localeProp, labels: labelsProp, className, children, ...props }: ProductGridHeaderProps) {
  const locale = useLocale(localeProp).locale;
  const labels = { ...defaultProductGridHeaderLabels, ...labelsProp };
  return (
    <div data-slot="product-grid-header" className={cn("flex flex-wrap items-center justify-between gap-3", className)} {...props}>
      {count !== undefined ? (
        <p role="status" className="text-body-sm text-muted-foreground tabular-nums">
          {labels.results(count, new Intl.NumberFormat(locale).format(count))}
        </p>
      ) : (
        <span />
      )}
      <div className="flex items-center gap-2">{children}</div>
    </div>
  );
}
