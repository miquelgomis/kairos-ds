"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { QuoteIcon } from "../lib/icons.tsx";
import type { LightboxImage } from "./lightbox-carousel.tsx";
import {
  ReviewBody,
  ReviewCategoryScores,
  ReviewContext,
  ReviewDate,
  ReviewPhotos,
  ReviewProfile,
  ReviewRating,
  ReviewSource,
  ReviewStatus,
  ReviewTitle,
  ReviewTranslated,
  ReviewLabelsProvider,
  ReviewVerified,
  useReviewLabels,
  type ReviewListLabelsInput,
  type ReviewStatusValue,
} from "./review-list.tsx";
import { ReviewReply } from "./review-reply.tsx";

/** A review as data. The shape every review component in Kairos accepts. */
export interface ReviewData {
  id: string;
  /** Score on `scale`. */
  rating: number;
  /** 5 (default) or 10. */
  scale?: 5 | 10;
  title?: string;
  /** The text. Strings split on blank lines into paragraphs. */
  body: React.ReactNode;
  author: { name: string; avatar?: string; subtitle?: React.ReactNode; anonymous?: boolean };
  date: Date;
  /** true for "Verified purchase", or your own words: "Verified stay". */
  verified?: boolean | string;
  /** Where it was first posted ("Google"). Required when you show reviews away from their source. */
  source?: string;
  sourceUrl?: string;
  sourceIcon?: React.ReactNode;
  /** "Stayed 3 nights · July 2026", "Size M". */
  context?: React.ReactNode;
  photos?: readonly LightboxImage[];
  categories?: readonly { label: string; value: number }[];
  /** Topics it mentions, used by filters and highlights. */
  topics?: readonly string[];
  helpful?: { yes: number; no?: number };
  status?: ReviewStatusValue;
  /** Language tag of the text as shown, e.g. "en". */
  lang?: string;
  /** The review was machine translated: the language name and the original text. */
  translation?: { from: string; original: React.ReactNode; originalLang?: string; provider?: string };
  reply?: { author: string; role?: string; avatar?: string; date: Date; body: React.ReactNode };
  /** Moderation flags: "Reported 3 times", "Possible fake", "Profanity". */
  flags?: readonly string[];
}

/** Turns a string body into paragraphs; leaves nodes alone. */
export function renderReviewText(body: React.ReactNode): React.ReactNode {
  if (typeof body !== "string") return body;
  return body.split(/\n\s*\n/).map((p, i) => <p key={i}>{p}</p>);
}

export interface ReviewCardProps extends Omit<React.ComponentProps<"article">, "children"> {
  review: ReviewData;
  /**
   * "card" (default): a bordered card for grids and carousels.
   * "plain": no frame, for lists. "quote": a larger pull quote, for marketing.
   */
  variant?: "card" | "plain" | "quote";
  /** Clamp the text to this many lines with "Read more". Default 5 (card), 6 (quote); 0 for all. */
  clamp?: number;
  /** Show the owner's reply when there is one. Default true. */
  showReply?: boolean;
  /** Show moderation status. Default false. */
  showStatus?: boolean;
  /** Heading level of the title. Default 3. */
  headingLevel?: 2 | 3 | 4;
  /** Date as "2 Nov 2026" (default) or "November 2026". */
  dateFormat?: "date" | "month";
  /** Extra controls under the review: helpful votes, report, reply. */
  footer?: React.ReactNode;
  /** Something in the top corner: a select checkbox, a menu. */
  corner?: React.ReactNode;
  /** Words of the card and its parts, for translation. Defaults in defaultReviewListLabels; inside a ReviewList its labels apply. */
  labels?: ReviewListLabelsInput;
}

/**
 * One review that stands on its own: stars, title, text, who and when, the
 * context of the stay or purchase, photos, the owner's reply. Used by the
 * list, the carousel, the wall and the back office.
 */
export function ReviewCard({
  review,
  variant = "card",
  clamp,
  showReply = true,
  showStatus = false,
  headingLevel = 3,
  dateFormat = "date",
  footer,
  corner,
  labels: labelsProp,
  className,
  ...props
}: ReviewCardProps) {
  const labels = useReviewLabels(labelsProp);
  const Heading = `h${headingLevel}` as "h3";
  const lines = clamp ?? (variant === "quote" ? 6 : variant === "card" ? 5 : 0);
  const text = renderReviewText(review.body);
  const verifiedText = review.verified === true ? labels.verified : review.verified || null;
  return (
    <ReviewLabelsProvider labels={labels}>
      <article
        data-slot="review-card"
        data-variant={variant}
        data-status={review.status}
        lang={review.lang}
        className={cn(
          "relative grid min-w-0 content-start gap-3",
          variant !== "plain" && "rounded-2xl border border-border bg-card p-5 text-card-foreground",
          variant === "quote" && "gap-4 sm:p-6",
          review.status === "hidden" || review.status === "rejected" ? "opacity-70" : null,
          className,
        )}
        {...props}
      >
        <div className="flex items-start justify-between gap-3">
          <ReviewProfile
            name={review.author.name}
            src={review.author.avatar}
            subtitle={review.author.subtitle}
            anonymous={review.author.anonymous}
            size={variant === "plain" ? "lg" : "md"}
          />
          {corner ?? (variant === "quote" ? <QuoteIcon aria-hidden="true" className="size-6 shrink-0 text-muted-foreground" /> : null)}
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-caption text-muted-foreground">
          <ReviewRating value={review.rating} scale={review.scale} />
          <ReviewDate date={review.date} format={dateFormat} />
          {verifiedText ? <ReviewVerified>{verifiedText}</ReviewVerified> : null}
          {showStatus && review.status ? <ReviewStatus status={review.status} className="ms-auto" /> : null}
        </div>
        {review.context ? <ReviewContext>{review.context}</ReviewContext> : null}
        {review.title ? (
          <ReviewTitle asChild className={variant === "quote" ? "text-heading-3" : undefined}>
            <Heading>{review.title}</Heading>
          </ReviewTitle>
        ) : (
          <Heading className="sr-only">{labels.reviewBy(review.author.anonymous ? labels.anonymous : review.author.name)}</Heading>
        )}
        {review.translation ? (
          <ReviewTranslated from={review.translation.from} original={<ReviewBody clamp={lines || undefined}>{renderReviewText(review.translation.original)}</ReviewBody>} originalLang={review.translation.originalLang} provider={review.translation.provider}>
            <ReviewBody clamp={lines || undefined} className={variant === "quote" ? "text-body-lg" : undefined}>{text}</ReviewBody>
          </ReviewTranslated>
        ) : (
          <ReviewBody clamp={lines || undefined} className={variant === "quote" ? "text-body-lg" : undefined}>{text}</ReviewBody>
        )}
        {review.categories?.length ? <ReviewCategoryScores scores={review.categories} scale={review.scale} /> : null}
        {review.photos?.length ? <ReviewPhotos photos={review.photos} /> : null}
        {review.source ? (
          <p className="text-caption text-muted-foreground">
            <ReviewSource source={review.source} href={review.sourceUrl} icon={review.sourceIcon} />
          </p>
        ) : null}
        {showReply && review.reply ? (
          <ReviewReply author={review.reply.author} role={review.reply.role} avatar={review.reply.avatar} date={review.reply.date} reviewDate={review.date}>
            {renderReviewText(review.reply.body)}
          </ReviewReply>
        ) : null}
        {footer}
      </article>
    </ReviewLabelsProvider>
  );
}
