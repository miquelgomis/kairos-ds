"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { formatCurrency, formatNumber } from "../lib/format.ts";
import { ChevronLeftIcon, ChevronRightIcon, StarIcon } from "../lib/icons.tsx";
import { Slot } from "../lib/slot.tsx";
import { sanitizeImgElementSrc, sanitizeUrl } from "../lib/url.ts";
import { useLocale } from "./locale-provider.tsx";
import { WishlistButton, type WishlistButtonProps } from "./wishlist-button.tsx";

/** A stay, a car, a flat, a second-hand item: photos you can swipe, the facts, the price. */
export function ListingCard({ className, asChild, ...props }: React.ComponentProps<"article"> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "article";
  return (
    <Comp
      data-slot="listing-card"
      className={cn("group/listing relative flex min-w-0 flex-col gap-3 text-foreground", className)}
      {...(props as React.HTMLAttributes<HTMLElement>)}
    />
  );
}

export interface ListingCardImage {
  src: string;
  alt: string;
}

export interface ListingCardMediaProps extends React.ComponentProps<"div"> {
  images: readonly ListingCardImage[];
  /** Width over height. Default 20/19, the stay-card shape. */
  ratio?: number;
  /** Where a tap on a photo goes (the listing). */
  href?: string;
  /** Names the place in button labels: "Next photo of Casa Azul". */
  name?: string;
  labels?: { previous?: string; next?: string; photo?: (i: number, total: number) => string };
}

/**
 * The photo strip inside the card: swipe or scroll, arrow buttons on hover
 * and focus, dots for position. Badges and the favourite heart go in as children.
 */
export function ListingCardMedia({ images: imagesProp, ratio = 20 / 19, href: hrefProp, name, labels, className, children, style, ...props }: ListingCardMediaProps) {
  // Catalogue data: a javascript:, data:text/html or vbscript: address is never followed or loaded.
  const href = sanitizeUrl(hrefProp) ?? undefined;
  const images = imagesProp.flatMap((img) => {
    const src = sanitizeImgElementSrc(img.src);
    return src ? [{ ...img, src }] : [];
  });
  const l = { previous: "Previous photo", next: "Next photo", photo: (i: number, n: number) => `Photo ${i} of ${n}`, ...labels };
  const track = React.useRef<HTMLDivElement>(null);
  const [index, setIndex] = React.useState(0);
  const total = images.length;
  const of = name ? ` ${name}` : "";

  const go = (to: number) => {
    const el = track.current;
    if (!el) return;
    const clamped = Math.max(0, Math.min(total - 1, to));
    const rtl = getComputedStyle(el).direction === "rtl";
    el.scrollTo({ left: (rtl ? -1 : 1) * clamped * el.clientWidth, behavior: "smooth" });
  };

  return (
    <div
      data-slot="listing-card-media"
      className={cn("relative isolate overflow-hidden rounded-2xl bg-raised", className)}
      style={{ aspectRatio: String(ratio), ...style }}
      {...props}
    >
      <div
        ref={track}
        data-slot="listing-card-track"
        onScroll={(e) => {
          const el = e.currentTarget;
          setIndex(Math.round(Math.abs(el.scrollLeft) / Math.max(1, el.clientWidth)));
        }}
        className="flex size-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {images.map((img, i) => {
          const pic = (
            <img
              src={img.src}
              alt={img.alt}
              loading={i === 0 ? "eager" : "lazy"}
              draggable={false}
              className="size-full object-cover transition-transform motion-hover group-hover/listing:scale-[1.02]"
            />
          );
          return (
            <div key={`${img.src}-${i}`} className="size-full shrink-0 snap-center" aria-hidden={i !== index || undefined}>
              {href ? (
                <a href={href} tabIndex={-1} className="block size-full">
                  {pic}
                </a>
              ) : (
                pic
              )}
            </div>
          );
        })}
      </div>

      {total > 1 ? (
        <>
          <span className="sr-only" aria-live="polite">
            {l.photo(index + 1, total)}
          </span>
          <button
            type="button"
            aria-label={`${l.previous}${of}`}
            onClick={() => go(index - 1)}
            disabled={index === 0}
            className={cn(
              "pressable focus-ring absolute start-2.5 top-1/2 z-[2] -mt-4 grid size-8 place-content-center rounded-full bg-card/95 text-foreground shadow-sm",
              "opacity-0 transition-opacity motion-hover group-hover/listing:opacity-100 focus-visible:opacity-100 pointer-coarse:hidden disabled:invisible",
            )}
          >
            <ChevronLeftIcon className="size-4 rtl:-scale-x-100" />
          </button>
          <button
            type="button"
            aria-label={`${l.next}${of}`}
            onClick={() => go(index + 1)}
            disabled={index === total - 1}
            className={cn(
              "pressable focus-ring absolute end-2.5 top-1/2 z-[2] -mt-4 grid size-8 place-content-center rounded-full bg-card/95 text-foreground shadow-sm",
              "opacity-0 transition-opacity motion-hover group-hover/listing:opacity-100 focus-visible:opacity-100 pointer-coarse:hidden disabled:invisible",
            )}
          >
            <ChevronRightIcon className="size-4 rtl:-scale-x-100" />
          </button>
          <div aria-hidden="true" data-slot="listing-card-dots" className="pointer-events-none absolute inset-x-0 bottom-2.5 z-[2] flex justify-center gap-1.5">
            {images.slice(0, Math.min(total, 5)).map((_, i) => {
              // With more than five photos the dots window follows the current one.
              const start = Math.min(Math.max(0, index - 2), Math.max(0, total - 5));
              const at = start + i;
              return (
                <span
                  key={i}
                  className={cn(
                    "size-1.5 rounded-full bg-card shadow-xs transition-[opacity,scale] motion-hover",
                    at === index ? "opacity-100" : "opacity-55",
                    (i === 0 && start > 0) || (i === 4 && start + 5 < total) ? "scale-75" : "",
                  )}
                />
              );
            })}
          </div>
        </>
      ) : null}
      {children}
    </div>
  );
}

/** "Guest favourite", "Superhost", "New": a pill in the top corner of the photo. Accepts an icon. */
export function ListingCardBadge({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="listing-card-badge"
      className={cn(
        "absolute start-3 top-3 z-[2] inline-flex h-7 items-center gap-1 rounded-full bg-card px-3 text-caption font-semibold text-foreground shadow-sm",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5 [&_[data-icon]]:shrink-0",
        className,
      )}
      {...props}
    />
  );
}

/** The heart. A WishlistButton placed on the photo. */
export function ListingCardFavourite({ className, ...props }: WishlistButtonProps) {
  return (
    <WishlistButton
      data-slot="listing-card-favourite"
      className={cn("absolute end-3 top-3 z-[2]", className)}
      {...props}
    />
  );
}

export function ListingCardBody({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="listing-card-body" className={cn("grid grid-cols-[1fr_auto] gap-x-3 gap-y-0.5", className)} {...props} />;
}

export interface ListingCardTitleProps extends React.ComponentProps<"h3"> {
  /** Makes the whole card a link to this address (the photos keep their own controls). */
  href?: string;
}

/** The place name. With `href`, a stretched link makes the whole card clickable. */
export function ListingCardTitle({ href: hrefProp, className, children, ...props }: ListingCardTitleProps) {
  const href = sanitizeUrl(hrefProp) ?? undefined;
  return (
    <h3 data-slot="listing-card-title" className={cn("min-w-0 truncate text-label", className)} {...props}>
      {href ? (
        <a href={href} className="rounded-xs outline-none after:absolute after:inset-0 after:z-[1] after:rounded-2xl focus-visible:after:outline-2 focus-visible:after:outline-offset-4 focus-visible:after:outline-ring">
          {children}
        </a>
      ) : (
        children
      )}
    </h3>
  );
}

export interface ListingCardRatingProps extends React.ComponentProps<"p"> {
  value?: number;
  count?: number;
  /** Shown instead of a score for listings without reviews. Default labels.new ("New"). */
  newLabel?: string;
  locale?: string;
  /** Every string, for translation. Defaults in defaultListingCardRatingLabels. */
  labels?: Partial<ListingCardRatingLabels>;
}

/** Words of ListingCardRating. The spoken parts sit around the visible score and count. */
export interface ListingCardRatingLabels {
  new: string;
  /** Spoken before the score. */
  rated: string;
  /** Spoken after the score. */
  outOf: string;
  /** Spoken after the review count. */
  reviews: (n: number) => string;
}

export const defaultListingCardRatingLabels: ListingCardRatingLabels = {
  new: "New",
  rated: "Rated ",
  outOf: " out of 5",
  reviews: () => " reviews",
};

/** "★ 4.92 (128)". New listings say "New". */
export function ListingCardRating({ value, count, newLabel, locale, labels, className, ...props }: ListingCardRatingProps) {
  const loc = useLocale(locale).locale;
  const l = { ...defaultListingCardRatingLabels, ...labels };
  return (
    <p data-slot="listing-card-rating" className={cn("flex items-center gap-1 text-body-sm", className)} {...props}>
      <StarIcon className="size-3.5 fill-current" />
      {value === undefined ? (
        <span>{newLabel ?? l.new}</span>
      ) : (
        <>
          <span className="tabular-nums">
            <span className="sr-only">{l.rated}</span>
            {formatNumber(value, loc, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            <span className="sr-only">{l.outOf}</span>
          </span>
          {count !== undefined ? <span className="text-muted-foreground tabular-nums">({formatNumber(count, loc)}<span className="sr-only">{l.reviews(count)}</span>)</span> : null}
        </>
      )}
    </p>
  );
}

/** Secondary lines: "Hosted by Marta · 3 km away", "12–17 May". */
export function ListingCardMeta({ className, ...props }: React.ComponentProps<"p">) {
  return <p data-slot="listing-card-meta" className={cn("col-span-full truncate text-body-sm text-muted-foreground", className)} {...props} />;
}

export interface ListingCardPriceProps extends React.ComponentProps<"p"> {
  /** Price per night (or per unit). */
  amount: number;
  /** Earlier price, struck through. */
  compareAt?: number;
  /** Total for the searched stay, shown next to the nightly price. */
  total?: number;
  /** Nights in the total, used in the total's label. */
  nights?: number;
  currency?: string;
  locale?: string;
  /** "night", "month", "day". Default "night". */
  per?: string;
  labels?: { total?: (n?: number) => string; was?: string };
}

/** "€120 night · €684 total", with the earlier price struck through when reduced. */
export function ListingCardPrice({ amount, compareAt, total, nights, currency: currencyProp, locale, per = "night", labels, className, ...props }: ListingCardPriceProps) {
  const ctx = useLocale(locale);
  const currency = currencyProp ?? ctx.currency;
  const money = (n: number) => formatCurrency(n, currency, ctx.locale, { maximumFractionDigits: 0, minimumFractionDigits: 0 });
  const l = { total: (n?: number) => (n ? `total for ${n} ${n === 1 ? "night" : "nights"}` : "total"), was: "Was", ...labels };
  return (
    <p data-slot="listing-card-price" className={cn("col-span-full mt-1 flex flex-wrap items-baseline gap-x-1.5 text-body-sm", className)} {...props}>
      {compareAt !== undefined && compareAt > amount ? (
        <s className="text-muted-foreground tabular-nums">
          <span className="sr-only">{l.was} </span>
          {money(compareAt)}
        </s>
      ) : null}
      <span className="font-semibold tabular-nums">{money(amount)}</span>
      <span>{per}</span>
      {total !== undefined ? (
        <>
          <span aria-hidden="true" className="text-muted-foreground">·</span>
          <span className="text-muted-foreground underline decoration-foreground/30 underline-offset-2 tabular-nums">
            {money(total)} {l.total(nights)}
          </span>
        </>
      ) : null}
    </p>
  );
}
