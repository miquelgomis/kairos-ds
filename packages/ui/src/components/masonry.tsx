"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { Slot } from "../lib/slot.tsx";
import { breakpointKeys, toBreakpoints, type Breakpoint, type Responsive, type Space } from "./box.tsx";
import { Grid, type GridColumns } from "./grid.tsx";
import { Image, type ImageProps } from "./image.tsx";

/** Most columns a forced count may ask for; anything above is clamped. */
const MAX_COLUMNS = 12;
/** Most implicit rows the grid is asked to hold; taller layouts use a coarser row unit (browsers cap grid lines). */
const MAX_ROWS = 6000;

/** A whole number of columns between 1 and 12, or undefined for nonsense (0, NaN, "abc"). */
function toColumns(value: unknown): number | undefined {
  const n = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
  if (!Number.isFinite(n)) return undefined;
  return Math.max(1, Math.min(MAX_COLUMNS, Math.round(n)));
}

/** A tile's column span: 1–3, or 1 for anything else. */
function toSpan(value: unknown): number {
  const n = typeof value === "number" && Number.isFinite(value) ? Math.round(value) : 1;
  return Math.max(1, Math.min(3, n));
}

/** How many tracks a computed grid-template-columns holds ("236px 236px 236px", or jsdom's "repeat(3, …)"). */
function countTracks(template: string): number {
  const t = template.trim();
  if (!t || t === "none") return 0;
  const repeat = /^repeat\(\s*(\d+)\s*,/.exec(t);
  if (repeat) return Number(repeat[1]);
  if (t.includes("(")) return 0;
  return t.split(/\s+/).length;
}

/** The power of two (1, 2, 4…) that keeps a layout of `rows` 1px rows under the browsers' grid line cap. */
function rowUnit(rows: number): number {
  if (!(rows > MAX_ROWS)) return 1;
  return 2 ** Math.ceil(Math.log2(rows / MAX_ROWS));
}

export interface MasonryTile {
  /** Measured border-box height in px. */
  height: number;
  /** Requested column span (1–3). */
  span: number;
}

/**
 * The placement of every tile: its column span (clamped to the columns there are) and its row
 * span in units of `unit` px, which includes the gap below it. Pure, so it is tested on its own.
 */
export function masonrySpans(tiles: readonly MasonryTile[], columns: number, gap: number) {
  const cols = Math.max(1, Math.floor(Number.isFinite(columns) ? columns : 1));
  const g = Number.isFinite(gap) && gap > 0 ? gap : 0;
  const heights = tiles.map((t) => (Number.isFinite(t.height) && t.height > 0 ? t.height : 0));
  const colSpans = tiles.map((t) => Math.min(toSpan(t.span), cols));
  // Rows the whole layout would need at 1px per row: area over columns, with room for holes.
  const area = heights.reduce((sum, h, i) => sum + (h + g) * colSpans[i]!, 0);
  const unit = rowUnit(Math.ceil((area / cols) * 1.5));
  return {
    unit,
    tiles: heights.map((h, i) => ({ colSpan: colSpans[i]!, rowSpan: Math.max(1, Math.ceil((h + g) / unit)) })),
  };
}

interface MasonryContextValue {
  /** Watches a tile's size; returns the cleanup. */
  observe: (el: HTMLElement) => () => void;
  /** "li" inside a list, otherwise "div". */
  itemTag: React.ElementType;
}

const MasonryContext = React.createContext<MasonryContextValue | null>(null);

export interface MasonryProps extends React.HTMLAttributes<HTMLElement> {
  ref?: React.Ref<HTMLElement>;
  /** The element to render. Default "ul" (items render as "li"); use "div" for a plain layout (items render as "div"). */
  as?: React.ElementType;
  /** Merge onto the single child instead of rendering an element. */
  asChild?: boolean;
  /**
   * As many columns as fit, none narrower than this: any CSS length or a spacing step. Default "14rem".
   * Responsive without breakpoints; a value per breakpoint works too.
   */
  minColumnWidth?: Responsive<Space>;
  /** Force a column count (1–12), per breakpoint if you like: `{ base: 2, lg: 4 }`. Wins over minColumnWidth where set. */
  columns?: Responsive<number>;
  /** Space between tiles, both ways, on the spacing scale. Default 4. */
  gap?: Responsive<Space>;
  /**
   * Back-fill holes left by wide tiles with later, smaller ones. Default true. Dense packing can
   * show a tile before one that comes earlier in the DOM; `dense={false}` keeps the visual order close to reading order.
   */
  dense?: boolean;
}

/**
 * A masonry layout: tiles of any height packed into as many columns as fit, with no breakpoints
 * to set. Tiles can span two or three columns (Google Photos-style featured photos); spans shrink
 * to the columns there are. Rows come from each tile's measured height; without JavaScript it
 * renders as a plain grid.
 */
export function Masonry({
  as = "ul",
  asChild = false,
  minColumnWidth = "14rem",
  columns,
  gap = 4,
  dense = true,
  className,
  style,
  children,
  ref,
  ...props
}: MasonryProps) {
  const nodeRef = React.useRef<HTMLElement | null>(null);
  const setRef = React.useCallback(
    (node: HTMLElement | null) => {
      nodeRef.current = node;
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    },
    [ref],
  );
  // null until the first measurement: the grid then switches to fine rows with spans.
  const [unit, setUnit] = React.useState<number | null>(null);
  const frame = React.useRef(0);

  const layout = React.useCallback(() => {
    const root = nodeRef.current;
    if (!root || typeof window === "undefined") return;
    const cs = window.getComputedStyle(root);
    const columnsNow = countTracks(cs.gridTemplateColumns) || 1;
    const gapPx = Number.parseFloat(cs.columnGap) || 0;
    const items = Array.from(root.children).filter(
      (el): el is HTMLElement => el instanceof HTMLElement && el.dataset.slot === "masonry-item",
    );
    const result = masonrySpans(
      items.map((el) => ({ height: el.getBoundingClientRect().height, span: Number(el.dataset.span) })),
      columnsNow,
      gapPx,
    );
    items.forEach((el, i) => {
      const t = result.tiles[i]!;
      const col = t.colSpan > 1 ? `span ${t.colSpan}` : "";
      const row = `span ${t.rowSpan}`;
      if (el.style.gridColumnEnd !== col) el.style.gridColumnEnd = col;
      if (el.style.gridRowEnd !== row) el.style.gridRowEnd = row;
    });
    setUnit((u) => (u === result.unit ? u : result.unit));
  }, []);

  const schedule = React.useCallback(() => {
    if (typeof window === "undefined" || frame.current) return;
    frame.current = window.requestAnimationFrame(() => {
      frame.current = 0;
      layout();
    });
  }, [layout]);

  const observer = React.useRef<ResizeObserver | null>(null);
  const getObserver = React.useCallback(() => {
    if (!observer.current && typeof ResizeObserver !== "undefined") observer.current = new ResizeObserver(schedule);
    return observer.current;
  }, [schedule]);

  // Every render may change spans, gap or columns: lay out before paint.
  React.useLayoutEffect(() => {
    layout();
  });

  React.useEffect(() => {
    const root = nodeRef.current;
    const ro = getObserver();
    if (root) {
      ro?.observe(root);
      // Tiles that mounted before this observer existed (or after a Strict Mode remount).
      for (const el of Array.from(root.children)) if (el instanceof HTMLElement && el.dataset.slot === "masonry-item") ro?.observe(el);
    }
    schedule();
    // Images without a reserved size change a tile's height when they load; most are caught by
    // the ResizeObserver, this also catches images that finish while it is not yet watching.
    const onLoad = () => schedule();
    root?.addEventListener("load", onLoad, true);
    return () => {
      root?.removeEventListener("load", onLoad, true);
      ro?.disconnect();
      observer.current = null;
      if (frame.current) window.cancelAnimationFrame(frame.current);
      frame.current = 0;
    };
  }, [getObserver, schedule]);

  const isList = !asChild && (as === "ul" || as === "ol");
  const context = React.useMemo<MasonryContextValue>(
    () => ({
      itemTag: isList ? "li" : "div",
      observe: (el) => {
        const ro = getObserver();
        ro?.observe(el);
        schedule();
        return () => {
          ro?.unobserve(el);
          schedule();
        };
      },
    }),
    [getObserver, isList, schedule],
  );

  // Forced columns win where set; the minimum width fills the breakpoints they leave out.
  const cols: Partial<Record<Breakpoint, GridColumns>> = {};
  for (const [bp, v] of Object.entries(toBreakpoints(columns)) as [Breakpoint, unknown][]) {
    const n = toColumns(v);
    if (n !== undefined) cols[bp] = n as GridColumns;
  }
  const mins: Partial<Record<Breakpoint, Space>> = {};
  for (const [bp, v] of Object.entries(toBreakpoints(minColumnWidth)) as [Breakpoint, Space][]) {
    if (cols[bp] === undefined && (typeof v === "number" ? Number.isFinite(v) && v >= 0 : typeof v === "string" && v.trim() !== "")) mins[bp] = v;
  }
  if (cols.base === undefined && mins.base === undefined) mins.base = "14rem";
  const hasCols = breakpointKeys.some((bp) => cols[bp] !== undefined);
  const hasMins = breakpointKeys.some((bp) => mins[bp] !== undefined);

  return (
    <MasonryContext.Provider value={context}>
      <Grid
        as={as}
        asChild={asChild}
        ref={setRef}
        data-slot="masonry"
        data-state={unit === null ? "pending" : "ready"}
        cols={hasCols ? cols : undefined}
        minItemWidth={hasMins ? mins : undefined}
        gap={gap}
        flow={dense ? "row-dense" : "row"}
        alignItems="start"
        className={cn(
          // Measured: 1px (or coarser) rows, no row gap; each tile spans its height plus the gap.
          "data-[state=ready]:auto-rows-(--k-masonry-row) data-[state=ready]:gap-y-0",
          className,
        )}
        style={{ "--k-masonry-row": `${unit ?? 1}px`, ...style } as React.CSSProperties}
        {...props}
      >
        {children}
      </Grid>
    </MasonryContext.Provider>
  );
}

export interface MasonryItemProps extends React.HTMLAttributes<HTMLElement> {
  ref?: React.Ref<HTMLElement>;
  /** The element to render. Default "li" inside a list Masonry, otherwise "div". */
  as?: React.ElementType;
  /** Merge onto the single child instead of rendering an element. */
  asChild?: boolean;
  /** Columns to span: 1, 2 or 3. Shrinks to the columns there are, so it never overflows on a phone. Default 1 (2 when featured). */
  colSpan?: 1 | 2 | 3;
  /**
   * Show this tile larger among the rest, like a highlighted photo: two columns wide. Media keep
   * their ratio, so a photo is about twice as tall too; content tiles are as tall as their content.
   */
  featured?: boolean;
}

/** One tile. Anything goes inside: an image, a card, any component, any height. No chrome of its own. */
export function MasonryItem({ as, asChild = false, colSpan, featured = false, className, ref, ...props }: MasonryItemProps) {
  const ctx = React.useContext(MasonryContext);
  const observe = ctx?.observe;
  const cleanup = React.useRef<(() => void) | null>(null);
  const setRef = React.useCallback(
    (node: HTMLElement | null) => {
      cleanup.current?.();
      cleanup.current = node && observe ? observe(node) : null;
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    },
    [observe, ref],
  );
  const span = toSpan(colSpan ?? (featured ? 2 : 1));
  const Comp = asChild ? Slot : (as ?? ctx?.itemTag ?? "div");
  return (
    <Comp
      ref={setRef}
      data-slot="masonry-item"
      data-span={span}
      data-featured={featured ? "" : undefined}
      className={cn("min-w-0 self-start", className)}
      {...props}
    />
  );
}

export type MasonryImageProps = ImageProps;

/**
 * An image sized for a masonry tile: full width, its own ratio (from `ratio`, or from `width` and
 * `height` so the space is held before it loads), cover fit, rounded like a thumbnail. In a
 * featured tile it fills the wider tile without distortion.
 */
export function MasonryImage({ ratio, width, height, rounded = "xl", frameClassName, ...props }: MasonryImageProps) {
  // NaN or Infinity would reach the <img> attributes: leave them out.
  const size = (v: number | string | undefined) => (typeof v === "number" && !Number.isFinite(v) ? undefined : v);
  const w = Number(width);
  const h = Number(height);
  const own = ratio ?? (w > 0 && h > 0 && Number.isFinite(w / h) ? w / h : undefined);
  return (
    <Image
      ratio={own}
      fit="cover"
      width={size(width)}
      height={size(height)}
      rounded={rounded}
      frameClassName={cn("w-full", frameClassName)}
      {...props}
    />
  );
}
