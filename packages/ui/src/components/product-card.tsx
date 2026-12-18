"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { formatNumber } from "../lib/format.ts";
import { Slot } from "../lib/slot.tsx";
import { sanitizeUrl } from "../lib/url.ts";
import { resolveAspectRatio, type AspectRatioValue } from "./aspect-ratio.tsx";
import { Badge } from "./badge.tsx";
import { Rating, type RatingProps } from "./rating.tsx";
import { useLocale } from "./locale-provider.tsx";

export type ProductCardVariant = "vertical" | "horizontal" | "compact";

const ProductCardContext = React.createContext<{ variant: ProductCardVariant }>({ variant: "vertical" });

export interface ProductCardProps extends React.ComponentProps<"article"> {
  /**
   * "vertical": image above text (grids).
   * "horizontal": image beside text (lists, search results).
   * "compact": small thumbnail row (recently viewed, cross-sells, mini cart).
   * Default "vertical".
   */
  variant?: ProductCardVariant;
  asChild?: boolean;
}

/**
 * A product in a list. Composed from parts, so a card can be as plain as an
 * image, a title and a price, or carry badges, swatches, a rating, a quick add
 * and a wishlist toggle. The title link stretches over the whole card; the
 * buttons inside sit above it and stay separately reachable.
 */
export function ProductCard({ variant = "vertical", asChild = false, className, ...props }: ProductCardProps) {
  const Comp = asChild ? Slot : "article";
  return (
    <ProductCardContext value={{ variant }}>
      <Comp
        data-slot="product-card"
        data-variant={variant}
        className={cn(
          "group/product relative isolate text-foreground",
          variant === "vertical" && "flex flex-col gap-3",
          variant === "horizontal" && "grid grid-cols-[minmax(6rem,38%)_minmax(0,1fr)] items-start gap-4 sm:gap-5",
          variant === "compact" && "grid grid-cols-[4rem_minmax(0,1fr)] items-center gap-3",
          className,
        )}
        {...props}
      />
    </ProductCardContext>
  );
}

export interface ProductCardMediaProps extends React.ComponentProps<"div"> {
  /** Default "4:5" for vertical, "1:1" otherwise. */
  ratio?: AspectRatioValue | "4:5";
}

/** The image frame. Holds one or two ProductCardImage, badges and the wishlist toggle. */
export function ProductCardMedia({ ratio, className, style, ...props }: ProductCardMediaProps) {
  const { variant } = React.useContext(ProductCardContext);
  const r = ratio === "4:5" ? 0.8 : resolveAspectRatio(ratio ?? (variant === "vertical" ? "4:5" : "1:1"));
  return (
    <div
      data-slot="product-card-media"
      className={cn(
        // the placeholder tone uses foreground so the frame stays visible on card in dark
        "relative overflow-hidden bg-foreground/10",
        variant === "compact" ? "rounded-lg" : variant === "horizontal" ? "rounded-xl" : "rounded-2xl",
        className,
      )}
      style={{ aspectRatio: String(r), ...style }}
      {...props}
    />
  );
}

export interface ProductCardImageProps extends React.ComponentProps<"img"> {
  /** "primary" is always shown; "secondary" crossfades in on hover or keyboard focus (fine pointers only). */
  layer?: "primary" | "secondary";
}

export function ProductCardImage({ layer = "primary", className, alt, loading = "lazy", ...props }: ProductCardImageProps) {
  return (
    <img
      data-slot="product-card-image"
      data-layer={layer}
      alt={layer === "secondary" ? "" : alt}
      loading={loading}
      decoding="async"
      className={cn(
        "absolute inset-0 size-full object-cover",
        layer === "primary" && "transition-[scale] motion-reveal [@media(hover:hover)]:group-hover/product:scale-[1.02]",
        layer === "secondary" &&
          "opacity-0 transition-opacity motion-layout [@media(hover:hover)]:group-hover/product:opacity-100 [@media(hover:hover)]:group-focus-within/product:opacity-100",
        className,
      )}
      {...props}
    />
  );
}

/** Stack of badges in the image's top corner. */
export function ProductCardBadges({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="product-card-badges"
      className={cn("pointer-events-none absolute top-2 left-2 z-10 flex flex-col items-start gap-1", className)}
      {...props}
    />
  );
}

export interface ProductCardBadgeProps extends React.ComponentProps<"span"> {
  /**
   * "new" (a sun sticker, the kits colour), "sale" (inverted, never pink),
   * "low-stock" (warning fill), "sold-out", or "neutral" for anything else.
   * Badges host icons from any source: an <svg> or a [data-icon] element is sized to 12px.
   */
  kind?: "new" | "sale" | "low-stock" | "sold-out" | "neutral";
}

export function ProductCardBadge({ kind = "neutral", className, ...props }: ProductCardBadgeProps) {
  return (
    <Badge
      data-slot="product-card-badge"
      data-kind={kind}
      variant={kind === "low-stock" ? "warning" : "outline"}
      className={cn(
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3 [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-3 [&_[data-icon]]:text-[0.75rem] [&_[data-icon]]:leading-none",
        (kind === "neutral" || kind === "sold-out") && "border-border bg-background text-foreground",
        // a product sticker: the kits family colour, allowed by the design language
        kind === "new" && "border-transparent bg-sun text-sun-foreground",
        kind === "sale" && "border-transparent bg-foreground text-background",
        kind === "sold-out" && "text-muted-foreground",
        className,
      )}
      {...props}
    />
  );
}

/** Corner slot over the image for the WishlistButton. */
export function ProductCardCorner({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="product-card-corner" className={cn("absolute top-2 right-2 z-10", className)} {...props} />;
}

export function ProductCardBody({ className, ...props }: React.ComponentProps<"div">) {
  const { variant } = React.useContext(ProductCardContext);
  return (
    <div
      data-slot="product-card-body"
      className={cn("grid min-w-0 content-start", variant === "compact" ? "gap-0.5" : "gap-1.5", className)}
      {...props}
    />
  );
}

/** Brand, collection or category, above the title. */
export function ProductCardEyebrow({ className, ...props }: React.ComponentProps<"p">) {
  return <p data-slot="product-card-eyebrow" className={cn("truncate text-caption text-muted-foreground", className)} {...props} />;
}

export interface ProductCardTitleProps extends React.ComponentProps<"h3"> {
  /** Link to the product page. The link's hit area stretches over the whole card. */
  href?: string;
  /** Render your router's Link inside instead of an <a>: <ProductCardTitle asChild><h2><Link …/></h2></ProductCardTitle> */
  asChild?: boolean;
}

export function ProductCardTitle({ href, asChild = false, className, children, ...props }: ProductCardTitleProps) {
  const { variant } = React.useContext(ProductCardContext);
  const Comp = asChild ? Slot : "h3";
  // a catalogue or CMS URL: javascript:, data: and vbscript: render the title without a link
  const safeHref = href ? sanitizeUrl(href) : null;
  return (
    <Comp
      data-slot="product-card-title"
      className={cn(
        "text-pretty text-foreground",
        variant === "compact" ? "truncate text-label" : "font-display text-heading-4 leading-snug break-words",
        // stretched link: the anchor's ::after covers the card
        "[&_a]:outline-none [&_a]:after:absolute [&_a]:after:inset-0 [&_a]:after:z-0 [&_a]:after:content-['']",
        variant === "vertical" ? "[&_a]:after:rounded-2xl" : variant === "horizontal" ? "[&_a]:after:rounded-xl" : "[&_a]:after:rounded-lg",
        "[&_a:focus-visible]:after:outline-2 [&_a:focus-visible]:after:outline-offset-4 [&_a:focus-visible]:after:outline-ring",
        "[&_a]:decoration-foreground/40 [&_a]:underline-offset-4 [@media(hover:hover)]:group-hover/product:[&_a]:underline",
        className,
      )}
      {...props}
    >
      {safeHref ? <a href={safeHref}>{children}</a> : children}
    </Comp>
  );
}

/** Short secondary line: material, colour count, size. */
export function ProductCardDescription({ className, ...props }: React.ComponentProps<"p">) {
  return <p data-slot="product-card-description" className={cn("text-body-sm text-muted-foreground", className)} {...props} />;
}

/** Holds a <Price />. */
export function ProductCardPrice({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="product-card-price" className={cn("pt-0.5", className)} {...props} />;
}

/** Read-only stars with the review count. */
export function ProductCardRating({ className, size = "sm", step = 0.5, showValue = true, ...props }: RatingProps) {
  return (
    <Rating
      data-slot="product-card-rating"
      readOnly
      size={size}
      step={step}
      showValue={showValue}
      className={cn("flex-wrap gap-x-1.5 gap-y-0.5 text-caption", className)}
      {...props}
    />
  );
}

export interface ProductCardSwatchesProps extends React.ComponentProps<"ul"> {
  /** Colours to preview (CSS colours, product data). */
  colors: readonly { name: string; value: string }[];
  /** How many to draw before "+n". Default 5. */
  max?: number;
  /** Every string, for translation. Defaults in defaultProductCardSwatchesLabels. */
  labels?: Partial<ProductCardSwatchesLabels>;
}

export interface ProductCardSwatchesLabels {
  /** Name of the list: the count formatted in the locale. */
  colours: (count: string, n: number) => string;
}

export const defaultProductCardSwatchesLabels: ProductCardSwatchesLabels = {
  colours: (count) => `${count} colours`,
};

/** A row of colour dots: a preview, not a picker. The names are read as a list. */
export function ProductCardSwatches({ colors, max = 5, labels, className, ...props }: ProductCardSwatchesProps) {
  const { locale } = useLocale();
  const colours = labels?.colours ?? defaultProductCardSwatchesLabels.colours;
  const shown = colors.slice(0, max);
  const rest = colors.length - shown.length;
  return (
    <ul
      data-slot="product-card-swatches"
      aria-label={colours(formatNumber(colors.length, locale), colors.length)}
      className={cn("flex items-center gap-1.5", className)}
      {...props}
    >
      {shown.map((c) => (
        <li key={c.name} title={c.name} className="size-3.5 rounded-full border border-foreground/25" style={{ background: c.value }}>
          <span className="sr-only">{c.name}</span>
        </li>
      ))}
      {rest > 0 ? <li className="text-caption text-muted-foreground tabular-nums">{`+${formatNumber(rest, locale)}`}</li> : null}
    </ul>
  );
}

/**
 * Buttons (quick add, compare). They sit above the stretched link. In vertical
 * cards with `overlay`, they rest over the image foot and appear on hover or
 * focus for fine pointers; on touch screens they are always visible.
 */
export function ProductCardActions({ overlay = false, className, ...props }: React.ComponentProps<"div"> & { overlay?: boolean }) {
  return (
    <div
      data-slot="product-card-actions"
      data-overlay={overlay || undefined}
      className={cn(
        "relative z-10 flex flex-wrap items-center gap-2",
        overlay &&
          "absolute inset-x-2 bottom-2 [&>*]:flex-1 [@media(hover:hover)]:translate-y-1 [@media(hover:hover)]:opacity-0 transition-[opacity,translate] motion-hover [@media(hover:hover)]:group-hover/product:translate-y-0 [@media(hover:hover)]:group-hover/product:opacity-100 [@media(hover:hover)]:group-focus-within/product:translate-y-0 [@media(hover:hover)]:group-focus-within/product:opacity-100",
        className,
      )}
      {...props}
    />
  );
}
