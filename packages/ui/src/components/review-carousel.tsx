"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { ArrowRightIcon } from "../lib/icons.tsx";
import { sanitizeUrl } from "../lib/url.ts";
import { CardCarousel, CardCarouselContent, CardCarouselHeader, CardCarouselItem, CardCarouselNav, CardCarouselProgress, CardCarouselTitle, type CardsPerView } from "./card-carousel.tsx";
import type { CarouselLabels } from "./carousel.tsx";
import { RatingBadge } from "./rating-badge.tsx";
import { ReviewCard, type ReviewData } from "./review-card.tsx";

export interface ReviewCarouselProps extends Omit<React.ComponentProps<"div">, "title"> {
  /** Real reviews only: each needs a date, and a source when it was posted elsewhere. */
  reviews: readonly ReviewData[];
  /** Heading. Default "What customers say". */
  title?: React.ReactNode;
  headingLevel?: 2 | 3 | 4;
  /** The aggregate shown in the header (score, count, source). */
  aggregate?: { rating: number; count: number; source?: string; sourceIcon?: React.ReactNode; scale?: 5 | 10; label?: string };
  /** "See all reviews" link (on your page or on the source). */
  seeAll?: { href: string; label?: string };
  /** Cards per view by breakpoint. Default { base: 1, sm: 2, lg: 3 }. */
  perView?: CardsPerView;
  /** Lines of text before "Read more". Default 5. */
  clamp?: number;
  /** "card" (default) or "quote" (larger text, for landing pages). */
  cardVariant?: "card" | "quote";
  /** Name of the carousel. Default the title when it is a string, else "Reviews". */
  label?: string;
  loop?: boolean;
  /** Every string, for translation. Defaults in defaultReviewCarouselLabels. */
  labels?: Partial<ReviewCarouselLabels>;
}

export interface ReviewCarouselLabels {
  title: string;
  /** Name of the carousel when the title is not a string. */
  label: string;
  seeAll: string;
  /** Words of the carousel itself (slide names, Previous / Next). */
  carousel?: Partial<CarouselLabels>;
}

export const defaultReviewCarouselLabels: ReviewCarouselLabels = {
  title: "What customers say",
  label: "Reviews",
  seeAll: "See all reviews",
};

/**
 * Reviews in a row that pages sideways, with the aggregate and a link to
 * the rest: the review widget of local business sites, stores and landing pages.
 */
export function ReviewCarousel({
  reviews,
  title: titleProp,
  headingLevel = 2,
  aggregate,
  seeAll,
  perView = { base: 1, sm: 2, lg: 3 },
  clamp = 5,
  cardVariant = "card",
  label,
  loop = false,
  labels: labelsProp,
  className,
  ...props
}: ReviewCarouselProps) {
  const l = { ...defaultReviewCarouselLabels, ...labelsProp };
  // An unsafe scheme (javascript:, data:) drops the "See all" link.
  const seeAllHref = seeAll ? sanitizeUrl(seeAll.href) : null;
  const title = titleProp ?? l.title;
  const name = label ?? (typeof title === "string" ? title : l.label);
  return (
    <div data-slot="review-carousel" className={cn("min-w-0", className)} {...props}>
      <CardCarousel label={name} labels={l.carousel} perView={perView} loop={loop} peek="8%">
        <CardCarouselHeader className="flex-wrap items-end">
          <div className="grid min-w-0 gap-2">
            <CardCarouselTitle level={headingLevel}>{title}</CardCarouselTitle>
            {aggregate ? (
              <RatingBadge
                size="inline"
                rating={aggregate.rating}
                count={aggregate.count}
                source={aggregate.source}
                sourceIcon={aggregate.sourceIcon}
                scale={aggregate.scale}
                label={aggregate.label}
              />
            ) : null}
          </div>
          <div className="flex items-center gap-3">
            {seeAllHref ? (
              <a
                href={seeAllHref}
                className="focus-ring inline-flex items-center gap-1.5 rounded-xs text-label text-foreground underline decoration-primary decoration-2 underline-offset-4 hover:decoration-[3px] [&_svg]:size-4"
              >
                {seeAll?.label ?? l.seeAll}
                <ArrowRightIcon aria-hidden="true" className="rtl:-scale-x-100" />
              </a>
            ) : null}
            <CardCarouselNav />
          </div>
        </CardCarouselHeader>
        <CardCarouselContent>
          {reviews.map((r, i) => (
            <CardCarouselItem key={r.id} index={i} className="flex">
              <ReviewCard review={r} variant={cardVariant} clamp={clamp} showReply={false} headingLevel={headingLevel === 4 ? 4 : ((headingLevel + 1) as 3 | 4)} className="w-full" />
            </CardCarouselItem>
          ))}
        </CardCarouselContent>
        <CardCarouselProgress />
      </CardCarousel>
    </div>
  );
}
