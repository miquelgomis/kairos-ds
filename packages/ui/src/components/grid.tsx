import * as React from "react";
import { cn } from "../lib/cn.ts";
import { Slot } from "../lib/slot.tsx";
import {
  breakpointKeys,
  collectLayout,
  responsiveLayout,
  layoutTables,
  spaceValue,
  spacingStyles,
  stickyLayout,
  toBreakpoints,
  type Breakpoint,
  type Responsive,
  type ResponsiveTable,
  type Space,
  type SpacingProps,
  type StickyChildProps,
} from "./box.tsx";

/** Literal classes for every breakpoint; values arrive as CSS variables. */
const gridTables = {
  cols: { "base": "grid-cols-(--k-cols)", "sm": "sm:grid-cols-(--k-cols-sm)", "md": "md:grid-cols-(--k-cols-md)", "lg": "lg:grid-cols-(--k-cols-lg)", "xl": "xl:grid-cols-(--k-cols-xl)", "2xl": "2xl:grid-cols-(--k-cols-2xl)", "@sm": "@sm:grid-cols-(--k-cols-csm)", "@md": "@md:grid-cols-(--k-cols-cmd)", "@lg": "@lg:grid-cols-(--k-cols-clg)", "@xl": "@xl:grid-cols-(--k-cols-cxl)", "@2xl": "@2xl:grid-cols-(--k-cols-c2xl)" },
  col: { "base": "col-(--k-col)", "sm": "sm:col-(--k-col-sm)", "md": "md:col-(--k-col-md)", "lg": "lg:col-(--k-col-lg)", "xl": "xl:col-(--k-col-xl)", "2xl": "2xl:col-(--k-col-2xl)", "@sm": "@sm:col-(--k-col-csm)", "@md": "@md:col-(--k-col-cmd)", "@lg": "@lg:col-(--k-col-clg)", "@xl": "@xl:col-(--k-col-cxl)", "@2xl": "@2xl:col-(--k-col-c2xl)" },
  row: { "base": "row-(--k-row)", "sm": "sm:row-(--k-row-sm)", "md": "md:row-(--k-row-md)", "lg": "lg:row-(--k-row-lg)", "xl": "xl:row-(--k-row-xl)", "2xl": "2xl:row-(--k-row-2xl)", "@sm": "@sm:row-(--k-row-csm)", "@md": "@md:row-(--k-row-cmd)", "@lg": "@lg:row-(--k-row-clg)", "@xl": "@xl:row-(--k-row-cxl)", "@2xl": "@2xl:row-(--k-row-c2xl)" },
  rows: { "base": "grid-rows-(--k-rows)", "sm": "sm:grid-rows-(--k-rows-sm)", "md": "md:grid-rows-(--k-rows-md)", "lg": "lg:grid-rows-(--k-rows-lg)", "xl": "xl:grid-rows-(--k-rows-xl)", "2xl": "2xl:grid-rows-(--k-rows-2xl)", "@sm": "@sm:grid-rows-(--k-rows-csm)", "@md": "@md:grid-rows-(--k-rows-cmd)", "@lg": "@lg:grid-rows-(--k-rows-clg)", "@xl": "@xl:grid-rows-(--k-rows-cxl)", "@2xl": "@2xl:grid-rows-(--k-rows-c2xl)" },
} as const satisfies Record<string, ResponsiveTable>;

/** 1–12 equal columns, "none", or any grid-template-columns value ("16rem minmax(0,1fr)"). */
export type GridColumns = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | "none" | (string & {});

/** A track count from data: NaN, Infinity, 0 and negatives fall back to 1, fractions round down. */
const trackCount = (v: number) => (Number.isFinite(v) && v >= 1 ? Math.floor(v) : 1);

const toTemplate = (v: GridColumns | number) =>
  typeof v === "number" ? `repeat(${trackCount(v)}, minmax(0, 1fr))` : v;

export interface GridProps extends React.ComponentProps<"div">, SpacingProps {
  /** The element to render. Default "div". Use "ul" for a list of cards. */
  as?: React.ElementType;
  /** Merge onto the single child instead of rendering an element. */
  asChild?: boolean;
  /** Columns per breakpoint: `cols={{ base: 1, md: 2, lg: 4 }}`. Numbers give equal, shrinkable tracks. */
  cols?: Responsive<GridColumns>;
  /**
   * Responsive without breakpoints: as many columns as fit, none narrower than
   * this ("14rem", or a spacing step). Wins over `cols` at the breakpoints where both are set.
   */
  minItemWidth?: Responsive<Space>;
  /** With minItemWidth: "fill" keeps empty tracks so items stay the same width; "fit" stretches items to fill the row. Default "fill". */
  autoFit?: "fill" | "fit";
  /** Rows: a count of equal rows, or any grid-template-rows value. */
  rows?: Responsive<number | (string & {})>;
  /** Space between cells. Default 4. */
  gap?: Responsive<Space>;
  gapX?: Responsive<Space>;
  gapY?: Responsive<Space>;
  /** Auto-placement direction; "dense" back-fills holes left by spanning items. */
  flow?: "row" | "column" | "dense" | "row-dense" | "column-dense";
  /** Block alignment of items inside their cells. Default "stretch". */
  alignItems?: "start" | "center" | "end" | "stretch" | "baseline";
  /** Inline alignment of items inside their cells. Default "stretch". */
  justifyItems?: "start" | "center" | "end" | "stretch";
}

const flowClass = {
  row: "grid-flow-row", column: "grid-flow-col", dense: "grid-flow-dense", "row-dense": "grid-flow-row-dense", "column-dense": "grid-flow-col-dense",
} as const;
const alignItemsClass = { start: "items-start", center: "items-center", end: "items-end", stretch: "items-stretch", baseline: "items-baseline" } as const;
const justifyItemsClass = { start: "justify-items-start", center: "justify-items-center", end: "justify-items-end", stretch: "justify-items-stretch" } as const;

/**
 * The grid system: 1–12 columns per breakpoint, auto-fit by minimum item
 * width, and GridItem spans and starts per breakpoint. Mobile first; viewport
 * breakpoints (sm…2xl) and container breakpoints (@sm…@2xl) both work.
 */
export function Grid({
  as: Tag = "div",
  asChild = false,
  cols,
  minItemWidth,
  autoFit = "fill",
  rows,
  gap = 4,
  gapX,
  gapY,
  flow,
  alignItems,
  justifyItems,
  p,
  px,
  py,
  className,
  style,
  ...props
}: GridProps) {
  // Merge cols and minItemWidth into one template per breakpoint.
  const template: Partial<Record<Breakpoint, string>> = {};
  const colRecord = toBreakpoints(cols);
  const minRecord = toBreakpoints(minItemWidth);
  for (const bp of breakpointKeys) {
    const min = minRecord[bp];
    const c = colRecord[bp];
    if (min !== undefined) template[bp] = `repeat(auto-${autoFit}, minmax(min(${spaceValue(min)}, 100%), 1fr))`;
    else if (c !== undefined) template[bp] = toTemplate(c);
  }
  const r = collectLayout([
    responsiveLayout(template, "cols", gridTables.cols, (v) => v),
    responsiveLayout(rows, "rows", gridTables.rows, (v) => (typeof v === "number" ? `repeat(${trackCount(v)}, minmax(0, 1fr))` : v)),
    responsiveLayout(gap, "gap", layoutTables.gap, spaceValue),
    responsiveLayout(gapX, "gap-x", layoutTables.gapX, spaceValue),
    responsiveLayout(gapY, "gap-y", layoutTables.gapY, spaceValue),
    ...spacingStyles({ p, px, py }),
  ]);
  const Comp = asChild ? Slot : Tag;
  return (
    <Comp
      data-slot="grid"
      className={cn(
        "grid min-w-0",
        (Tag === "ul" || Tag === "ol") && "list-none",
        flow && flowClass[flow],
        alignItems && alignItemsClass[alignItems],
        justifyItems && justifyItemsClass[justifyItems],
        r.className,
        className,
      )}
      style={{ ...r.style, ...style }}
      {...props}
    />
  );
}

export type GridSpan = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | "full" | "auto";
export type GridLine = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | "auto";

export interface GridItemProps extends React.ComponentProps<"div">, StickyChildProps {
  as?: React.ElementType;
  asChild?: boolean;
  /** Columns to span per breakpoint: `span={{ base: "full", lg: 8 }}`. "full" spans every column. */
  span?: Responsive<GridSpan>;
  /** Column line to start at per breakpoint (1 is the left edge). */
  start?: Responsive<GridLine>;
  /** Rows to span per breakpoint. */
  rowSpan?: Responsive<number | "full">;
  /** Row line to start at per breakpoint. */
  rowStart?: Responsive<number | "auto">;
}

/** Combines span and start into one grid-column (or grid-row) value per breakpoint, carrying values forward. */
function placement<S, L>(
  span: Responsive<S> | undefined,
  start: Responsive<L> | undefined,
  format: (span: S | undefined, start: L | undefined) => string,
): Partial<Record<Breakpoint, string>> {
  const spans = toBreakpoints(span);
  const starts = toBreakpoints(start);
  const out: Partial<Record<Breakpoint, string>> = {};
  let s: S | undefined;
  let l: L | undefined;
  for (const bp of breakpointKeys) {
    const hasSpan = spans[bp] !== undefined;
    const hasStart = starts[bp] !== undefined;
    if (hasSpan) s = spans[bp];
    if (hasStart) l = starts[bp];
    if (hasSpan || hasStart) out[bp] = format(s, l);
  }
  return out;
}

function line(span: GridSpan | number | "full" | undefined, start: GridLine | number | "auto" | undefined): string {
  if (span === "full") return "1 / -1";
  // Lines and spans from data: a non-integer or out-of-range number is dropped (auto) instead of writing invalid CSS.
  const from = typeof start === "number" && Number.isFinite(start) && start !== 0 ? Math.trunc(start) : undefined;
  if (typeof span === "number") span = Number.isFinite(span) && span >= 1 ? Math.floor(span) : undefined;
  if (span === undefined || span === "auto") return from === undefined ? "auto" : `${from}`;
  return from === undefined ? `span ${span} / span ${span}` : `${from} / span ${span}`;
}

/**
 * A cell that spans or starts at a column, per breakpoint. Any element works
 * as a grid child; use GridItem to place it, or to make it stick (`sticky`,
 * `top`) while the other columns scroll: a table of contents, filters, an order summary.
 */
export function GridItem({
  as: Tag = "div",
  asChild = false,
  span,
  start,
  rowSpan,
  rowStart,
  sticky,
  top,
  offset,
  stickyScroll,
  className,
  style,
  ...props
}: GridItemProps) {
  const r = collectLayout([
    responsiveLayout(placement(span, start, line), "col", gridTables.col, (v) => v),
    responsiveLayout(placement(rowSpan, rowStart, line), "row", gridTables.row, (v) => v),
    stickyLayout({ sticky, top, offset, stickyScroll }),
  ]);
  const Comp = asChild ? Slot : Tag;
  return (
    <Comp
      data-slot="grid-item"
      data-sticky={sticky === undefined || sticky === false ? undefined : ""}
      className={cn("min-w-0", r.className, className)}
      style={{ ...r.style, ...style }}
      {...props}
    />
  );
}
