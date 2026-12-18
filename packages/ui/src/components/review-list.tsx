"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { formatDate, formatNumber, toIsoDate } from "../lib/format.ts";
import { CircleCheckIcon, FlagIcon, LanguagesIcon, ThumbsDownIcon, ThumbsUpIcon } from "../lib/icons.tsx";
import { Slot } from "../lib/slot.tsx";
import { toCount, toScore } from "../lib/review-figures.ts";
import { sanitizeImgElementSrc, sanitizeUrl } from "../lib/url.ts";
import { Avatar, AvatarFallback, AvatarImage } from "./avatar.tsx";
import { initialsOf } from "../lib/initials.ts";
import { LightboxCarousel, LightboxCarouselTrigger, type LightboxImage } from "./lightbox-carousel.tsx";
import { useLocale } from "./locale-provider.tsx";
import { useHydrationSafeTimeZone } from "./relative-time.tsx";
import { Rating } from "./rating.tsx";

export { ReviewSummary, type ReviewSummaryProps, type ReviewSummaryBucket } from "./review-summary.tsx";

/** Icon sizing for any icon source: SVG (lucide, heroicons…), an icon font span or an <img> wrapped in [data-icon]. */
export const reviewIconHost =
  "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5 [&_[data-icon]]:inline-flex [&_[data-icon]]:size-3.5 [&_[data-icon]]:shrink-0 [&_[data-icon]]:items-center [&_[data-icon]]:justify-center [&_img]:size-3.5";

/** The toggle chip the review components share: a pill, pink fill when pressed. */
export const reviewChipClass = cn(
  "pressable focus-ring inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-input px-3 text-label whitespace-nowrap text-foreground",
  "hover:border-foreground disabled:pointer-events-none disabled:opacity-50",
  "aria-pressed:border-transparent aria-pressed:bg-highlight aria-pressed:text-highlight-foreground",
  "aria-checked:border-transparent aria-checked:bg-highlight aria-checked:text-highlight-foreground",
  "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_[data-icon]]:inline-flex [&_[data-icon]]:size-4 [&_[data-icon]]:items-center",
);

// ── Words ────────────────────────────────────────────────────────────────

export interface ReviewListLabels {
  readMore: string;
  showLess: string;
  /** Shown instead of the name of an anonymous reviewer. */
  anonymous: string;
  verified: string;
  /** Hidden heading of a review without a title (ReviewCard). */
  reviewBy: (name: string) => string;
  postedOn: (source: string) => string;
  /** After a category score, for screen readers: " out of 5" (number formatted in the locale). */
  outOf: (scale: string) => string;
  /** Name of the photo strip and viewer. */
  photos: string;
  /** Thumbnail name: numbers formatted in the locale, then the photo's alt. */
  openPhoto: (index: string, total: string, alt: string) => string;
  showingOriginal: (from: string) => string;
  showingTranslation: string;
  originalIn: (from: string) => string;
  translatedFrom: (from: string, provider?: string) => string;
  showTranslation: string;
  showOriginal: string;
  status: Record<ReviewStatusValue, string>;
  report: string;
  helpful: string;
  yes: string;
  no: string;
  voted: string;
  voteRemoved: string;
}

export const defaultReviewListLabels: ReviewListLabels = {
  readMore: "Read more",
  showLess: "Show less",
  anonymous: "Anonymous",
  verified: "Verified purchase",
  reviewBy: (name) => `Review by ${name}`,
  postedOn: (source) => `Posted on ${source}`,
  outOf: (scale) => ` out of ${scale}`,
  photos: "Photos from this review",
  openPhoto: (index, total, alt) => `Open photo ${index} of ${total}: ${alt}`,
  showingOriginal: (from) => `Showing the original in ${from}.`,
  showingTranslation: "Showing the translation.",
  originalIn: (from) => `Original in ${from}`,
  translatedFrom: (from, provider) => `Translated from ${from}${provider ? ` · ${provider}` : ""}`,
  showTranslation: "Show translation",
  showOriginal: "Show original",
  status: { published: "Published", pending: "Waiting for moderation", hidden: "Hidden", flagged: "Reported", rejected: "Not published" },
  report: "Report",
  helpful: "Helpful?",
  yes: "Yes",
  no: "No",
  voted: "Thanks for your feedback.",
  voteRemoved: "Vote removed.",
};

export type ReviewListLabelsInput = Partial<Omit<ReviewListLabels, "status">> & { status?: Partial<ReviewListLabels["status"]> };

const ReviewLabelsContext = React.createContext<ReviewListLabels>(defaultReviewListLabels);

/** The review words in effect: defaults, then the nearest ReviewList's labels, then the part's own. */
export function useReviewLabels(own?: ReviewListLabelsInput): ReviewListLabels {
  const inherited = React.useContext(ReviewLabelsContext);
  return React.useMemo(() => (own ? { ...inherited, ...own, status: { ...inherited.status, ...own.status } } : inherited), [inherited, own]);
}

/** Gives review parts outside a ReviewList (a card, a carousel) their words. */
export function ReviewLabelsProvider({ labels, children }: { labels?: ReviewListLabelsInput; children?: React.ReactNode }) {
  const value = useReviewLabels(labels);
  return <ReviewLabelsContext value={value}>{children}</ReviewLabelsContext>;
}

// ── List and item ────────────────────────────────────────────────────────

export interface ReviewListProps extends React.ComponentProps<"ul"> {
  /** 1 (default): a divided list. 2: two columns from md up, as on stay pages; one column on phones. */
  columns?: 1 | 2;
  /** Words for the parts inside, for translation. Defaults in defaultReviewListLabels. */
  labels?: ReviewListLabelsInput;
}

export function ReviewList({ columns = 1, labels: labelsProp, className, ...props }: ReviewListProps) {
  const labels = useReviewLabels(labelsProp);
  return (
    <ReviewLabelsContext value={labels}>
      <ul
        data-slot="review-list"
        data-columns={columns}
        role="list"
        className={cn(
          columns === 1 ? "divide-y divide-border" : "grid gap-x-12 gap-y-10 md:grid-cols-2",
          "group/review-list",
          className,
        )}
        {...props}
      />
    </ReviewLabelsContext>
  );
}

export type ReviewStatusValue = "published" | "pending" | "hidden" | "flagged" | "rejected";

export interface ReviewProps extends React.ComponentProps<"article"> {
  /** Moderation status, exposed as data-status. Pending and hidden reviews are dimmed for their author. */
  status?: ReviewStatusValue;
}

/** One review. Renders a list item holding an article. */
export function Review({ status, className, children, ...props }: ReviewProps) {
  return (
    <li data-slot="review" data-status={status} className="py-6 first:pt-0 last:pb-0 group-data-[columns=2]/review-list:py-0">
      <article className={cn("grid min-w-0 gap-3", className)} {...props}>
        {children}
      </article>
    </li>
  );
}

export function ReviewHeader({ className, ...props }: React.ComponentProps<"header">) {
  return <header data-slot="review-header" className={cn("flex flex-wrap items-center gap-x-3 gap-y-1", className)} {...props} />;
}

export interface ReviewRatingProps {
  value: number;
  /** 5 (stars, default) or 10 (a score tile). */
  scale?: 5 | 10;
  size?: "xs" | "sm" | "md";
  className?: string;
}

export function ReviewRating({ value, scale = 5, size = "sm", className }: ReviewRatingProps) {
  return scale === 10 ? (
    <Rating data-slot="review-rating" variant="numeric" readOnly value={value} max={10} size={size} className={className} />
  ) : (
    <Rating data-slot="review-rating" readOnly value={value} step={0.5} size={size} className={className} />
  );
}

export interface ReviewTitleProps extends React.ComponentProps<"h3"> {
  asChild?: boolean;
}

export function ReviewTitle({ asChild = false, className, ...props }: ReviewTitleProps) {
  const Comp = asChild ? Slot : "h3";
  return <Comp data-slot="review-title" className={cn("font-display text-heading-4 text-foreground text-balance", className)} {...props} />;
}

export interface ReviewBodyProps extends React.ComponentProps<"div"> {
  /** Clamp to this many lines with a "Read more" toggle, shown only when the text overflows. */
  clamp?: number;
  moreLabel?: string;
  lessLabel?: string;
  labels?: ReviewListLabelsInput;
}

export function ReviewBody({ clamp, moreLabel: moreProp, lessLabel: lessProp, labels: labelsProp, className, children, style, ...props }: ReviewBodyProps) {
  const labels = useReviewLabels(labelsProp);
  const moreLabel = moreProp ?? labels.readMore;
  const lessLabel = lessProp ?? labels.showLess;
  const ref = React.useRef<HTMLDivElement>(null);
  const id = React.useId();
  const [expanded, setExpanded] = React.useState(false);
  const [overflows, setOverflows] = React.useState(false);

  React.useLayoutEffect(() => {
    const node = ref.current;
    if (!node || !clamp) return;
    const check = () => {
      if (!expanded) setOverflows(node.scrollHeight - node.clientHeight > 1);
    };
    check();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(check);
    ro.observe(node);
    return () => ro.disconnect();
  }, [clamp, expanded, children]);

  const body = (
    <div
      ref={ref}
      id={id}
      data-slot="review-body"
      data-state={clamp ? (expanded ? "expanded" : "clamped") : undefined}
      className={cn("max-w-prose text-body-sm text-foreground text-pretty [&_p+p]:mt-3", clamp && !expanded && "overflow-hidden", className)}
      style={clamp && !expanded ? { display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: clamp, ...style } : style}
      {...props}
    >
      {children}
    </div>
  );
  if (!clamp) return body;
  return (
    <div className="grid justify-items-start gap-1.5">
      {body}
      {overflows || expanded ? (
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={id}
          data-slot="review-body-toggle"
          onClick={() => setExpanded((v) => !v)}
          className="focus-ring rounded-xs text-label text-foreground underline decoration-primary decoration-2 underline-offset-4 hover:decoration-[3px]"
        >
          {expanded ? lessLabel : moreLabel}
        </button>
      ) : null}
    </div>
  );
}

/** Who wrote it, when, and whether they bought it. */
export function ReviewMeta({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="review-meta"
      className={cn("flex flex-wrap items-center gap-x-2 gap-y-1 text-caption text-muted-foreground", reviewIconHost, className)}
      {...props}
    />
  );
}

export function ReviewAuthor({ className, ...props }: React.ComponentProps<"span">) {
  return <span data-slot="review-author" className={cn("font-semibold text-foreground", className)} {...props} />;
}

export interface ReviewProfileProps extends Omit<React.ComponentProps<"div">, "children"> {
  name: string;
  /** Picture URL; initials show when it is missing or fails. */
  src?: string;
  /** "Lisbon, Portugal", "12 reviews", "4 years on Kairos". */
  subtitle?: React.ReactNode;
  /** Replace the avatar entirely (an icon, a logo). */
  avatar?: React.ReactNode;
  /** Shown as "Anonymous" with a neutral avatar. */
  anonymous?: boolean;
  size?: "md" | "lg";
  labels?: ReviewListLabelsInput;
}

/** Avatar, name and a line about the reviewer: the Airbnb / Google header of a review. */
export function ReviewProfile({ name, src, subtitle, avatar, anonymous = false, size = "lg", labels: labelsProp, className, ...props }: ReviewProfileProps) {
  const labels = useReviewLabels(labelsProp);
  const shownName = anonymous ? labels.anonymous : name;
  return (
    <div data-slot="review-profile" className={cn("flex min-w-0 items-center gap-3", className)} {...props}>
      {avatar ?? (
        <Avatar size={size}>
          {!anonymous && src ? <AvatarImage src={src} alt="" /> : null}
          <AvatarFallback>{anonymous ? "?" : initialsOf(name)}</AvatarFallback>
        </Avatar>
      )}
      <div className="grid min-w-0">
        <span data-slot="review-author" className="truncate text-label text-foreground">{shownName}</span>
        {subtitle ? <span className={cn("truncate text-caption text-muted-foreground", reviewIconHost)}>{subtitle}</span> : null}
      </div>
    </div>
  );
}

export interface ReviewDateProps extends Omit<React.ComponentProps<"time">, "children"> {
  date: Date;
  /** Default: the nearest LocaleProvider. */
  locale?: string;
  /** "date": 2 Nov 2026 (default). "month": November 2026, as stay platforms show it. */
  format?: "date" | "month";
}

export function ReviewDate({ date, locale: localeProp, format = "date", className, ...props }: ReviewDateProps) {
  const { locale } = useLocale(localeProp);
  // An instant: printed in the provider's zone, or UTC until hydration, so server and client agree.
  const timeZone = useHydrationSafeTimeZone();
  return (
    <time data-slot="review-date" dateTime={toIsoDate(date, timeZone)} className={className} {...props}>
      {formatDate(date, locale, format === "month" ? { month: "long", year: "numeric", timeZone } : { day: "numeric", month: "short", year: "numeric", timeZone })}
    </time>
  );
}

export interface ReviewVerifiedProps extends React.ComponentProps<"span"> {
  /** Your own mark instead of the check. */
  icon?: React.ReactNode;
  labels?: ReviewListLabelsInput;
}

/** "Verified purchase", "Verified stay": the platform confirmed it. Say only what was verified. */
export function ReviewVerified({ icon, labels: labelsProp, className, children, ...props }: ReviewVerifiedProps) {
  const labels = useReviewLabels(labelsProp);
  return (
    <span data-slot="review-verified" className={cn("inline-flex items-center gap-1 font-medium text-foreground", reviewIconHost, className)} {...props}>
      {icon ?? <CircleCheckIcon aria-hidden="true" className="size-3.5 text-success" />}
      {children ?? labels.verified}
    </span>
  );
}

export interface ReviewContextProps extends React.ComponentProps<"p"> {
  icon?: React.ReactNode;
}

/** What the review is about: "Stayed 3 nights · July 2026 · Family trip", "Size M · Colour Pine". */
export function ReviewContext({ icon, className, children, ...props }: ReviewContextProps) {
  return (
    <p data-slot="review-context" className={cn("flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-caption text-muted-foreground", reviewIconHost, className)} {...props}>
      {icon ? <span aria-hidden="true" className="inline-flex">{icon}</span> : null}
      {children}
    </p>
  );
}

export interface ReviewSourceProps extends React.ComponentProps<"span"> {
  /** "Google", "Trustpilot", "Our store". */
  source: string;
  icon?: React.ReactNode;
  href?: string;
  labels?: ReviewListLabelsInput;
}

/** Where the review was first posted. Required wherever reviews are shown away from their source. */
export function ReviewSource({ source, icon, href, labels: labelsProp, className, ...props }: ReviewSourceProps) {
  const labels = useReviewLabels(labelsProp);
  // Source URLs come from platform data: javascript:, data: and other schemes drop the link, the text stays.
  const safeHref = sanitizeUrl(href);
  const text = (
    <>
      {icon ? <span aria-hidden="true" className="inline-flex">{icon}</span> : null}
      {labels.postedOn(source)}
    </>
  );
  return (
    <span data-slot="review-source" className={cn("inline-flex items-center gap-1", reviewIconHost, className)} {...props}>
      {safeHref ? (
        <a href={safeHref} className="focus-ring inline-flex items-center gap-1 rounded-xs underline decoration-border underline-offset-4 hover:decoration-foreground">
          {text}
        </a>
      ) : (
        text
      )}
    </span>
  );
}

export interface ReviewCategoryScoresProps extends React.ComponentProps<"dl"> {
  scores: readonly { label: string; value: number }[];
  /** 5 (default) or 10. */
  scale?: 5 | 10;
  locale?: string;
  labels?: ReviewListLabelsInput;
}

/** The scores one reviewer gave per category, as a compact definition list. */
export function ReviewCategoryScores({ scores, scale = 5, locale: localeProp, labels: labelsProp, className, ...props }: ReviewCategoryScoresProps) {
  const { locale } = useLocale(localeProp);
  const labels = useReviewLabels(labelsProp);
  return (
    <dl data-slot="review-category-scores" className={cn("flex flex-wrap gap-x-4 gap-y-1 text-caption", className)} {...props}>
      {scores.map((s) => {
        // A score outside the scale is capped to it; one that is not a number shows "—" and is never stated.
        const value = toScore(s.value, scale);
        return (
          <div key={s.label} className="flex items-baseline gap-1.5">
            <dt className="text-muted-foreground">{s.label}</dt>
            <dd className="font-mono text-foreground tabular-nums">
              {value === undefined ? "—" : formatNumber(value, locale, { maximumFractionDigits: 1 })}
              {value === undefined ? null : <span className="sr-only">{labels.outOf(formatNumber(scale, locale))}</span>}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

export interface ReviewPhotosProps extends Omit<React.ComponentProps<"ul">, "children"> {
  photos: readonly LightboxImage[];
  /** Name of the viewer. Default "Photos from this review". */
  label?: string;
  /** Thumbnails shown before a "+3" tile. Default 4. */
  max?: number;
  labels?: ReviewListLabelsInput;
}

/** Thumbnails attached to one review; they open the full-screen viewer. */
const BLANK_IMAGE = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";

export function ReviewPhotos({ photos: photosProp, label: labelProp, max = 4, labels: labelsProp, className, ...props }: ReviewPhotosProps) {
  const { locale } = useLocale();
  const labels = useReviewLabels(labelsProp);
  const label = labelProp ?? labels.photos;
  // Photo URLs come from platform data: a src that is not a safe image URL (javascript:, data:text/html)
  // becomes an empty image, in the thumbnails and in the viewer.
  const photos = React.useMemo(() => photosProp.map((p) => ({ ...p, src: sanitizeImgElementSrc(p.src) ?? BLANK_IMAGE })), [photosProp]);
  if (photos.length === 0) return null;
  const shown = photos.slice(0, max);
  const rest = photos.length - shown.length;
  return (
    <LightboxCarousel images={photos} label={label}>
      <ul data-slot="review-photos" aria-label={label} className={cn("flex flex-wrap gap-2", className)} {...props}>
        {shown.map((p, i) => (
          <li key={`${p.src}-${i}`} className="relative">
            <LightboxCarouselTrigger index={i} aria-label={labels.openPhoto(formatNumber(i + 1, locale), formatNumber(photos.length, locale), p.alt)} className="size-16 rounded-lg border border-border sm:size-20">
              <img src={p.src} alt="" loading="lazy" />
            </LightboxCarouselTrigger>
            {i === shown.length - 1 && rest > 0 ? (
              <span aria-hidden="true" className="pointer-events-none absolute inset-0 grid place-items-center rounded-lg bg-ink/70 font-display text-heading-4 text-ink-foreground">
                +{rest}
              </span>
            ) : null}
          </li>
        ))}
      </ul>
    </LightboxCarousel>
  );
}

export interface ReviewTranslatedProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** Language the review was written in, as a name: "Spanish". */
  from: string;
  /** The text as written. */
  original: React.ReactNode;
  /** The translated text. */
  children: React.ReactNode;
  showOriginal?: boolean;
  defaultShowOriginal?: boolean;
  onShowOriginalChange?: (showOriginal: boolean) => void;
  /** Who translated it, e.g. "Translated by Google". */
  provider?: string;
  /** Lang tag of the original, so screen readers switch voice. */
  originalLang?: string;
  labels?: ReviewListLabelsInput;
}

/** A translated review with "Translated from Spanish · Show original". Keeps the person's own words one tap away. */
export function ReviewTranslated({
  from,
  original,
  children,
  showOriginal: showProp,
  defaultShowOriginal = false,
  onShowOriginalChange,
  provider,
  originalLang,
  labels: labelsProp,
  className,
  ...props
}: ReviewTranslatedProps) {
  const labels = useReviewLabels(labelsProp);
  const [internal, setInternal] = React.useState(defaultShowOriginal);
  const showOriginal = showProp ?? internal;
  const toggle = () => {
    const next = !showOriginal;
    if (showProp === undefined) setInternal(next);
    onShowOriginalChange?.(next);
    announce(next ? labels.showingOriginal(from) : labels.showingTranslation);
  };
  return (
    <div data-slot="review-translated" data-state={showOriginal ? "original" : "translated"} className={cn("grid gap-2", className)} {...props}>
      <div lang={showOriginal ? originalLang : undefined}>{showOriginal ? original : children}</div>
      <p className={cn("flex flex-wrap items-center gap-x-2 gap-y-1 text-caption text-muted-foreground", reviewIconHost)}>
        <span className="inline-flex items-center gap-1.5">
          <LanguagesIcon aria-hidden="true" className="size-3.5 shrink-0" />
          {showOriginal ? labels.originalIn(from) : labels.translatedFrom(from, provider)}
        </span>
        <button
          type="button"
          aria-pressed={showOriginal}
          onClick={toggle}
          className="focus-ring rounded-xs font-semibold text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground"
        >
          {showOriginal ? labels.showTranslation : labels.showOriginal}
        </button>
      </p>
    </div>
  );
}

export interface ReviewStatusProps extends React.ComponentProps<"span"> {
  status: ReviewStatusValue;
  labels?: ReviewListLabelsInput;
}

/** Where the review stands in moderation. Shape and words carry it, not colour alone. */
export function ReviewStatus({ status, labels: labelsProp, className, children, ...props }: ReviewStatusProps) {
  const labels = useReviewLabels(labelsProp);
  return (
    <span
      data-slot="review-status"
      data-status={status}
      className={cn(
        "inline-flex h-6 w-fit items-center gap-1.5 rounded-full border px-2.5 text-caption font-semibold whitespace-nowrap",
        status === "published" && "border-transparent bg-success text-success-foreground",
        status === "pending" && "border-dashed border-foreground/40 text-foreground",
        status === "hidden" && "border-border text-muted-foreground",
        status === "flagged" && "border-transparent bg-warning text-warning-foreground",
        status === "rejected" && "border-transparent bg-destructive text-destructive-foreground",
        className,
      )}
      {...props}
    >
      <span aria-hidden="true" className={cn("size-1.5 rounded-full bg-current", status === "pending" && "bg-transparent outline outline-1 outline-current outline-dashed")} />
      {children ?? labels.status[status]}
    </span>
  );
}

/** The footer row: helpful votes on one side, report on the other. Wraps on phones. */
export function ReviewActions({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="review-actions" className={cn("flex flex-wrap items-center justify-between gap-x-4 gap-y-2", className)} {...props} />;
}

export interface ReviewReportProps extends React.ComponentProps<"button"> {
  asChild?: boolean;
  icon?: React.ReactNode;
  labels?: ReviewListLabelsInput;
}

/** "Report" as a quiet text button. Use it as the trigger of ReportContentDialog. */
export function ReviewReport({ asChild = false, icon, labels: labelsProp, className, children, ...props }: ReviewReportProps) {
  const labels = useReviewLabels(labelsProp);
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      data-slot="review-report"
      type={asChild ? undefined : "button"}
      className={cn(
        "pressable focus-ring inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-caption font-semibold text-muted-foreground hover:bg-accent hover:text-accent-foreground",
        reviewIconHost,
        className,
      )}
      {...(props as React.HTMLAttributes<HTMLElement>)}
    >
      {asChild ? (
        children
      ) : (
        <>
          {icon ?? <FlagIcon aria-hidden="true" />}
          {children ?? labels.report}
        </>
      )}
    </Comp>
  );
}

export interface ReviewHelpfulProps extends Omit<React.ComponentProps<"div">, "onChange"> {
  /** Votes so far, not counting this person's. */
  yes: number;
  no?: number;
  /** This person's vote. */
  vote?: "yes" | "no" | null;
  defaultVote?: "yes" | "no" | null;
  onVoteChange?: (vote: "yes" | "no" | null) => void;
  /** Show the "No" button. Default true. */
  allowNo?: boolean;
  /** The question. Default "Helpful?". */
  label?: string;
  /** Show thumbs icons in the buttons. Default true. */
  icons?: boolean;
  labels?: ReviewListLabelsInput;
}

/**
 * "Was this helpful?" with two toggle buttons. One vote per person; pressing
 * the same button again takes it back. Counts include the person's vote.
 */
export function ReviewHelpful({
  yes,
  no = 0,
  vote: voteProp,
  defaultVote = null,
  onVoteChange,
  allowNo = true,
  label: labelProp,
  icons = true,
  labels: labelsProp,
  className,
  ...props
}: ReviewHelpfulProps) {
  const { locale } = useLocale();
  const labels = useReviewLabels(labelsProp);
  const label = labelProp ?? labels.helpful;
  // Vote counts from data: NaN, Infinity or negatives count as no votes instead of printing "NaN" or "-1".
  const yesCount = toCount(yes) ?? 0;
  const noCount = toCount(no) ?? 0;
  const [internal, setInternal] = React.useState(defaultVote);
  const vote = voteProp === undefined ? internal : voteProp;
  const set = (next: "yes" | "no") => {
    const value = vote === next ? null : next;
    if (voteProp === undefined) setInternal(value);
    onVoteChange?.(value);
    announce(value ? labels.voted : labels.voteRemoved);
  };
  const button = (kind: "yes" | "no", count: number) => (
    <button
      type="button"
      aria-pressed={vote === kind}
      onClick={() => set(kind)}
      className={cn(reviewChipClass, "h-8 px-2.5 text-caption")}
    >
      {icons ? kind === "yes" ? <ThumbsUpIcon aria-hidden="true" className="size-3.5" /> : <ThumbsDownIcon aria-hidden="true" className="size-3.5" /> : null}
      {kind === "yes" ? labels.yes : labels.no}
      <span className="font-mono tabular-nums opacity-70">
        <span className="sr-only">, </span>
        {formatNumber(count + (vote === kind ? 1 : 0), locale)}
      </span>
    </button>
  );
  const labelId = React.useId();
  return (
    <div data-slot="review-helpful" role="group" aria-labelledby={labelId} className={cn("flex items-center gap-2", className)} {...props}>
      <span id={labelId} className="text-caption text-muted-foreground">{label}</span>
      {button("yes", yesCount)}
      {allowNo ? button("no", noCount) : null}
    </div>
  );
}
