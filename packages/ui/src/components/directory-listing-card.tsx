"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { CheckIcon } from "../lib/icons.tsx";
import { Slot } from "../lib/slot.tsx";
import { sanitizeUrl } from "../lib/url.ts";
import { iconHostSm, iconHostXs } from "./icon.tsx";
import { Avatar, AvatarFallback, AvatarImage, type AvatarProps } from "./avatar.tsx";
import { monogramOf } from "../lib/initials.ts";

export type DirectoryListingLayout = "row" | "compact" | "card" | "mini";

interface ListingContextValue {
  layout: DirectoryListingLayout;
  href?: string;
  linkAs: React.ElementType;
  sponsored: boolean;
  sponsoredLabel?: React.ReactNode;
  rel?: string;
}

const ListingContext = React.createContext<ListingContextValue>({ layout: "row", linkAs: "a", sponsored: false });
const ListContext = React.createContext<{ layout?: DirectoryListingLayout; ordered: boolean }>({ ordered: false });

/** The layout and link of the listing around a part. */
export function useDirectoryListing() {
  return React.useContext(ListingContext);
}

/** A sentence segmenter for the locale, or for the runtime's default locale when Intl can't read the tag (no RangeError). */
function sentenceSegmenter(Segmenter: typeof Intl.Segmenter, locale: string): Intl.Segmenter {
  try {
    return new Segmenter(locale, { granularity: "sentence" });
  } catch {
    return new Segmenter(undefined, { granularity: "sentence" });
  }
}

/**
 * Cuts text at a sentence boundary that fits `max` characters, so an excerpt
 * never stops mid-sentence. If even the first sentence is longer, it cuts at
 * the last whole word and adds an ellipsis.
 */
export function sentenceExcerpt(text: string, max = 160, locale = "en"): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  let out = "";
  const Segmenter = (Intl as unknown as { Segmenter?: typeof Intl.Segmenter }).Segmenter;
  const sentences = Segmenter
    ? Array.from(sentenceSegmenter(Segmenter, locale).segment(clean), (s) => s.segment)
    : clean.match(/[^.!?]+[.!?]+(\s|$)|[^.!?]+$/g) ?? [clean];
  for (const s of sentences) {
    if ((out + s).trim().length > max) break;
    out += s;
  }
  if (out.trim()) return out.trim();
  const cut = clean.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return `${(space > max * 0.5 ? cut.slice(0, space) : cut).replace(/[\s,;:–-]+$/, "")}…`;
}

const rootLayout: Record<DirectoryListingLayout, string> = {
  // rank | logo | main | aside; on phones the aside drops under the text column
  row: cn(
    "grid grid-cols-[auto_auto_minmax(0,1fr)] items-start rounded-xl px-3 py-4",
    "[grid-template-areas:'rank_logo_main'_'rank_logo_aside'] @xl/listing:grid-cols-[auto_auto_minmax(0,1fr)_auto] @xl/listing:[grid-template-areas:'rank_logo_main_aside']",
  ),
  compact: cn(
    "grid grid-cols-[auto_auto_minmax(0,1fr)] items-start rounded-xl px-2.5 py-2.5 @lg/listing:items-center",
    "[grid-template-areas:'rank_logo_main'_'rank_logo_aside'] @lg/listing:grid-cols-[auto_auto_minmax(0,1fr)_auto] @lg/listing:[grid-template-areas:'rank_logo_main_aside']",
  ),
  // The name keeps at least 10rem; the aside (price, actions) gets what is left and its price truncates.
  mini: "grid grid-cols-[auto_auto_minmax(min(10rem,100%),1fr)_minmax(0,auto)] items-center rounded-lg px-2 py-1.5 [grid-template-areas:'rank_logo_main_aside']",
  card: "flex h-full flex-col gap-3 rounded-2xl border border-border bg-card p-5",
};

type LogoSize = NonNullable<AvatarProps["size"]>;
const logoSize: Record<DirectoryListingLayout, LogoSize> = { row: "lg", compact: "md", card: "xl", mini: "sm" };

export interface DirectoryListingCardProps extends React.ComponentProps<"article"> {
  /** "row" (default in lists), "compact" (search results, dense lists), "card" (grids, top picks) or "mini" (sidebars). */
  layout?: DirectoryListingLayout;
  /** The listing's page. The whole item becomes clickable through its title link; inner controls stay on top. */
  href?: string;
  /** Your router's link component (next/link). Default "a". */
  linkAs?: React.ElementType;
  /** Position in a ranked list. Never shown on sponsored items. */
  rank?: number;
  /**
   * Paid placement. Hides the rank, shows `sponsoredLabel`, and marks the
   * title link rel="sponsored". Pass a label node to link it to your policy.
   */
  sponsored?: boolean;
  /** Default "Sponsored". */
  sponsoredLabel?: React.ReactNode;
  /** Extra rel tokens for the title link. */
  rel?: string;
  asChild?: boolean;
  /** Every string, for translation (sponsoredLabel wins). Defaults in defaultDirectoryListingCardLabels. */
  labels?: Partial<DirectoryListingCardLabels>;
}

export interface DirectoryListingCardLabels {
  sponsored: string;
  /** Spoken before the rank number. */
  rank: string;
}

export const defaultDirectoryListingCardLabels: DirectoryListingCardLabels = {
  sponsored: "Sponsored",
  rank: "Rank",
};

/**
 * One listing in a directory or marketplace: logo, name, trust marks, a
 * one-line tagline and a meta line, with price and actions at the side. Four
 * layouts from the same parts; the row stays short on purpose (excerpt and
 * feature list only appear in the card layout unless you ask).
 */
export function DirectoryListingCard({
  layout: layoutProp,
  href: hrefProp,
  linkAs = "a",
  rank,
  sponsored = false,
  sponsoredLabel: sponsoredLabelProp,
  rel,
  asChild,
  labels: labelsProp,
  className,
  children,
  ...props
}: DirectoryListingCardProps) {
  const list = React.useContext(ListContext);
  // Listing URLs come from vendor data: an unsafe scheme (javascript:, data:) leaves the card without a link.
  const href = sanitizeUrl(hrefProp) ?? undefined;
  const labels = { ...defaultDirectoryListingCardLabels, ...labelsProp };
  const sponsoredLabel = sponsoredLabelProp ?? labels.sponsored;
  const layout = layoutProp ?? list.layout ?? "row";
  const Comp = asChild ? Slot : "article";
  // Only a real position (a whole number from 1) is shown; -3, 0, 1.5 or NaN would state a rank that doesn't exist.
  const showRank = typeof rank === "number" && Number.isInteger(rank) && rank >= 1 && !sponsored;
  const value = React.useMemo(() => ({ layout, href, linkAs, sponsored, sponsoredLabel, rel }), [layout, href, linkAs, sponsored, sponsoredLabel, rel]);
  return (
    <ListingContext.Provider value={value}>
      <div data-slot="directory-listing-frame" className="@container/listing min-w-0">
        <Comp
          data-slot="directory-listing-card"
          data-layout={layout}
          data-sponsored={sponsored || undefined}
          data-interactive={href ? "" : undefined}
          className={cn(
            "group/listing relative min-w-0 text-foreground",
            rootLayout[layout],
            href && layout !== "card" && "transition-colors motion-hover hover:bg-accent",
            href && layout === "card" && "transition-[translate,box-shadow,border-color] motion-hover hover:-translate-y-0.5 hover:border-foreground/40 hover:shadow-md active:translate-y-0 active:shadow-xs",
            sponsored && layout === "card" && "border-2 border-foreground/25",
            className,
          )}
          {...(props as React.HTMLAttributes<HTMLElement>)}
        >
          {showRank ? (
            <span
              data-slot="directory-listing-rank"
              className={cn(
                "font-display font-bold tabular-nums text-muted-foreground [grid-area:rank]",
                layout === "card" ? "absolute end-5 top-5 text-heading-4" : layout === "mini" ? "me-2 w-4 text-caption" : "me-3 min-w-5 text-heading-4 leading-none",
                layout === "row" && "pt-3.5",
              )}
            >
              <span className="sr-only">{labels.rank} </span>
              {rank}
            </span>
          ) : null}
          {!showRank && list.ordered && layout !== "card" ? (
            // keeps the logo column aligned with ranked neighbours
            <span aria-hidden="true" data-slot="directory-listing-rank" className={cn("[grid-area:rank]", layout === "mini" ? "me-2 w-4" : "me-3 min-w-5")} />
          ) : null}
          {sponsored && layout === "card" ? <SponsoredMark className="absolute end-5 top-5" /> : null}
          {children}
        </Comp>
      </div>
    </ListingContext.Provider>
  );
}

export interface DirectoryListingLogoProps extends Omit<AvatarProps, "kind" | "children"> {
  /** The brand name, for the monogram fallback. */
  name: string;
  /** Logo URL. Missing or broken → monogram. */
  src?: string;
  /** Monogram tone seed: the slug. Default the name. */
  seed?: string;
  /** Grey monogram and no image: a brand you may name but must not show. */
  muted?: boolean;
  /** Your own element instead of the brand Avatar (a photo, a flag). */
  children?: React.ReactNode;
}

/**
 * The logo: a brand Avatar sized for the layout (40 in rows, 56 in cards, 32
 * compact, 24 mini). Decorative, because the name is printed next to it.
 */
export function DirectoryListingLogo({ name, src, seed, muted = false, size, className, children, ...props }: DirectoryListingLogoProps) {
  const { layout } = useDirectoryListing();
  return (
    <span
      data-slot="directory-listing-logo"
      aria-hidden="true"
      className={cn("inline-flex shrink-0 [grid-area:logo]", layout === "mini" ? "me-2.5" : layout === "compact" ? "me-3" : layout === "card" ? "" : "me-4")}
    >
      {children ?? (
        <Avatar kind="brand" size={size ?? logoSize[layout]} className={className} {...props}>
          {src && !muted ? <AvatarImage src={src} alt="" /> : null}
          <AvatarFallback seed={seed ?? name} muted={muted}>
            {monogramOf(name, (size ?? logoSize[layout]) === "xs" || (size ?? logoSize[layout]) === "sm" ? 1 : 2)}
          </AvatarFallback>
        </Avatar>
      )}
    </span>
  );
}

/** The text column: title, badges, tagline, meta, and in cards the excerpt and features. */
export function DirectoryListingBody({ className, ...props }: React.ComponentProps<"div">) {
  const { layout } = useDirectoryListing();
  return (
    <div
      data-slot="directory-listing-body"
      className={cn(
        "flex min-w-0 flex-col [grid-area:main]",
        layout === "mini" ? "gap-0" : layout === "compact" ? "gap-0.5" : "gap-1.5",
        layout === "card" && "flex-1 gap-2",
        className,
      )}
      {...props}
    />
  );
}

/** The "Sponsored" label: legible, never a seal, linked to your policy when you pass a link as the label. */
function SponsoredMark({ className }: { className?: string }) {
  const { sponsoredLabel } = useDirectoryListing();
  if (!sponsoredLabel) return null;
  return (
    <span
      data-slot="directory-listing-sponsored"
      className={cn(
        "relative z-[2] inline-flex h-6 w-fit shrink-0 items-center rounded-full border border-input bg-card px-2.5 text-caption font-semibold text-foreground",
        "[&_a]:rounded-xs [&_a]:underline [&_a]:decoration-foreground/40 [&_a]:underline-offset-2 [&_a]:focus-ring",
        className,
      )}
    >
      {sponsoredLabel}
    </span>
  );
}

/** Title and the marks that sit on its line (verified, badges, the sponsored label). Wraps on narrow screens. */
export function DirectoryListingHeader({ className, children, ...props }: React.ComponentProps<"div">) {
  const { sponsored, layout } = useDirectoryListing();
  return (
    <div data-slot="directory-listing-header" className={cn("flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1", className)} {...props}>
      {children}
      {sponsored && layout !== "card" && layout !== "mini" ? <SponsoredMark /> : null}
    </div>
  );
}

export interface DirectoryListingTitleProps extends React.ComponentProps<"h3"> {
  /** Heading level: h3 by default; h2 on a page whose section heading is h1, or p in a sidebar. */
  as?: "h2" | "h3" | "h4" | "p" | "div";
  /** Overrides the card's href for this link. */
  href?: string;
  /** A trust mark after the name (a verification seal), kept above the covering link so it stays interactive. */
  mark?: React.ReactNode;
}

/**
 * The listing's name. With an href it is the one link of the item, stretched
 * over the whole card; other controls sit above it, so nothing interactive is
 * nested inside a link.
 */
export function DirectoryListingTitle({ as: Comp = "h3", href: hrefProp, mark, className, children, ...props }: DirectoryListingTitleProps) {
  const { layout, href: ctxHref, linkAs: LinkComp, sponsored, rel } = useDirectoryListing();
  const href = hrefProp !== undefined ? (sanitizeUrl(hrefProp) ?? undefined) : ctxHref;
  const relValue = [sponsored ? "sponsored" : "", rel ?? ""].join(" ").trim() || undefined;
  return (
    <div data-slot="directory-listing-title-row" className="flex min-w-0 max-w-full items-center gap-1.5">
      <Comp
        data-slot="directory-listing-title"
        className={cn(
          "min-w-0 text-foreground",
          layout === "mini" ? "truncate text-label" : layout === "compact" ? "text-label" : "font-display text-heading-4 text-balance",
          className,
        )}
        {...props}
      >
        {href ? (
          <LinkComp
            href={href}
            rel={relValue}
            data-slot="directory-listing-link"
            className={cn(
              "rounded-xs outline-none",
              "after:absolute after:inset-0 after:z-[1] after:content-['']",
              layout === "card" ? "after:rounded-2xl" : "after:rounded-xl",
              "focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-ring",
              "group-hover/listing:underline group-hover/listing:decoration-foreground/40 group-hover/listing:underline-offset-4",
            )}
          >
            {children}
          </LinkComp>
        ) : (
          children
        )}
      </Comp>
      {mark ? (
        <span data-slot="directory-listing-mark" className={cn("relative z-[2] inline-flex shrink-0 items-center", iconHostSm)}>
          {mark}
        </span>
      ) : null}
    </div>
  );
}

/** Status badges ("New", "Open source", "Free plan"). Static Badges, or controls: they sit above the card link. */
export function DirectoryListingBadges({ className, ...props }: React.ComponentProps<"div">) {
  const { layout } = useDirectoryListing();
  if (layout === "mini") return null;
  return <div data-slot="directory-listing-badges" className={cn("relative z-[2] flex flex-wrap items-center gap-1.5", className)} {...props} />;
}

/** One line on what it is. Wraps rather than truncating; hidden in the mini layout. */
export function DirectoryListingTagline({ className, ...props }: React.ComponentProps<"p">) {
  const { layout } = useDirectoryListing();
  if (layout === "mini") return null;
  return (
    <p
      data-slot="directory-listing-tagline"
      className={cn("max-w-[65ch] text-pretty text-muted-foreground", layout === "compact" ? "text-body-sm" : "text-body-sm @xl/listing:text-body", className)}
      {...props}
    />
  );
}

export interface DirectoryListingDetailProps {
  /** Layouts this part renders in. Default ["card"]: rows stay short. */
  showIn?: readonly DirectoryListingLayout[];
}

export interface DirectoryListingExcerptProps extends React.ComponentProps<"p">, DirectoryListingDetailProps {
  /** Plain text, shortened at a sentence boundary to fit `maxLength`. Use children for text you have already written to length. */
  text?: string;
  maxLength?: number;
}

/** A longer description. Shortened to whole sentences, never cut mid-word. Card layout only by default. */
export function DirectoryListingExcerpt({ showIn = ["card"], text, maxLength = 180, className, children, ...props }: DirectoryListingExcerptProps) {
  const { layout } = useDirectoryListing();
  if (!showIn.includes(layout)) return null;
  return (
    <p data-slot="directory-listing-excerpt" className={cn("max-w-[65ch] text-body-sm text-pretty text-muted-foreground", className)} {...props}>
      {text !== undefined ? sentenceExcerpt(text, maxLength) : children}
    </p>
  );
}

/** The meta line: place, category, pricing model, facts. Items are separated by a dot. */
export function DirectoryListingMeta({ className, ...props }: React.ComponentProps<"ul">) {
  const { layout } = useDirectoryListing();
  return (
    <ul
      data-slot="directory-listing-meta"
      className={cn(
        "flex min-w-0 flex-wrap items-center gap-x-3 gap-y-0.5 overflow-hidden text-caption text-muted-foreground",
        // a dot sits in the gap before each item; the one that wraps to a line start falls outside and is clipped
        "[&>li]:relative [&>li]:before:absolute [&>li]:before:-start-2 [&>li]:before:w-1 [&>li]:before:text-center [&>li]:before:content-['·']",
        layout === "mini" && "flex-nowrap overflow-hidden [&>li]:truncate",
        layout === "card" && "mt-auto pt-1",
        className,
      )}
      {...props}
    />
  );
}

export interface DirectoryListingMetaItemProps extends React.ComponentProps<"li"> {
  /** A decorative icon or a flag, from any source. */
  icon?: React.ReactNode;
}

export function DirectoryListingMetaItem({ icon, className, children, ...props }: DirectoryListingMetaItemProps) {
  return (
    <li data-slot="directory-listing-meta-item" className={cn("inline-flex min-w-0 items-center gap-1", iconHostXs, className)} {...props}>
      {icon ? <span aria-hidden="true" className="inline-flex shrink-0 items-center">{icon}</span> : null}
      {children}
    </li>
  );
}

export interface DirectoryListingFeaturesProps extends React.ComponentProps<"ul">, DirectoryListingDetailProps {
  /** Short feature names. Or pass DirectoryListingFeature children. */
  items?: readonly React.ReactNode[];
  /** Show at most this many. Default 4. */
  max?: number;
}

/** A short checked list of what it does. Card layout only by default. */
export function DirectoryListingFeatures({ showIn = ["card"], items, max = 4, className, children, ...props }: DirectoryListingFeaturesProps) {
  const { layout } = useDirectoryListing();
  if (!showIn.includes(layout)) return null;
  const list = items ? items.slice(0, max).map((item, i) => <DirectoryListingFeature key={i}>{item}</DirectoryListingFeature>) : children;
  return (
    <ul data-slot="directory-listing-features" className={cn("grid gap-1 text-body-sm", className)} {...props}>
      {list}
    </ul>
  );
}

export function DirectoryListingFeature({ icon, className, children, ...props }: React.ComponentProps<"li"> & { icon?: React.ReactNode }) {
  return (
    <li data-slot="directory-listing-feature" className={cn("flex items-start gap-2", iconHostSm, className)} {...props}>
      <span aria-hidden="true" className="mt-0.5 inline-flex shrink-0 text-muted-foreground">{icon ?? <CheckIcon className="size-3.5" />}</span>
      <span className="min-w-0">{children}</span>
    </li>
  );
}

/** The side column (rows) or footer (cards): price and actions. */
export function DirectoryListingAside({ className, ...props }: React.ComponentProps<"div">) {
  const { layout } = useDirectoryListing();
  return (
    <div
      data-slot="directory-listing-aside"
      className={cn(
        "flex min-w-0 items-center gap-3 [grid-area:aside]",
        layout === "row" && "mt-3 flex-wrap @xl/listing:mt-0 @xl/listing:ms-4 @xl/listing:flex-col @xl/listing:items-end @xl/listing:justify-center @xl/listing:self-center",
        layout === "compact" && "mt-2 @lg/listing:mt-0 @lg/listing:ms-3",
        layout === "mini" && "ms-2 gap-2 [&>[data-slot=directory-listing-price]]:min-w-0 [&>[data-slot=directory-listing-price]]:truncate",
        layout === "card" && "mt-1 justify-between border-t border-border pt-4",
        className,
      )}
      {...props}
    />
  );
}

/** The price line: "From €9 / month", "Free", "€€". Keep it short; numbers line up. */
export function DirectoryListingPrice({ className, ...props }: React.ComponentProps<"p">) {
  return <p data-slot="directory-listing-price" className={cn("text-body-sm font-semibold whitespace-nowrap text-foreground tabular-nums", className)} {...props} />;
}

/** Vote, save, visit, compare. Sits above the card link, so each control keeps its own click. */
export function DirectoryListingActions({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="directory-listing-actions" className={cn("relative z-[2] flex items-center gap-2", className)} {...props} />;
}

export interface DirectoryListingListProps extends React.ComponentProps<"ul"> {
  /** Numbered list (`<ol>`): a ranking. */
  ordered?: boolean;
  /** Default layout for the items. "card" lays them out in a grid. */
  layout?: DirectoryListingLayout;
  /** Columns for the card grid at its widest. Default 3. */
  columns?: 1 | 2 | 3 | 4;
}

const gridCols: Record<number, string> = {
  1: "grid-cols-1",
  2: "grid-cols-1 @2xl/list:grid-cols-2",
  3: "grid-cols-1 @2xl/list:grid-cols-2 @5xl/list:grid-cols-3",
  4: "grid-cols-1 @xl/list:grid-cols-2 @4xl/list:grid-cols-3 @6xl/list:grid-cols-4",
};

/**
 * A list of listings. Each child is wrapped in an `<li>`. Rows are divided;
 * cards form a grid that follows the width of its container.
 */
export function DirectoryListingList({ ordered = false, layout = "row", columns = 3, className, children, ...props }: DirectoryListingListProps) {
  const Comp = (ordered ? "ol" : "ul") as "ul";
  const value = React.useMemo(() => ({ layout, ordered }), [layout, ordered]);
  return (
    <ListContext.Provider value={value}>
      <div className="@container/list min-w-0">
        <Comp
          data-slot="directory-listing-list"
          data-layout={layout}
          className={cn(
            "m-0 list-none p-0",
            layout === "card" ? cn("grid gap-4", gridCols[columns]) : "grid",
            layout === "row" && "[&>li+li]:border-t [&>li+li]:border-border [&>li]:py-1",
            layout === "compact" && "gap-0.5",
            layout === "mini" && "gap-0.5",
            className,
          )}
          {...props}
        >
          {React.Children.map(children, (child) =>
            child == null || child === false ? null : (
              <li data-slot="directory-listing-item" className="min-w-0">
                {child}
              </li>
            ),
          )}
        </Comp>
      </div>
    </ListContext.Provider>
  );
}

/** Data for the ready-made `DirectoryListing`. */
export interface DirectoryListingData {
  id: string;
  name: string;
  href?: string;
  /** Image URL, or your own node. Missing → monogram. */
  logo?: string | React.ReactNode;
  /** Seed for the monogram tone; default the id. */
  seed?: string;
  tagline?: React.ReactNode;
  /** Long text for the card layout; shortened to whole sentences. */
  description?: string;
  /** Mark after the name (verification seal). */
  mark?: React.ReactNode;
  badges?: React.ReactNode;
  /** Meta line items. */
  meta?: readonly { label: React.ReactNode; icon?: React.ReactNode }[];
  features?: readonly React.ReactNode[];
  price?: React.ReactNode;
  /** Controls: vote, save. */
  actions?: React.ReactNode;
  rank?: number;
  sponsored?: boolean;
}

export interface DirectoryListingProps extends Omit<DirectoryListingCardProps, "children"> {
  item: DirectoryListingData;
  /** Heading level for the title. Default h3. */
  titleAs?: "h2" | "h3" | "h4" | "p";
}

/** A listing from data, with every part in place. Compose the parts yourself when you need a different order. */
export function DirectoryListing({ item, titleAs = "h3", ...props }: DirectoryListingProps) {
  const hasAside = item.price != null || item.actions != null;
  return (
    <DirectoryListingCard href={item.href} rank={item.rank} sponsored={item.sponsored} {...props}>
      <DirectoryListingLogo name={item.name} seed={item.seed ?? item.id} src={typeof item.logo === "string" ? item.logo : undefined}>
        {item.logo != null && typeof item.logo !== "string" ? item.logo : undefined}
      </DirectoryListingLogo>
      <DirectoryListingBody>
        <DirectoryListingHeader>
          <DirectoryListingTitle as={titleAs} mark={item.mark}>
            {item.name}
          </DirectoryListingTitle>
          {item.badges ? <DirectoryListingBadges>{item.badges}</DirectoryListingBadges> : null}
        </DirectoryListingHeader>
        {item.tagline ? <DirectoryListingTagline>{item.tagline}</DirectoryListingTagline> : null}
        {item.description ? <DirectoryListingExcerpt text={item.description} /> : null}
        {item.features?.length ? <DirectoryListingFeatures items={item.features} /> : null}
        {item.meta?.length ? (
          <DirectoryListingMeta>
            {item.meta.map((m, i) => (
              <DirectoryListingMetaItem key={i} icon={m.icon}>
                {m.label}
              </DirectoryListingMetaItem>
            ))}
          </DirectoryListingMeta>
        ) : null}
      </DirectoryListingBody>
      {hasAside ? (
        <DirectoryListingAside>
          {item.price != null ? <DirectoryListingPrice>{item.price}</DirectoryListingPrice> : null}
          {item.actions != null ? <DirectoryListingActions>{item.actions}</DirectoryListingActions> : null}
        </DirectoryListingAside>
      ) : null}
    </DirectoryListingCard>
  );
}
