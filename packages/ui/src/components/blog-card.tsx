"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { formatDate, formatNumber } from "../lib/format.ts";
import { Slot } from "../lib/slot.tsx";
import { sanitizeImgElementSrc, sanitizeUrl } from "../lib/url.ts";
import { useLocale } from "./locale-provider.tsx";

export interface BlogCardProps extends React.ComponentProps<"article"> {
  /** vertical: image above. horizontal: image beside, from 32rem of card width. Default vertical. */
  orientation?: "vertical" | "horizontal";
}

/**
 * An article teaser. The whole card is clickable through the title's link,
 * so there is one link per card for keyboards and screen readers, not three.
 */
export function BlogCard({ orientation = "vertical", className, ...props }: BlogCardProps) {
  return (
    <div className="@container/blog-card h-full">
      <article
        data-slot="blog-card"
        data-orientation={orientation}
        className={cn(
          "group/blog-card relative grid h-full content-start gap-4 text-foreground",
          orientation === "horizontal" && "@lg/blog-card:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] @lg/blog-card:items-center @lg/blog-card:gap-8",
          className,
        )}
        {...props}
      />
    </div>
  );
}

export interface BlogCardMediaProps extends React.ComponentProps<"div"> {
  /** Aspect ratio of the frame. Default 16/9. */
  ratio?: "16/9" | "4/3" | "3/2" | "1/1";
}

const ratios = { "16/9": "aspect-video", "4/3": "aspect-[4/3]", "3/2": "aspect-[3/2]", "1/1": "aspect-square" } as const;

/** Cover image frame. Images inside are decorative (alt=""): the title names the article. */
export function BlogCardMedia({ ratio = "16/9", className, ...props }: BlogCardMediaProps) {
  return (
    <div
      data-slot="blog-card-media"
      className={cn(
        "relative overflow-hidden rounded-2xl bg-raised",
        ratios[ratio],
        "[&_img]:size-full [&_img]:object-cover [&_img]:transition-[scale] [&_img]:motion-reveal group-hover/blog-card:[&_img]:scale-[1.02]",
        className,
      )}
      {...props}
    />
  );
}

export function BlogCardBody({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="blog-card-body" className={cn("grid content-start gap-2.5", className)} {...props} />;
}

/** Category · date · reading time, in one quiet line. */
export function BlogCardMeta({ className, children, ...props }: React.ComponentProps<"div">) {
  const items = React.Children.toArray(children).filter(Boolean);
  return (
    <div
      data-slot="blog-card-meta"
      className={cn(
        "flex flex-wrap items-center gap-x-2 gap-y-1 text-caption tabular-nums text-muted-foreground",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5 [&_[data-icon]]:shrink-0",
        className,
      )}
      {...props}
    >
      {items.map((child, i) => (
        <React.Fragment key={i}>
          {i > 0 ? <span aria-hidden="true">·</span> : null}
          {child}
        </React.Fragment>
      ))}
    </div>
  );
}

export interface BlogCardCategoryProps extends React.ComponentProps<"span"> {
  asChild?: boolean;
}

/** The section of the blog. With asChild it can be its own link (it sits above the card link). */
export function BlogCardCategory({ asChild = false, className, ...props }: BlogCardCategoryProps) {
  const Comp = asChild ? Slot : "span";
  return (
    <Comp
      data-slot="blog-card-category"
      className={cn(
        "relative z-10 inline-flex h-6 items-center gap-1 rounded-full border border-border px-2.5 font-semibold text-foreground",
        "[&[href]]:focus-ring [&[href]]:pressable [&[href]:hover]:border-foreground",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5 [&_[data-icon]]:shrink-0",
        className,
      )}
      {...props}
    />
  );
}

export interface BlogCardDateProps extends Omit<React.ComponentProps<"time">, "dateTime"> {
  date: Date | string | number;
  locale?: string;
}

export function BlogCardDate({ date, locale, className, children, ...props }: BlogCardDateProps) {
  // useLocale validates the override: a tag Intl can't read falls back instead of throwing a RangeError.
  const { locale: resolvedLocale, timeZone } = useLocale(locale);
  const d = new Date(date);
  // An unparseable date renders nothing rather than throwing and taking the list down.
  if (Number.isNaN(d.getTime())) return children != null ? <span data-slot="blog-card-date" className={className}>{children}</span> : null;
  return (
    <time data-slot="blog-card-date" dateTime={d.toISOString()} className={className} {...props}>
      {children ?? formatDate(d, resolvedLocale, { day: "numeric", month: "short", year: "numeric", timeZone: timeZone ?? "UTC" })}
    </time>
  );
}

export interface BlogCardReadingTimeProps extends React.ComponentProps<"span"> {
  minutes: number;
  /** Every string, for translation. Defaults in defaultBlogCardReadingTimeLabels. */
  labels?: Partial<BlogCardReadingTimeLabels>;
}

export interface BlogCardReadingTimeLabels {
  /** "5 min read": minutes formatted in the locale. */
  readingTime: (minutes: string, n: number) => string;
}

export const defaultBlogCardReadingTimeLabels: BlogCardReadingTimeLabels = {
  readingTime: (minutes) => `${minutes} min read`,
};

export function BlogCardReadingTime({ minutes, labels, className, children, ...props }: BlogCardReadingTimeProps) {
  const { locale } = useLocale();
  const readingTime = labels?.readingTime ?? defaultBlogCardReadingTimeLabels.readingTime;
  // Minutes that aren't a number (NaN, Infinity) state no reading time: no "NaN min read" or "∞ min read".
  if (!Number.isFinite(minutes) && children == null) return null;
  const n = Number.isFinite(minutes) ? Math.max(1, Math.round(minutes)) : 1;
  return (
    <span data-slot="blog-card-reading-time" className={className} {...props}>
      {children ?? readingTime(formatNumber(n, locale), n)}
    </span>
  );
}

export interface BlogCardTitleProps extends React.ComponentProps<"h3"> {
  /** Article URL. The link stretches over the whole card. */
  href?: string;
  /** Render your router's link as the title link: <BlogCardTitle asChild><Link href=…>Title</Link></BlogCardTitle>. */
  asChild?: boolean;
}

const stretched = cn(
  "focus-ring rounded-xs outline-none after:absolute after:inset-0 after:content-['']",
  "decoration-primary decoration-2 underline-offset-4 transition-colors motion-hover group-hover/blog-card:underline",
);

export function BlogCardTitle({ href: hrefProp, asChild = false, className, children, ...props }: BlogCardTitleProps) {
  // javascript:, data:, vbscript: and other schemes are dropped: the title shows without a link.
  const href = sanitizeUrl(hrefProp);
  return (
    <h3 data-slot="blog-card-title" className={cn("font-display text-heading-3 text-pretty", className)} {...props}>
      {asChild ? <Slot className={stretched}>{children}</Slot> : href ? <a href={href} className={stretched}>{children}</a> : children}
    </h3>
  );
}

export function BlogCardExcerpt({ className, ...props }: React.ComponentProps<"p">) {
  return <p data-slot="blog-card-excerpt" className={cn("line-clamp-3 text-pretty text-body-sm text-muted-foreground", className)} {...props} />;
}

export interface BlogCardAuthorProps extends React.ComponentProps<"div"> {
  name: string;
  avatarSrc?: string;
}

export function BlogCardAuthor({ name, avatarSrc, className, children, ...props }: BlogCardAuthorProps) {
  const safeAvatar = sanitizeImgElementSrc(avatarSrc);
  return (
    <div data-slot="blog-card-author" className={cn("flex items-center gap-2 text-caption text-muted-foreground", className)} {...props}>
      {safeAvatar ? <img src={safeAvatar} alt="" className="size-6 rounded-full object-cover" /> : null}
      <span className="text-foreground">{name}</span>
      {children}
    </div>
  );
}
