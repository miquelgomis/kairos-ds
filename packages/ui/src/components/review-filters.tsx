"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { formatNumber } from "../lib/format.ts";
import { CircleCheckIcon, CloseIcon, ImageIcon, StarIcon } from "../lib/icons.tsx";
import { useLocale } from "./locale-provider.tsx";
import type { ReviewData } from "./review-card.tsx";
import { reviewChipClass } from "./review-list.tsx";
import { SearchInput } from "./search-input.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select.tsx";
import { SortSelect, type SortOption } from "./sort-select.tsx";

export interface ReviewFilterValue {
  /** Words to find in titles and text. */
  query?: string;
  /** Star levels to keep (whole stars, 1–5). Empty keeps all. */
  ratings?: readonly number[];
  withPhotos?: boolean;
  verified?: boolean;
  /** Topic chips ("Cleanliness", "Noise"): reviews mentioning any of them. */
  topics?: readonly string[];
  /** Language tag, or "all". */
  language?: string;
  sort?: string;
}

export const reviewSortOptions: readonly SortOption[] = [
  { value: "relevant", label: "Most relevant" },
  { value: "newest", label: "Newest" },
  { value: "highest", label: "Highest rated" },
  { value: "lowest", label: "Lowest rated" },
  { value: "helpful", label: "Most helpful" },
];

/** Applies a filter value to reviews as data: query, stars, photos, verified, topics, language, then sort. */
export function filterReviews<T extends ReviewData>(reviews: readonly T[], value: ReviewFilterValue): T[] {
  const q = value.query?.trim().toLocaleLowerCase();
  const textOf = (r: T) => `${r.title ?? ""} ${typeof r.body === "string" ? r.body : ""}`.toLocaleLowerCase();
  const list = reviews.filter((r) => {
    const stars = r.scale === 10 ? Math.max(1, Math.round(r.rating / 2)) : Math.round(r.rating);
    if (value.ratings?.length && !value.ratings.includes(stars)) return false;
    if (value.withPhotos && !r.photos?.length) return false;
    if (value.verified && !r.verified) return false;
    if (value.topics?.length && !value.topics.some((t) => r.topics?.includes(t))) return false;
    if (value.language && value.language !== "all" && r.lang && r.lang !== value.language) return false;
    if (q && !textOf(r).includes(q)) return false;
    return true;
  });
  const score = (r: T) => (r.scale === 10 ? r.rating / 2 : r.rating);
  switch (value.sort) {
    case "newest":
      return list.sort((a, b) => b.date.valueOf() - a.date.valueOf());
    case "highest":
      return list.sort((a, b) => score(b) - score(a) || b.date.valueOf() - a.date.valueOf());
    case "lowest":
      return list.sort((a, b) => score(a) - score(b) || b.date.valueOf() - a.date.valueOf());
    case "helpful":
      return list.sort((a, b) => (b.helpful?.yes ?? 0) - (a.helpful?.yes ?? 0));
    default:
      return list;
  }
}

export interface ReviewFiltersProps extends Omit<React.ComponentProps<"div">, "defaultValue" | "onChange"> {
  value?: ReviewFilterValue;
  defaultValue?: ReviewFilterValue;
  onValueChange?: (value: ReviewFilterValue) => void;
  /** Reviews per star, to show counts on the star chips and disable empty ones. */
  ratingCounts?: Partial<Record<number, number>>;
  /** Topic chips with how many reviews mention them. */
  topics?: readonly { label: string; count?: number; icon?: React.ReactNode }[];
  /** Language choices. A select appears when there are two or more. */
  languages?: readonly { value: string; label: string }[];
  sortOptions?: readonly SortOption[];
  /** Show the search box. Default true. */
  search?: boolean;
  /** Show the "With photos" and "Verified" chips. Default true. */
  photosFilter?: boolean;
  verifiedFilter?: boolean;
  /** Words for "Verified". Default "Verified". */
  verifiedLabel?: string;
  /** Reviews matching now; announced and printed as "24 reviews". */
  resultCount?: number;
  /** Placeholder of the search box. Default "Search reviews". */
  searchPlaceholder?: string;
}

const empty: ReviewFilterValue = {};

/**
 * Narrow and order reviews: search inside them, star chips with counts, with
 * photos, verified only, topic chips, language and sort. Controlled or not;
 * `filterReviews` applies the value to data.
 */
export function ReviewFilters({
  value: valueProp,
  defaultValue = empty,
  onValueChange,
  ratingCounts,
  topics,
  languages,
  sortOptions = reviewSortOptions,
  search = true,
  photosFilter = true,
  verifiedFilter = true,
  verifiedLabel = "Verified",
  resultCount,
  searchPlaceholder = "Search reviews",
  className,
  ...props
}: ReviewFiltersProps) {
  const { locale } = useLocale();
  const [internal, setInternal] = React.useState<ReviewFilterValue>(defaultValue);
  const value = valueProp ?? internal;
  const set = (patch: Partial<ReviewFilterValue>) => {
    const next = { ...value, ...patch };
    if (valueProp === undefined) setInternal(next);
    onValueChange?.(next);
  };
  const toggleIn = (list: readonly (string | number)[] | undefined, item: string | number) =>
    list?.includes(item) ? list.filter((x) => x !== item) : [...(list ?? []), item];

  const active =
    (value.query?.trim() ? 1 : 0) +
    (value.ratings?.length ?? 0) +
    (value.withPhotos ? 1 : 0) +
    (value.verified ? 1 : 0) +
    (value.topics?.length ?? 0) +
    (value.language && value.language !== "all" ? 1 : 0);

  const firstRun = React.useRef(true);
  React.useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    if (resultCount !== undefined) announce(`${formatNumber(resultCount, locale)} ${resultCount === 1 ? "review" : "reviews"}`);
  }, [resultCount, locale]);

  return (
    <div data-slot="review-filters" className={cn("grid min-w-0 gap-3", className)} {...props}>
      <div className="flex flex-wrap items-center gap-2">
        {search ? (
          <SearchInput
            aria-label={searchPlaceholder}
            placeholder={searchPlaceholder}
            value={value.query ?? ""}
            onValueChange={(query) => set({ query })}
            groupClassName="min-w-0 flex-1 basis-full sm:basis-60"
          />
        ) : null}
        <div className="flex flex-wrap items-center gap-1 sm:ms-auto">
          {languages && languages.length > 1 ? (
            <Select value={value.language ?? "all"} onValueChange={(language) => set({ language })}>
              <SelectTrigger aria-label="Language" className="h-9 w-auto gap-1.5 border-transparent pr-2 pl-2.5 hover:border-input">
                <SelectValue />
              </SelectTrigger>
              <SelectContent align="end">
                <SelectItem value="all">All languages</SelectItem>
                {languages.map((l) => (
                  <SelectItem key={l.value} value={l.value}>
                    {l.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : null}
          <SortSelect options={sortOptions} value={value.sort ?? sortOptions[0]?.value} onValueChange={(sort) => set({ sort })} />
        </div>
      </div>
      <div role="group" aria-label="Filter reviews" className="flex flex-wrap items-center gap-2">
        {[5, 4, 3, 2, 1].map((star) => {
          const n = ratingCounts?.[star];
          const pressed = value.ratings?.includes(star) ?? false;
          return (
            <button
              key={star}
              type="button"
              aria-pressed={pressed}
              disabled={n === 0}
              onClick={() => set({ ratings: toggleIn(value.ratings, star) as number[] })}
              className={reviewChipClass}
            >
              <StarIcon aria-hidden="true" className="size-3.5 fill-current" />
              <span aria-hidden="true">{formatNumber(star, locale)}</span>
              {n !== undefined ? <span aria-hidden="true" className="font-mono text-caption tabular-nums opacity-70">{formatNumber(n, locale)}</span> : null}
              <span className="sr-only">{`${formatNumber(star, locale)} ${star === 1 ? "star" : "stars"}${n !== undefined ? `, ${formatNumber(n, locale)} ${n === 1 ? "review" : "reviews"}` : ""}`}</span>
            </button>
          );
        })}
        {photosFilter ? (
          <button type="button" aria-pressed={!!value.withPhotos} onClick={() => set({ withPhotos: !value.withPhotos })} className={reviewChipClass}>
            <ImageIcon aria-hidden="true" />
            With photos
          </button>
        ) : null}
        {verifiedFilter ? (
          <button type="button" aria-pressed={!!value.verified} onClick={() => set({ verified: !value.verified })} className={reviewChipClass}>
            <CircleCheckIcon aria-hidden="true" />
            {verifiedLabel}
          </button>
        ) : null}
        {topics?.map((t) => (
          <button
            key={t.label}
            type="button"
            aria-pressed={value.topics?.includes(t.label) ?? false}
            onClick={() => set({ topics: toggleIn(value.topics, t.label) as string[] })}
            className={reviewChipClass}
          >
            {t.icon ? <span aria-hidden="true" className="inline-flex">{t.icon}</span> : null}
            {t.label}
            {t.count !== undefined ? (
              <>
                <span aria-hidden="true" className="font-mono text-caption tabular-nums opacity-70">{formatNumber(t.count, locale)}</span>
                <span className="sr-only">{`, ${formatNumber(t.count, locale)} ${t.count === 1 ? "review" : "reviews"}`}</span>
              </>
            ) : null}
          </button>
        ))}
      </div>
      {resultCount !== undefined || active > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-2 text-caption text-muted-foreground">
          {resultCount !== undefined ? (
            <p data-slot="review-filters-count">
              {`${formatNumber(resultCount, locale)} ${resultCount === 1 ? "review" : "reviews"}`}
              {active > 0 ? " match" + (resultCount === 1 ? "es" : "") + " these filters" : null}
            </p>
          ) : (
            <span />
          )}
          {active > 0 ? (
            <button
              type="button"
              onClick={() => set({ query: "", ratings: [], withPhotos: false, verified: false, topics: [], language: "all" })}
              className="pressable focus-ring inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 font-semibold text-foreground hover:bg-accent [&_svg]:size-3.5"
            >
              <CloseIcon aria-hidden="true" />
              Clear filters
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
