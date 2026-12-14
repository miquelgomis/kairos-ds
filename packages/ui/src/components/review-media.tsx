"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { formatNumber } from "../lib/format.ts";
import { LightboxCarousel, LightboxCarouselTrigger, type LightboxImage } from "./lightbox-carousel.tsx";
import { useLocale } from "./locale-provider.tsx";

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
}

/**
 * Photos people attached to their reviews, as a strip at the top of the
 * reviews. Each opens the full-screen viewer; the last tile says how many more.
 */
export function ReviewMedia({
  photos,
  title = "Photos from reviews",
  headingLevel = 3,
  max = 6,
  layout = "strip",
  total,
  onShowAll,
  className,
  ...props
}: ReviewMediaProps) {
  const { locale } = useLocale();
  const Heading = `h${headingLevel}` as "h3";
  const headingId = React.useId();
  const images = React.useMemo(
    () => photos.map((p) => ({ ...p, caption: p.caption ?? p.credit })),
    [photos],
  );
  const count = total ?? photos.length;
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
      <LightboxCarousel images={images} label={typeof title === "string" ? title : "Photos from reviews"}>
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
                  aria-label={last ? `Show all ${formatNumber(count, locale)} photos` : `Open photo ${i + 1} of ${formatNumber(count, locale)}: ${p.alt}`}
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
