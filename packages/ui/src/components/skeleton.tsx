"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { Slot } from "../lib/slot.tsx";

/*
 * Skeletons are the shape of content that is on its way. They are decorative
 * (aria-hidden): the region that is loading carries aria-busy and says so
 * once (SkeletonRegion). Bars use foreground/15 so they read on the canvas
 * and on cards in both themes; a faint sweep crosses them, and stops under
 * reduced motion (the loading tier has no loops there).
 */

/** The fill and sweep every skeleton part shares. */
export const skeletonBase = cn(
  "relative isolate overflow-hidden bg-foreground/15",
  "after:absolute after:inset-y-0 after:left-0 after:w-1/2 after:animate-progress after:content-['']",
  "after:bg-linear-to-r after:from-transparent after:via-foreground/10 after:to-transparent",
);

export interface SkeletonProps extends React.ComponentProps<"div"> {
  /**
   * With children: while true, the children keep their size but are hidden
   * under the skeleton fill (give them placeholder text if the data is not
   * there yet); when false they appear with an enter animation.
   * Without children: false renders nothing.
   */
  loading?: boolean;
}

/** A whole number from min for a count prop; NaN, Infinity or a missing value gives the fallback. */
function toCount(value: number | undefined, fallback: number, min = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? Math.max(min, Math.floor(value)) : fallback;
}

const FOCUSABLE = "a[href], button, input, select, textarea, summary, [tabindex], [contenteditable]";

function focusables(node: HTMLElement): HTMLElement[] {
  return [...(node.matches(FOCUSABLE) ? [node] : []), ...node.querySelectorAll<HTMLElement>(FOCUSABLE)];
}

/**
 * The mask replaces the children's elements while loading, so a focused
 * control inside them is removed and focus falls to <body>. This ref
 * remembers which control had focus when the ready content leaves, and
 * focuses the same one when the content comes back.
 */
function useFocusKeeper(): React.RefCallback<HTMLElement> {
  const index = React.useRef<number | null>(null);
  return React.useCallback((node: HTMLElement | null) => {
    if (!node) return;
    const remembered = index.current;
    index.current = null;
    if (remembered !== null && (document.activeElement === null || document.activeElement === document.body)) {
      focusables(node)[remembered]?.focus({ preventScroll: true });
    }
    return () => {
      const active = document.activeElement;
      if (active instanceof HTMLElement && node.contains(active)) {
        const i = focusables(node).indexOf(active);
        index.current = i === -1 ? null : i;
      }
    };
  }, []);
}

/** A placeholder block, or (with children and `loading`) a mask that keeps the real layout. */
export function Skeleton({ className, loading, children, ...props }: SkeletonProps) {
  const keepFocus = useFocusKeeper();
  const hasChildren = children !== undefined && children !== null;
  const wrapping = hasChildren && loading !== undefined;
  if (wrapping && !loading) {
    // Content arrives: the single child gets the enter animation, no extra wrapper.
    if (React.isValidElement(children)) {
      return (
        <Slot ref={keepFocus} data-state="ready" className="animate-enter-content">
          {children}
        </Slot>
      );
    }
    return (
      <span ref={keepFocus} data-slot="skeleton" data-state="ready" className={cn("animate-enter-content", className)}>
        {children}
      </span>
    );
  }
  if (loading === false) return null;
  if (wrapping) {
    return (
      <div
        data-slot="skeleton"
        data-state="loading"
        aria-hidden="true"
        inert
        className={cn(skeletonBase, "w-fit max-w-full rounded-lg text-transparent select-none [&_*]:invisible", className)}
        {...props}
      >
        {children}
      </div>
    );
  }
  // Children without `loading` are not masked: they show, so they stay readable by assistive tech too.
  return (
    <div data-slot="skeleton" data-state="loading" aria-hidden={hasChildren ? undefined : "true"} className={cn(skeletonBase, "rounded-lg", className)} {...props}>
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Shapes                                                               */
/* ------------------------------------------------------------------ */

const textSize = {
  display: "font-display text-display",
  h1: "font-display text-heading-1",
  h2: "font-display text-heading-2",
  h3: "font-display text-heading-3",
  h4: "font-display text-heading-4",
  "body-lg": "text-body-lg",
  body: "text-body",
  "body-sm": "text-body-sm",
  caption: "text-caption",
} as const;

// Ragged right edges so a paragraph reads as a paragraph, not a table.
const ragged = ["100%", "94%", "97%", "89%", "95%", "91%"];

export interface SkeletonTextProps extends React.ComponentProps<"div"> {
  /** Number of lines. Default 3 (1 for headings). */
  lines?: number;
  /** Type token the lines stand in for: line height and bar height follow it. Default "body". */
  size?: keyof typeof textSize;
  /** Width of the last line. Default "60%" ("100%" for a single line unless set). */
  lastLineWidth?: string;
  /** Width of the whole block (e.g. "16rem", "70%"). */
  width?: string;
}

/** Lines of text at the real line height of a type token; the last line is shorter. */
export function SkeletonText({ lines, size = "body", lastLineWidth, width, className, style, ...props }: SkeletonTextProps) {
  const heading = size === "display" || size.startsWith("h");
  const count = toCount(lines, heading ? 1 : 3, 1);
  return (
    <div
      data-slot="skeleton-text"
      data-size={size}
      aria-hidden="true"
      className={cn("grid w-full", textSize[size], className)}
      style={{ width, ...style }}
      {...props}
    >
      {Array.from({ length: count }, (_, i) => {
        const last = i === count - 1;
        const w = last ? (lastLineWidth ?? (count === 1 ? (heading ? "70%" : "100%") : "60%")) : ragged[i % ragged.length];
        return (
          <span key={i} data-slot="skeleton-line" className="flex h-lh items-center">
            <span className={cn(skeletonBase, "block h-[0.62em] rounded-full")} style={{ width: w }} />
          </span>
        );
      })}
    </div>
  );
}

const circleSize = { xs: "size-5", sm: "size-6", md: "size-8", lg: "size-10", xl: "size-14", "2xl": "size-20" } as const;

export interface SkeletonCircleProps extends React.ComponentProps<"div"> {
  /** Matches Avatar sizes: sm 24, md 32, lg 40px; xs 20, xl 56, 2xl 80px. Default "md". */
  size?: keyof typeof circleSize;
}

/** A round placeholder: an avatar, an icon tile, a status. */
export function SkeletonCircle({ size = "md", className, ...props }: SkeletonCircleProps) {
  return <div data-slot="skeleton-circle" aria-hidden="true" className={cn(skeletonBase, "shrink-0 rounded-full", circleSize[size], className)} {...props} />;
}

/** Alias of SkeletonCircle, named for what it usually stands in for. */
export const SkeletonAvatar = SkeletonCircle;

export interface SkeletonImageProps extends React.ComponentProps<"div"> {
  /** Width / height. Default 16 / 9. */
  ratio?: number;
}

/** A media placeholder at a fixed aspect ratio, so nothing jumps when the image lands. */
export function SkeletonImage({ ratio = 16 / 9, className, style, ...props }: SkeletonImageProps) {
  return (
    <div
      data-slot="skeleton-image"
      aria-hidden="true"
      className={cn(skeletonBase, "w-full rounded-xl", className)}
      style={{ aspectRatio: String(ratio), ...style }}
      {...props}
    />
  );
}

const buttonSize = { sm: "h-8 w-20", md: "h-9 w-24", lg: "h-11 w-32", icon: "size-9" } as const;

/** A pill at Button's heights. */
export function SkeletonButton({ size = "md", className, ...props }: React.ComponentProps<"div"> & { size?: keyof typeof buttonSize }) {
  return <div data-slot="skeleton-button" aria-hidden="true" className={cn(skeletonBase, "shrink-0 rounded-full", buttonSize[size], className)} {...props} />;
}

/** An input at its real height, optionally with its label above. */
export function SkeletonInput({ label = false, className, ...props }: React.ComponentProps<"div"> & { label?: boolean }) {
  return (
    <div data-slot="skeleton-input" aria-hidden="true" className={cn("grid w-full gap-1.5", className)} {...props}>
      {label ? <span className={cn(skeletonBase, "block h-3.5 w-24 rounded-full")} /> : null}
      <span className={cn(skeletonBase, "block h-9 w-full rounded-lg")} />
    </div>
  );
}

/** A badge-sized pill. */
export function SkeletonBadge({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="skeleton-badge" aria-hidden="true" className={cn(skeletonBase, "h-6 w-16 shrink-0 rounded-full", className)} {...props} />;
}

/* ------------------------------------------------------------------ */
/* Region: aria-busy and a single announcement                          */
/* ------------------------------------------------------------------ */

export interface SkeletonRegionProps extends React.ComponentProps<"div"> {
  /** While true the region is aria-busy and its skeletons show. */
  loading: boolean;
  /** Spoken once if loading lasts longer than `announceAfter` ("Loading orders"). Also the region's name. */
  label?: string;
  /** Spoken when loading ends, if it was announced ("Orders loaded"). */
  doneLabel?: string;
  /** ms before the loading message is spoken, so quick loads stay silent. Default 600. */
  announceAfter?: number;
  /** Render the child element as the region. */
  asChild?: boolean;
}

/**
 * The loading region: sets aria-busy, names itself, and speaks one polite
 * message for a slow load (not one per skeleton).
 */
export function SkeletonRegion({ loading, label, doneLabel, announceAfter = 600, asChild = false, className, children, ...props }: SkeletonRegionProps) {
  const spoke = React.useRef(false);
  React.useEffect(() => {
    if (!loading) {
      if (spoke.current && doneLabel) announce(doneLabel);
      spoke.current = false;
      return;
    }
    if (!label) return;
    const timer = setTimeout(() => {
      spoke.current = true;
      announce(label);
    }, announceAfter);
    return () => clearTimeout(timer);
  }, [loading, label, doneLabel, announceAfter]);
  const Comp = asChild ? Slot : "div";
  return (
    <Comp
      data-slot="skeleton-region"
      data-state={loading ? "loading" : "ready"}
      aria-busy={loading || undefined}
      // A name needs a role: while loading the region is a named group ("Loading orders").
      role={loading && label ? "group" : undefined}
      aria-label={loading ? label : undefined}
      className={className}
      {...props}
    >
      {children}
    </Comp>
  );
}

/* ------------------------------------------------------------------ */
/* Composites in the shape of real Kairos components                    */
/* ------------------------------------------------------------------ */

type DivProps = React.ComponentProps<"div">;

/** Card: title, description, body lines and a footer action. */
export function SkeletonCard({ media = false, className, ...props }: DivProps & { media?: boolean }) {
  return (
    <div data-slot="skeleton-card" aria-hidden="true" className={cn("grid gap-4 rounded-2xl border border-border bg-card p-5", className)} {...props}>
      {media ? <SkeletonImage className="-mx-1 -mt-1 w-[calc(100%+0.5rem)]" /> : null}
      <div className="flex items-start justify-between gap-4">
        <div className="grid flex-1 gap-1">
          <SkeletonText size="h4" width="60%" />
          <SkeletonText size="body-sm" lines={1} width="40%" />
        </div>
        <SkeletonBadge />
      </div>
      <SkeletonText size="body-sm" lines={2} />
      <SkeletonButton size="sm" />
    </div>
  );
}

/** A list row: avatar, two lines, a trailing value. */
export function SkeletonListItem({ avatar = true, trailing = true, className, ...props }: DivProps & { avatar?: boolean; trailing?: boolean }) {
  return (
    <div data-slot="skeleton-list-item" aria-hidden="true" className={cn("flex items-center gap-3 py-3", className)} {...props}>
      {avatar ? <SkeletonCircle size="lg" /> : null}
      <div className="grid min-w-0 flex-1">
        <SkeletonText size="body-sm" lines={1} width="55%" />
        <SkeletonText size="caption" lines={1} width="35%" />
      </div>
      {trailing ? <Skeleton className="h-3.5 w-14 rounded-full" /> : null}
    </div>
  );
}

/** A list of rows separated like a real list. */
export function SkeletonList({ rows: rowsProp, avatar = true, className, ...props }: DivProps & { rows?: number; avatar?: boolean }) {
  const rows = toCount(rowsProp, 5);
  return (
    <div data-slot="skeleton-list" aria-hidden="true" className={cn("divide-y divide-border", className)} {...props}>
      {Array.from({ length: rows }, (_, i) => (
        <SkeletonListItem key={i} avatar={avatar} />
      ))}
    </div>
  );
}

/** A table: header and rows × columns. Under `sm` it becomes stacked cards, like DataTable's mobile form. */
export function SkeletonTable({ rows: rowsProp, columns, className, ...props }: DivProps & { rows?: number; columns?: number }) {
  const rows = toCount(rowsProp, 5);
  const cols = toCount(columns, 4, 1);
  const template = { gridTemplateColumns: `2fr repeat(${cols - 1}, minmax(0, 1fr))` };
  return (
    <div data-slot="skeleton-table" aria-hidden="true" className={cn("w-full", className)} {...props}>
      <div className="hidden overflow-hidden rounded-xl border border-border sm:block">
        <div className="grid items-center gap-4 border-b border-border bg-foreground/5 px-4 py-3" style={template}>
          {Array.from({ length: cols }, (_, c) => (
            <Skeleton key={c} className={cn("h-3 rounded-full", c === 0 ? "w-20" : "w-14")} />
          ))}
        </div>
        {Array.from({ length: rows }, (_, r) => (
          <div key={r} className="grid items-center gap-4 border-b border-border px-4 py-3.5 last:border-b-0" style={template}>
            {Array.from({ length: cols }, (_, c) => (
              <Skeleton key={c} className={cn("h-3.5 rounded-full", c === 0 ? (r % 2 ? "w-3/5" : "w-4/5") : c === cols - 1 ? "ms-auto w-1/2" : "w-2/3")} />
            ))}
          </div>
        ))}
      </div>
      <div className="grid gap-2 sm:hidden">
        {Array.from({ length: Math.min(rows, 4) }, (_, r) => (
          <div key={r} className="grid gap-2 rounded-xl border border-border p-4">
            <div className="flex items-center justify-between gap-3">
              <SkeletonText size="body-sm" lines={1} width="55%" />
              <SkeletonBadge className="w-12" />
            </div>
            {Array.from({ length: Math.min(cols - 1, 3) }, (_, c) => (
              <div key={c} className="flex items-center justify-between gap-6">
                <Skeleton className="h-3 w-16 rounded-full" />
                <Skeleton className="h-3 w-20 rounded-full" />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

/** A product or media card: image, title, meta, price and an action. */
export function SkeletonMediaCard({ ratio = 4 / 3, className, ...props }: DivProps & { ratio?: number }) {
  return (
    <div data-slot="skeleton-media-card" aria-hidden="true" className={cn("grid gap-3", className)} {...props}>
      <SkeletonImage ratio={ratio} className="rounded-2xl" />
      <div className="grid">
        <SkeletonText size="body" lines={1} width="80%" />
        <SkeletonText size="body-sm" lines={1} width="45%" />
      </div>
      <div className="flex items-center justify-between gap-3">
        <SkeletonText size="h4" width="5rem" />
        <SkeletonButton size="sm" className="w-24" />
      </div>
    </div>
  );
}

/** A conversation message: the person's bubble on the end side, the agent's text with its round marker. */
export function SkeletonMessage({ from = "agent", lines, className, ...props }: DivProps & { from?: "user" | "agent"; lines?: number }) {
  if (from === "user") {
    return (
      <div data-slot="skeleton-message" data-from="user" aria-hidden="true" className={cn("flex justify-end", className)} {...props}>
        <div className="grid w-3/5 max-w-sm rounded-2xl bg-foreground/5 px-4 py-3">
          <SkeletonText size="body-sm" lines={lines ?? 2} />
        </div>
      </div>
    );
  }
  return (
    <div data-slot="skeleton-message" data-from="agent" aria-hidden="true" className={cn("grid gap-1.5", className)} {...props}>
      <div className="flex items-center gap-2">
        <SkeletonCircle size="xs" className="size-2.5" />
        <Skeleton className="h-3 w-16 rounded-full" />
      </div>
      <SkeletonText size="body" lines={lines ?? 3} className="max-w-prose" />
    </div>
  );
}

/** A stat / KPI tile: label, big figure, delta. */
export function SkeletonStat({ className, ...props }: DivProps) {
  return (
    <div data-slot="skeleton-stat" aria-hidden="true" className={cn("grid gap-2 rounded-2xl border border-border bg-card p-5", className)} {...props}>
      <SkeletonText size="body-sm" lines={1} width="45%" />
      <SkeletonText size="h2" width="60%" />
      <Skeleton className="h-3 w-20 rounded-full" />
    </div>
  );
}

/** A form: labelled fields and the submit row. */
export function SkeletonForm({ fields: fieldsProp, className, ...props }: DivProps & { fields?: number }) {
  const fields = toCount(fieldsProp, 4);
  return (
    <div data-slot="skeleton-form" aria-hidden="true" className={cn("grid gap-5", className)} {...props}>
      {Array.from({ length: fields }, (_, i) => (
        <SkeletonInput key={i} label />
      ))}
      <div className="flex justify-end gap-2">
        <SkeletonButton className="w-20" />
        <SkeletonButton />
      </div>
    </div>
  );
}

/** An article: title, byline, hero image and paragraphs. */
export function SkeletonArticle({ paragraphs: paragraphsProp, image = true, className, ...props }: DivProps & { paragraphs?: number; image?: boolean }) {
  const paragraphs = toCount(paragraphsProp, 3);
  return (
    <div data-slot="skeleton-article" aria-hidden="true" className={cn("grid w-full max-w-prose gap-5", className)} {...props}>
      <div className="grid gap-1">
        <SkeletonText size="h1" lines={2} lastLineWidth="55%" />
      </div>
      <div className="flex items-center gap-3">
        <SkeletonCircle size="md" />
        <div className="grid flex-1">
          <SkeletonText size="body-sm" lines={1} width="30%" />
          <SkeletonText size="caption" lines={1} width="20%" />
        </div>
      </div>
      {image ? <SkeletonImage ratio={2} /> : null}
      {Array.from({ length: paragraphs }, (_, i) => (
        <SkeletonText key={i} size="body-lg" lines={i === 0 ? 4 : 3} />
      ))}
    </div>
  );
}

/** A comment thread: avatar, name and time, body. */
export function SkeletonComments({ count: countProp, className, ...props }: DivProps & { count?: number }) {
  const count = toCount(countProp, 3);
  return (
    <div data-slot="skeleton-comments" aria-hidden="true" className={cn("grid gap-5", className)} {...props}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="flex gap-3">
          <SkeletonCircle size="md" />
          <div className="grid flex-1 gap-1">
            <div className="flex items-center gap-2">
              <Skeleton className="h-3.5 w-24 rounded-full" />
              <Skeleton className="h-3 w-12 rounded-full" />
            </div>
            <SkeletonText size="body-sm" lines={i % 2 ? 1 : 2} lastLineWidth={i % 2 ? "70%" : undefined} />
          </div>
        </div>
      ))}
    </div>
  );
}

/** A profile header: cover, avatar overlapping it, name, handle, bio and actions. */
export function SkeletonProfileHeader({ cover = true, className, ...props }: DivProps & { cover?: boolean }) {
  return (
    <div data-slot="skeleton-profile-header" aria-hidden="true" className={cn("grid", className)} {...props}>
      {cover ? <SkeletonImage ratio={4} className="min-h-24 rounded-2xl" /> : null}
      <div className={cn("flex flex-wrap items-end justify-between gap-4 px-1", cover && "-mt-10")}>
        <SkeletonCircle size="2xl" className="ring-4 ring-background" />
        <div className="flex gap-2">
          <SkeletonButton className="w-24" />
          <SkeletonButton size="icon" />
        </div>
      </div>
      <div className="mt-3 grid gap-0.5 px-1">
        <SkeletonText size="h3" width="12rem" className="max-w-full" />
        <SkeletonText size="body-sm" lines={1} width="7rem" />
        <SkeletonText size="body" lines={2} className="mt-2 max-w-prose" />
      </div>
    </div>
  );
}
