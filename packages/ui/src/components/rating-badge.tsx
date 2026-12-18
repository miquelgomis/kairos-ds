"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { formatNumber } from "../lib/format.ts";
import { Slot } from "../lib/slot.tsx";
import { sanitizeUrl } from "../lib/url.ts";
import { useLocale } from "./locale-provider.tsx";
import { Rating } from "./rating.tsx";

export interface RatingBadgeProps extends React.ComponentProps<"div"> {
  /** Average, e.g. 4.8 (or 9.1 on a 10-point scale). */
  rating: number;
  /** 5 (stars, default) or 10 (a score tile). */
  scale?: 5 | 10;
  /** How many reviews. */
  count?: number;
  /** Where the reviews live: "Google", "Trustpilot", "G2", "our customers". Plain text: no third-party logos are bundled. */
  source?: string;
  /** Your own mark for the source (an icon you are licensed to use). Decorative. */
  sourceIcon?: React.ReactNode;
  /** A word for the score: "Excellent". */
  label?: string;
  /** Link to the reviews (on the source site or your page). The badge becomes a link. */
  href?: string;
  /** Open the link in a new tab. Default: true when href is absolute. */
  external?: boolean;
  /** "inline": text-height, for headers and hero lines. "pill": a chip (default). "card": a small panel for footers and sidebars. */
  size?: "inline" | "pill" | "card";
  /** Render your own element (a Next.js Link) with the badge styles. */
  asChild?: boolean;
  locale?: string;
  /** Every string, for translation; numbers arrive formatted in the locale. Defaults in defaultRatingBadgeLabels. */
  labels?: Partial<RatingBadgeLabels>;
}

export interface RatingBadgeLabels {
  /** "1,284 reviews". */
  reviews: (count: string, n: number) => string;
  /** The sentence screen readers hear: "Rated 4.8 out of 5 (Excellent) from 1,284 reviews on Google". */
  sentence: (parts: { score: string; scale: string; label?: string; reviews?: string; source?: string }) => string;
  /** Between the visible count and the source. */
  on: string;
  /** After the sentence when the link opens a new tab. */
  opensInNewTab: string;
  /** The sentence when the rating is not a number (NaN, missing): "No rating yet". */
  noRating: string;
}

export const defaultRatingBadgeLabels: RatingBadgeLabels = {
  reviews: (count, n) => `${count} ${n === 1 ? "review" : "reviews"}`,
  sentence: ({ score, scale, label, reviews, source }) =>
    [`Rated ${score} out of ${scale}`, label ? ` (${label})` : "", reviews ? ` from ${reviews}` : "", source ? ` on ${source}` : ""].join(""),
  on: " on ",
  opensInNewTab: " (opens in a new tab)",
  noRating: "No rating yet",
};

/**
 * The compact aggregate a site shows near its call to action: score, stars,
 * how many reviews and where they come from. One sentence for screen readers;
 * pair it with aggregateRatingJsonLd for search results.
 */
export function RatingBadge({
  rating,
  scale = 5,
  count,
  source,
  sourceIcon,
  label,
  href: hrefProp,
  external,
  size = "pill",
  asChild = false,
  locale: localeProp,
  labels: labelsProp,
  className,
  children,
  ...props
}: RatingBadgeProps) {
  const { locale } = useLocale(localeProp);
  const l = { ...defaultRatingBadgeLabels, ...labelsProp };
  // A rating outside the scale is capped to it; one that is not a number shows "—" and is never stated.
  const rated = Number.isFinite(rating);
  const value = rated ? Math.min(scale, Math.max(0, rating)) : 0;
  const score = rated ? formatNumber(value, locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : "—";
  const reviewCount = count !== undefined && Number.isFinite(count) ? Math.max(0, Math.round(count)) : undefined;
  const countText = reviewCount !== undefined ? l.reviews(formatNumber(reviewCount, locale), reviewCount) : null;
  const sentence = rated
    ? l.sentence({ score, scale: formatNumber(scale, locale), label, reviews: countText ?? undefined, source })
    : [l.noRating, countText ? ` · ${countText}` : "", source ? `${l.on}${source}` : ""].join("");
  // Review URLs come from platform data: javascript:, data: and other schemes drop the link.
  const href = sanitizeUrl(hrefProp) ?? undefined;
  const isExternal = external ?? (href ? /^https?:\/\//.test(href) : false);

  const stars =
    scale === 10 && !rated ? (
      <span className="font-display font-bold text-foreground tabular-nums">{score}</span>
    ) : scale === 10 ? (
      <Rating variant="numeric" readOnly value={value} max={10} size={size === "card" ? "lg" : "xs"} aria-hidden="true" />
    ) : (
      <Rating readOnly value={value} step={0.5} size={size === "card" ? "md" : "xs"} aria-hidden="true" />
    );
  const sourceMark = sourceIcon ? (
    <span
      aria-hidden="true"
      className="inline-flex shrink-0 [&_svg]:size-4 [&_svg]:shrink-0 [&_[data-icon]]:inline-flex [&_[data-icon]]:size-4 [&_img]:size-4 [&_img]:object-contain"
    >
      {sourceIcon}
    </span>
  ) : null;

  const content =
    size === "card" ? (
      <>
        {source ? (
          <span aria-hidden="true" className="flex items-center gap-1.5 text-caption text-muted-foreground">
            {sourceMark}
            {source}
          </span>
        ) : null}
        <span aria-hidden="true" className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {scale === 5 ? <span className="font-display text-heading-2 tabular-nums">{score}</span> : null}
          {stars}
        </span>
        <span aria-hidden="true" className="text-caption text-muted-foreground">
          {[label, countText].filter(Boolean).join(" · ")}
        </span>
      </>
    ) : (
      <span aria-hidden="true" className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
        {scale === 5 ? <span className="font-display font-bold text-foreground tabular-nums">{score}</span> : null}
        {stars}
        {label ? <span className="font-semibold text-foreground">{label}</span> : null}
        {countText || source ? (
          <span className="inline-flex items-center gap-1 text-muted-foreground">
            {countText}
            {source ? (
              <>
                {countText ? l.on : ""}
                {sourceMark}
                <span className="text-foreground">{source}</span>
              </>
            ) : null}
          </span>
        ) : null}
      </span>
    );

  const classes = cn(
    "min-w-0 text-body-sm",
    size === "inline" && "inline-flex items-center",
    size === "pill" && "inline-flex h-auto min-h-9 items-center rounded-full border border-border bg-card px-3.5 py-1.5",
    size === "card" && "grid w-fit min-w-48 gap-1.5 rounded-2xl border border-border bg-card p-4 text-card-foreground",
    href && "focus-ring transition-[translate,box-shadow,border-color] motion-hover hover:border-foreground/40",
    href && size !== "inline" && "hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 active:shadow-xs",
    className,
  );

  const inner = (
    <>
      <span className="sr-only">{sentence}</span>
      {content}
      {children}
    </>
  );

  if (asChild) {
    return (
      <Slot data-slot="rating-badge" data-size={size} className={classes} {...(props as React.HTMLAttributes<HTMLElement>)}>
        {children}
      </Slot>
    );
  }
  if (href) {
    return (
      <a
        data-slot="rating-badge"
        data-size={size}
        href={href}
        target={isExternal ? "_blank" : undefined}
        rel={isExternal ? "noreferrer" : undefined}
        className={classes}
        {...(props as React.ComponentProps<"a">)}
      >
        {inner}
        {isExternal ? <span className="sr-only">{l.opensInNewTab}</span> : null}
      </a>
    );
  }
  // inline badges sit inside sentences (<p>), so they render phrasing content only
  const Root = size === "inline" ? "span" : "div";
  return (
    <Root data-slot="rating-badge" data-size={size} className={classes} {...(props as React.HTMLAttributes<HTMLElement>)}>
      {inner}
    </Root>
  );
}
