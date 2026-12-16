"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { formatNumber } from "../lib/format.ts";
import { Button } from "./button.tsx";
import { useLocale } from "./locale-provider.tsx";
import { ReviewCard, type ReviewData } from "./review-card.tsx";
import { reviewChipClass } from "./review-list.tsx";

export interface ReviewWallProps extends Omit<React.ComponentProps<"section">, "title"> {
  reviews: readonly ReviewData[];
  title?: React.ReactNode;
  headingLevel?: 2 | 3 | 4;
  /** Columns from lg up (one on phones, two on tablets). Default 3. */
  columns?: 2 | 3 | 4;
  /** Show source chips ("All", "Google", "App Store") when reviews come from two or more sources. Default true. */
  sourceFilter?: boolean;
  /** Reviews shown at first and added per "Show more". Default 9. 0 shows all. */
  pageSize?: number;
  /** Server paging: called by "Show more" when every loaded review is visible. */
  onLoadMore?: () => void;
  /** More reviews exist on the server. */
  hasMore?: boolean;
  /** Loading the next page. */
  loading?: boolean;
  /** Card style. Default "card". */
  cardVariant?: "card" | "quote";
  /** Lines before "Read more". Default 8: walls favour whole reviews. */
  clamp?: number;
  /** Every string, for translation; counts arrive formatted in the locale. Defaults in defaultReviewWallLabels. */
  labels?: Partial<ReviewWallLabels>;
}

export interface ReviewWallLabels {
  /** Name of the wall when there is no title. */
  label: string;
  source: string;
  all: string;
  showMore: string;
  /** Announced after Show more. */
  shown: (count: string, n: number) => string;
}

export const defaultReviewWallLabels: ReviewWallLabels = {
  label: "Reviews",
  source: "Source",
  all: "All",
  showMore: "Show more reviews",
  shown: (count, n) => `${count} more ${n === 1 ? "review" : "reviews"} shown.`,
};

/**
 * A masonry wall of reviews ("wall of love") with a source filter and
 * "Show more". Cards keep reading order top to bottom, column by column.
 */
export function ReviewWall({
  reviews,
  title,
  headingLevel = 2,
  columns = 3,
  sourceFilter = true,
  pageSize = 9,
  onLoadMore,
  hasMore = false,
  loading = false,
  cardVariant = "card",
  clamp = 8,
  labels: labelsProp,
  className,
  ...props
}: ReviewWallProps) {
  const { locale } = useLocale();
  const l = { ...defaultReviewWallLabels, ...labelsProp };
  const Heading = `h${headingLevel}` as "h2";
  const headingId = React.useId();
  const sources = React.useMemo(() => [...new Set(reviews.map((r) => r.source).filter(Boolean) as string[])], [reviews]);
  const [source, setSource] = React.useState<string | null>(null);
  const [visible, setVisible] = React.useState(pageSize || Infinity);
  const firstNew = React.useRef<number | null>(null);
  const listRef = React.useRef<HTMLUListElement>(null);

  const filtered = source ? reviews.filter((r) => r.source === source) : reviews;
  const shown = filtered.slice(0, visible);
  const moreLocal = shown.length < filtered.length;

  React.useEffect(() => {
    if (firstNew.current === null) return;
    const node = listRef.current?.querySelectorAll<HTMLElement>("[data-slot=review-card]")[firstNew.current];
    firstNew.current = null;
    node?.focus();
  }, [shown.length]);

  const showMore = () => {
    if (moreLocal) {
      firstNew.current = shown.length;
      const next = Math.min(filtered.length, shown.length + (pageSize || filtered.length));
      setVisible(next);
      announce(l.shown(formatNumber(next - shown.length, locale), next - shown.length));
    } else onLoadMore?.();
  };

  return (
    <section data-slot="review-wall" aria-labelledby={title ? headingId : undefined} aria-label={title ? undefined : l.label} className={cn("grid min-w-0 gap-6", className)} {...props}>
      {title || (sourceFilter && sources.length > 1) ? (
        <div className="flex flex-wrap items-end justify-between gap-4">
          {title ? (
            <Heading id={headingId} className="font-display text-heading-2 text-balance">
              {title}
            </Heading>
          ) : null}
          {sourceFilter && sources.length > 1 ? (
            <div role="group" aria-label={l.source} className="flex flex-wrap gap-2">
              {[null, ...sources].map((s) => (
                <button
                  key={s ?? "all"}
                  type="button"
                  aria-pressed={source === s}
                  onClick={() => {
                    setSource(s);
                    setVisible(pageSize || Infinity);
                  }}
                  className={reviewChipClass}
                >
                  {s ?? l.all}
                  <span className="font-mono text-caption tabular-nums opacity-70"><span className="sr-only">, </span>
                    {formatNumber(s ? reviews.filter((r) => r.source === s).length : reviews.length, locale)}
                  </span>
                </button>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
      <ul
        ref={listRef}
        role="list"
        className={cn("gap-4 sm:columns-2", columns === 3 && "lg:columns-3", columns === 4 && "lg:columns-3 xl:columns-4")}
      >
        {shown.map((r) => (
          <li key={r.id} className="mb-4 break-inside-avoid">
            <ReviewCard review={r} variant={cardVariant} clamp={clamp} showReply={false} tabIndex={-1} headingLevel={headingLevel === 4 ? 4 : ((headingLevel + 1) as 3 | 4)} className="outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring" />
          </li>
        ))}
      </ul>
      {moreLocal || (hasMore && onLoadMore) ? (
        <div className="flex justify-center">
          <Button variant="outline" onClick={showMore} pending={loading}>
            {l.showMore}
          </Button>
        </div>
      ) : null}
    </section>
  );
}
