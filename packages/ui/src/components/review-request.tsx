"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { formatNumber } from "../lib/format.ts";
import { ClockIcon, CloseIcon, ExternalLinkIcon } from "../lib/icons.tsx";
import { sanitizeImgElementSrc, sanitizeUrl } from "../lib/url.ts";
import { Button } from "./button.tsx";
import { useLocale } from "./locale-provider.tsx";
import { useHydratedNow } from "./relative-time.tsx";
import { Rating } from "./rating.tsx";

const DAY = 86_400_000;

export interface ReviewRequestProps extends Omit<React.ComponentProps<"section">, "title"> {
  /** What to review: the stay, the order, the visit. */
  item: { title: React.ReactNode; subtitle?: React.ReactNode; image?: string; imageAlt?: string };
  /** The question. Default "How was it?". */
  question?: React.ReactNode;
  /** A quick star tap. Opens your composer with the rating filled in, or records it. */
  onRate?: (rating: number) => void;
  /** Controlled rating, e.g. after onRate. */
  rating?: number;
  /** Words per star, read aloud and shown: ["Terrible", "Poor", "Okay", "Good", "Excellent"]. */
  ratingLabels?: readonly string[];
  /** Primary action without a star tap: "Write a review". */
  onWrite?: () => void;
  writeLabel?: string;
  /** Last day to write a review; shows "12 days left". */
  deadline?: Date;
  /** "Now" for the countdown. Pass it from the server to keep the first render stable. */
  now?: Date;
  /** Add the double-blind note: reviews publish when both sides write one, or when the window closes. */
  doubleBlind?: boolean;
  /** Your own note under the stars. */
  note?: React.ReactNode;
  /** Ask for a review on another site (Google, Trustpilot): the link and its label. No logos needed. */
  external?: { href: string; label: string };
  onRemindLater?: () => void;
  onDismiss?: () => void;
  /** "card" (default) or "inline": a slim row for order pages and dashboards. */
  variant?: "card" | "inline";
  headingLevel?: 2 | 3 | 4;
  /** Every string, for translation; props such as question win. Defaults in defaultReviewRequestLabels. */
  labels?: Partial<ReviewRequestLabels>;
}

export interface ReviewRequestLabels {
  question: string;
  ratingWords: readonly string[];
  write: string;
  lastDay: string;
  /** Days left (formatted in the locale). */
  daysLeft: (count: string, n: number) => string;
  doubleBlind: string;
  opensInNewTab: string;
  remindLater: string;
  dismiss: string;
}

export const defaultReviewRequestLabels: ReviewRequestLabels = {
  question: "How was it?",
  ratingWords: ["Terrible", "Poor", "Okay", "Good", "Excellent"],
  write: "Write a review",
  lastDay: "Last day to write a review",
  daysLeft: (count, n) => `${count} ${n === 1 ? "day" : "days"} left to write a review`,
  doubleBlind: "Reviews publish when you both write one, or when the window closes. Neither side sees the other first.",
  opensInNewTab: "(opens in a new tab)",
  remindLater: "Remind me later",
  dismiss: "Dismiss",
};

/**
 * The ask after a stay, an order or a visit: what it was, one tap on the
 * stars to start, how long is left, and a way to say "later".
 */
export function ReviewRequest({
  item,
  question: questionProp,
  onRate,
  rating,
  ratingLabels: ratingLabelsProp,
  onWrite,
  writeLabel: writeLabelProp,
  deadline,
  now,
  doubleBlind = false,
  note,
  external,
  onRemindLater,
  onDismiss,
  variant = "card",
  headingLevel = 3,
  labels: labelsProp,
  className,
  ...props
}: ReviewRequestProps) {
  const { locale } = useLocale();
  const l = { ...defaultReviewRequestLabels, ...labelsProp };
  const question = questionProp ?? l.question;
  const ratingLabels = ratingLabelsProp ?? l.ratingWords;
  const writeLabel = writeLabelProp ?? l.write;
  const Heading = `h${headingLevel}` as "h3";
  const headingId = React.useId();
  // The device clock is read after hydration, so server and client agree.
  const clientNow = useHydratedNow({ fixed: now });
  // An invalid deadline has no days left to state ("NaN days left"): the line is left out.
  const deadlineMs = deadline ? deadline.valueOf() : NaN;
  const daysLeft = Number.isFinite(deadlineMs) && clientNow !== null ? Math.max(0, Math.ceil((deadlineMs - clientNow) / DAY)) : null;
  // URLs from data: an unsafe image (javascript:, data:text/html) is left out, and so is an unsafe external link.
  const imageSrc = sanitizeImgElementSrc(item.image);
  const externalHref = external ? sanitizeUrl(external.href) : null;
  const inline = variant === "inline";

  return (
    <section
      data-slot="review-request"
      data-variant={variant}
      aria-labelledby={headingId}
      className={cn(
        "relative grid min-w-0 gap-4 rounded-2xl border border-border bg-card p-5 text-card-foreground",
        // Inline wraps instead of a fixed three-column grid: the question keeps at least 16rem and the actions drop
        // below it when the row is too narrow for all three.
        inline && "flex flex-wrap items-center gap-x-6 gap-y-3 sm:p-4",
        inline && onDismiss && "sm:pe-14",
        className,
      )}
      {...props}
    >
      <div data-slot="review-request-item" className={cn("flex min-w-0 items-center gap-3", !inline && "pe-8", inline && "max-w-full")}>
        {imageSrc ? (
          <img src={imageSrc} alt={item.imageAlt ?? ""} className={cn("shrink-0 rounded-lg border border-border object-cover", inline ? "size-12" : "size-16")} />
        ) : null}
        <div className="grid min-w-0 gap-0.5">
          <p className="truncate text-label text-foreground">{item.title}</p>
          {item.subtitle ? <p className="truncate text-caption text-muted-foreground">{item.subtitle}</p> : null}
        </div>
      </div>
      <div data-slot="review-request-body" className={cn("grid min-w-0 gap-2", inline && "flex-[1_1_16rem]")}>
        <Heading id={headingId} className={cn("font-display text-balance", inline ? "text-heading-4" : "text-heading-3")}>
          {question}
        </Heading>
        {onRate ? (
          <Rating
            aria-labelledby={headingId}
            value={rating ?? 0}
            onValueChange={(v) => v > 0 && onRate(v)}
            size={inline ? "lg" : "xl"}
            labels={ratingLabels}
            showLabel={!inline}
          />
        ) : null}
        {daysLeft !== null || doubleBlind || note ? (
          <div className="grid gap-1 text-caption text-muted-foreground">
            {daysLeft !== null ? (
              <p className="inline-flex items-center gap-1.5 [&_svg]:size-3.5">
                <ClockIcon aria-hidden="true" />
                {daysLeft === 0 ? l.lastDay : l.daysLeft(formatNumber(daysLeft, locale), daysLeft)}
              </p>
            ) : null}
            {doubleBlind ? <p className="text-pretty">{l.doubleBlind}</p> : null}
            {note ? <div className="text-pretty">{note}</div> : null}
          </div>
        ) : null}
      </div>
      {onWrite || externalHref || onRemindLater ? (
        <div data-slot="review-request-actions" className={cn("flex flex-wrap items-center gap-2", inline && "sm:ms-auto sm:justify-end")}>
          {onWrite ? <Button onClick={onWrite}>{writeLabel}</Button> : null}
          {external && externalHref ? (
            <Button asChild variant={onWrite ? "outline" : "primary"}>
              <a href={externalHref} target="_blank" rel="noreferrer">
                {external.label}
                <ExternalLinkIcon aria-hidden="true" />
                <span className="sr-only">{l.opensInNewTab}</span>
              </a>
            </Button>
          ) : null}
          {onRemindLater ? (
            <Button variant="ghost" onClick={onRemindLater}>
              {l.remindLater}
            </Button>
          ) : null}
        </div>
      ) : null}
      {onDismiss ? (
        <button
          type="button"
          aria-label={l.dismiss}
          onClick={onDismiss}
          className={cn(
            "pressable focus-ring absolute end-3 top-3 grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-accent hover:text-accent-foreground [&_svg]:size-4",
          )}
        >
          <CloseIcon aria-hidden="true" />
        </button>
      ) : null}
    </section>
  );
}
