"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { formatNumber, formatPercent, formatUnit } from "../lib/format.ts";
import { InboxIcon, ReplyIcon } from "../lib/icons.tsx";
import { Button } from "./button.tsx";
import { useLocale } from "./locale-provider.tsx";
import { useHydratedNow } from "./relative-time.tsx";
import { ReviewCard, renderReviewText, type ReviewData } from "./review-card.tsx";
import { reviewChipClass } from "./review-list.tsx";
import { ReviewReply, ReviewReplyComposer, type ReviewReplyLabels, type ReviewReplyTemplate } from "./review-reply.tsx";

const HOUR = 3_600_000;

export interface ReviewInboxItem {
  review: ReviewData;
  /** Which listing, product or location it is about. */
  target?: React.ReactNode;
}

export type ReviewInboxFilter = "unanswered" | "low" | "all";

/** Reply rate and median reply time of reviews as data. Pure, for dashboards and the inbox header. */
export function getReplyStats(reviews: readonly ReviewData[]) {
  const replied = reviews.filter((r) => r.reply);
  // A reply or review with an invalid date has no reply time; one dated before its review took no time.
  const hours = replied
    .map((r) => (r.reply!.date.valueOf() - r.date.valueOf()) / HOUR)
    .filter((h) => Number.isFinite(h))
    .map((h) => Math.max(0, h))
    .sort((a, b) => a - b);
  const mid = Math.floor(hours.length / 2);
  const median = hours.length === 0 ? null : hours.length % 2 ? hours[mid]! : (hours[mid - 1]! + hours[mid]!) / 2;
  return { total: reviews.length, replied: replied.length, replyRate: reviews.length ? replied.length / reviews.length : 0, medianReplyHours: median };
}

/** "5 hours", "2 days": a duration in the unit that reads best. */
export function formatReplyTime(hours: number, locale = "en") {
  return hours < 48 ? formatUnit(Math.round(hours), "hour", locale, { display: "long" }) : formatUnit(Math.round(hours / 24), "day", locale, { display: "long" });
}

export interface ReviewInboxLabels {
  title: string;
  /** Percent already formatted in the locale. */
  replyRate: (rate: string) => string;
  /** Duration already worded in the locale; starts with its separator. */
  medianReply: (duration: string) => string;
  show: string;
  filters: Record<ReviewInboxFilter, string>;
  allAnswered: string;
  empty: string;
  emptyDescription: string;
  today: string;
  /** Duration already worded in the locale: "Waiting 3 days". */
  waiting: (duration: string) => string;
  replyButton: string;
  /** Words of the replies and the reply box. */
  reply?: Partial<ReviewReplyLabels>;
}

export const defaultReviewInboxLabels: ReviewInboxLabels = {
  title: "Reviews to answer",
  replyRate: (rate) => `Reply rate ${rate}`,
  medianReply: (duration) => ` · median reply ${duration}`,
  show: "Show",
  filters: { unanswered: "Needs a reply", low: "Low ratings", all: "All" },
  allAnswered: "Every review has a reply",
  empty: "No reviews here",
  emptyDescription: "New reviews show up here as they arrive.",
  today: "Today",
  waiting: (duration) => `Waiting ${duration}`,
  replyButton: "Reply",
};

export interface ReviewInboxProps extends Omit<React.ComponentProps<"section">, "title"> {
  items: readonly ReviewInboxItem[];
  /** Publish a reply. Return a promise for the busy state; the reply then shows under the review. */
  onReply: (reviewId: string, text: string) => void | Promise<void>;
  /** Saved replies offered in the composer. */
  templates?: readonly ReviewReplyTemplate[];
  /** Name the replies are signed with: "Casa Lumen". */
  replyAs: string;
  /** Role tag on replies: "Host", "Owner". */
  replyRole?: string;
  filter?: ReviewInboxFilter;
  defaultFilter?: ReviewInboxFilter;
  onFilterChange?: (filter: ReviewInboxFilter) => void;
  /** Ratings at or below this count as low. Default 3 (on 5 stars). */
  lowThreshold?: number;
  title?: React.ReactNode;
  headingLevel?: 2 | 3;
  /** "Now", for "waiting 3 days". Pass it from the server to keep the first render stable. */
  now?: Date;
  /** Every string, for translation; `reply` reaches the replies and the composer. Defaults in defaultReviewInboxLabels. */
  labels?: Partial<Omit<ReviewInboxLabels, "filters">> & { filters?: Partial<ReviewInboxLabels["filters"]> };
}

/**
 * The owner's to-do list of reviews: what still needs a reply (oldest
 * first), the reply rate and median reply time, and a reply box in place.
 */
export function ReviewInbox({
  items,
  onReply,
  templates,
  replyAs,
  replyRole,
  filter: filterProp,
  defaultFilter = "unanswered",
  onFilterChange,
  lowThreshold = 3,
  title: titleProp,
  headingLevel = 2,
  now,
  labels: labelsProp,
  className,
  ...props
}: ReviewInboxProps) {
  const { locale } = useLocale();
  const l = { ...defaultReviewInboxLabels, ...labelsProp, filters: { ...defaultReviewInboxLabels.filters, ...labelsProp?.filters } };
  const title = titleProp ?? l.title;
  const Heading = `h${headingLevel}` as "h2";
  const headingId = React.useId();
  const headingRef = React.useRef<HTMLHeadingElement>(null);
  const [internalFilter, setInternalFilter] = React.useState(defaultFilter);
  const filter = filterProp ?? internalFilter;
  const [replies, setReplies] = React.useState<Record<string, { text: string; date: Date }>>({});
  const [openId, setOpenId] = React.useState<string | null>(null);
  // The device clock is read after hydration, so server and client agree.
  const clientNow = useHydratedNow({ fixed: now });

  const withLocal = items.map((i) => {
    const local = replies[i.review.id];
    return local && !i.review.reply ? { ...i, review: { ...i.review, reply: { author: replyAs, role: replyRole, date: local.date, body: local.text } } } : i;
  });
  const stats = getReplyStats(withLocal.map((i) => i.review));
  const stars = (r: ReviewData) => (r.scale === 10 ? r.rating / 2 : r.rating);
  const unanswered = withLocal.filter((i) => !i.review.reply);
  const counts = { unanswered: unanswered.length, low: withLocal.filter((i) => stars(i.review) <= lowThreshold).length, all: withLocal.length };
  const visible = (filter === "unanswered" ? unanswered : filter === "low" ? withLocal.filter((i) => stars(i.review) <= lowThreshold) : withLocal)
    .slice()
    .sort((a, b) => (filter === "unanswered" ? a.review.date.valueOf() - b.review.date.valueOf() : b.review.date.valueOf() - a.review.date.valueOf()));

  const setFilter = (f: ReviewInboxFilter) => {
    if (filterProp === undefined) setInternalFilter(f);
    onFilterChange?.(f);
  };

  return (
    <section data-slot="review-inbox" aria-labelledby={headingId} className={cn("grid min-w-0 gap-4", className)} {...props}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="grid gap-1">
          <Heading ref={headingRef} id={headingId} tabIndex={-1} className="font-display text-heading-3 outline-none">
            {title}
          </Heading>
          <p className="text-caption text-muted-foreground">
            {l.replyRate(formatPercent(stats.replyRate, locale, { maximumFractionDigits: 0 }))}
            {stats.medianReplyHours !== null ? l.medianReply(formatReplyTime(stats.medianReplyHours, locale)) : null}
          </p>
        </div>
        <div role="group" aria-label={l.show} className="flex flex-wrap gap-2">
          {(["unanswered", "low", "all"] as const).map((f) => (
            <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)} className={reviewChipClass}>
              {l.filters[f]}
              <span className="font-mono text-caption tabular-nums opacity-70"><span className="sr-only">, </span>{formatNumber(counts[f], locale)}</span>
            </button>
          ))}
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="grid justify-items-center gap-2 rounded-2xl border-2 border-dashed border-border p-10 text-center">
          <InboxIcon aria-hidden="true" className="size-6 text-muted-foreground" />
          <p className="font-display text-heading-4">{filter === "unanswered" ? l.allAnswered : l.empty}</p>
          <p className="text-body-sm text-muted-foreground">{l.emptyDescription}</p>
        </div>
      ) : (
        <ul role="list" className="grid gap-3">
          {visible.map(({ review, target }) => {
            // An invalid review date has no wait to show ("Waiting NaN days"); a future one waits 0 days.
            const since = review.date.valueOf();
            const waitingDays = !review.reply && clientNow !== null && Number.isFinite(since) ? Math.max(0, Math.floor((clientNow - since) / (24 * HOUR))) : null;
            const composing = openId === review.id;
            return (
              <li key={review.id} data-slot="review-inbox-item" data-state={review.reply ? "answered" : "unanswered"} className="grid gap-4 rounded-2xl border border-border bg-card p-4 text-card-foreground sm:p-5">
                {target || waitingDays !== null ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 text-caption">
                    {target ? <span className="min-w-0 truncate text-label">{target}</span> : <span />}
                    {waitingDays !== null ? (
                      <span className={cn("inline-flex h-6 items-center rounded-full px-2.5 font-semibold", waitingDays >= 7 ? "bg-warning text-warning-foreground" : "border border-border text-muted-foreground")}>
                        {waitingDays === 0 ? l.today : l.waiting(formatUnit(waitingDays, "day", locale, { display: "long" }))}
                      </span>
                    ) : null}
                  </div>
                ) : null}
                <ReviewCard review={review} variant="plain" clamp={4} showReply={false} headingLevel={headingLevel === 2 ? 3 : 4} />
                {review.reply ? (
                  <ReviewReply author={review.reply.author} role={review.reply.role} avatar={review.reply.avatar} date={review.reply.date} reviewDate={review.date} labels={l.reply}>
                    {renderReviewText(review.reply.body)}
                  </ReviewReply>
                ) : composing ? (
                  <ReviewReplyComposer
                    className="animate-snap-in"
                    replyingAs={replyAs}
                    templates={templates}
                    labels={l.reply}
                    autoFocus
                    onCancel={() => setOpenId(null)}
                    onSubmit={async (text) => {
                      await onReply(review.id, text);
                      setReplies((r) => ({ ...r, [review.id]: { text, date: new Date() } }));
                      setOpenId(null);
                      // the answered review leaves this view: keep focus in the inbox
                      if (filter === "unanswered") requestAnimationFrame(() => headingRef.current?.focus());
                    }}
                  />
                ) : (
                  <div>
                    <Button variant="secondary" size="sm" onClick={() => setOpenId(review.id)}>
                      <ReplyIcon aria-hidden="true" className="rtl:-scale-x-100" />
                      {l.replyButton}
                    </Button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
