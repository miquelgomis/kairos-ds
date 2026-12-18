"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { formatNumber } from "../lib/format.ts";
import { toCount } from "../lib/review-figures.ts";
import { sanitizeImgElementSrc } from "../lib/url.ts";
import { LightboxCarousel, LightboxCarouselTrigger, type LightboxCarouselLabels, type LightboxImage } from "./lightbox-carousel.tsx";
import { useLocale } from "./locale-provider.tsx";

/** A transparent 1×1 GIF: what a photo with an unsafe src shows instead. */
const BLANK_IMAGE = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";

export interface ReviewMediaItem extends LightboxImage {
  /** Who took it, shown in the viewer caption when no caption is set: "From Ines R., 5 stars". */
  credit?: string;
}

export interface ReviewMediaProps extends Omit<React.ComponentProps<"section">, "children" | "title"> {
  photos: readonly ReviewMediaItem[];
  /** Heading. Default "Photos from reviews". */
  title?: React.ReactNode;
  headingLevel?: 2 | 3 | 4;
  /** Thumbnails before the "+12" tile. Default 6 (4 fit a phone; the strip scrolls sideways). */
  max?: number;
  /** "strip": one scrolling row (default). "grid": wraps into rows. */
  layout?: "strip" | "grid";
  /** Total photos when more exist than you loaded; the last tile says "+n". */
  total?: number;
  /** Called by the last tile when `total` is larger than what is loaded (load the rest, or go to a gallery page). */
  onShowAll?: () => void;
  /** Every string, for translation; numbers arrive formatted in the locale. Defaults in defaultReviewMediaLabels. */
  labels?: Partial<ReviewMediaLabels>;
}

export interface ReviewMediaLabels {
  title: string;
  showAll: (count: string) => string;
  openPhoto: (index: string, total: string, alt: string) => string;
  /** Words of the full-screen viewer. */
  viewer?: Partial<LightboxCarouselLabels>;
}

export const defaultReviewMediaLabels: ReviewMediaLabels = {
  title: "Photos from reviews",
  showAll: (count) => `Show all ${count} photos`,
  openPhoto: (index, total, alt) => `Open photo ${index} of ${total}: ${alt}`,
};

/**
 * Photos people attached to their reviews, as a strip at the top of the
 * reviews. Each opens the full-screen viewer; the last tile says how many more.
 */
export function ReviewMedia({
  photos: photosProp,
  title: titleProp,
  headingLevel = 3,
  max = 6,
  layout = "strip",
  total,
  onShowAll,
  labels: labelsProp,
  className,
  ...props
}: ReviewMediaProps) {
  const { locale } = useLocale();
  const l = { ...defaultReviewMediaLabels, ...labelsProp };
  const title = titleProp ?? l.title;
  const Heading = `h${headingLevel}` as "h3";
  const headingId = React.useId();
  // Photos come from platform data: a src that is not a safe image URL (javascript:, data:text/html)
  // becomes an empty image, so the tile, its number and the "+n" count stay where they were.
  const photos = React.useMemo(
    () => photosProp.map((p) => ({ ...p, src: sanitizeImgElementSrc(p.src) ?? BLANK_IMAGE })),
    [photosProp],
  );
  const images = React.useMemo(
    () => photos.map((p) => ({ ...p, caption: p.caption ?? p.credit })),
    [photos],
  );
  // The total from data can't be below the photos at hand, nor NaN or Infinity ("Open photo 1 of NaN").
  const count = Math.max(photos.length, toCount(total) ?? 0);
  const shown = photos.slice(0, max);
  const hidden = count - shown.length;
  if (photos.length === 0) return null;

  return (
    <section data-slot="review-media" aria-labelledby={headingId} className={cn("grid min-w-0 gap-3", className)} {...props}>
      <div className="flex items-baseline justify-between gap-3">
        <Heading id={headingId} className="font-display text-heading-4">
          {title}
        </Heading>
        <span className="font-mono text-caption text-muted-foreground tabular-nums">{formatNumber(count, locale)}</span>
      </div>
      <LightboxCarousel images={images} label={typeof title === "string" ? title : l.title} labels={l.viewer}>
        <ul
          className={cn(
            "gap-2",
            layout === "strip"
              ? "-mx-1 flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain px-1 pb-1 [scrollbar-width:thin]"
              : "grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6",
          )}
        >
          {shown.map((p, i) => {
            const last = i === shown.length - 1 && hidden > 0;
            const goElsewhere = last && onShowAll && photos.length <= shown.length;
            return (
              <li key={`${p.src}-${i}`} className={cn("relative snap-start", layout === "strip" && "shrink-0")}>
                <LightboxCarouselTrigger
                  index={i}
                  aria-label={last ? l.showAll(formatNumber(count, locale)) : l.openPhoto(formatNumber(i + 1, locale), formatNumber(count, locale), p.alt)}
                  onClick={goElsewhere ? (e) => { e.preventDefault(); onShowAll(); } : undefined}
                  className={cn(
                    "rounded-xl border border-border bg-card",
                    layout === "strip" ? "size-24 sm:size-28" : "aspect-square w-full",
                  )}
                >
                  <img src={p.src} alt="" loading="lazy" />
                </LightboxCarouselTrigger>
                {last ? (
                  <span aria-hidden="true" className="pointer-events-none absolute inset-0 grid place-items-center rounded-xl bg-ink/75 font-display text-heading-3 text-ink-foreground">
                    +{formatNumber(hidden, locale)}
                  </span>
                ) : null}
              </li>
            );
          })}
        </ul>
      </LightboxCarousel>
    </section>
  );
}
