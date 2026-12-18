import * as React from "react";
import { cn } from "../lib/cn.ts";
import { Slot } from "../lib/slot.tsx";

/* -------------------------------------------------------------------------- */
/* Responsive props                                                           */
/* -------------------------------------------------------------------------- */

/**
 * Viewport breakpoints (sm 40rem, md 48rem, lg 64rem, xl 80rem, 2xl 96rem) and
 * container breakpoints ("@sm" 24rem … "@2xl" 42rem, which follow the nearest
 * `@container` ancestor). `base` applies at every width.
 */
export const breakpointKeys = ["base", "sm", "md", "lg", "xl", "2xl", "@sm", "@md", "@lg", "@xl", "@2xl"] as const;
export type Breakpoint = (typeof breakpointKeys)[number];

/** A single value, or one value per breakpoint: `{ base: 1, md: 2, lg: 4 }`. Mobile first. */
export type Responsive<T> = T | Partial<Record<Breakpoint, T>>;

/** Steps of the spacing scale (multiples of `--spacing`, so density applies), or any CSS length. */
export type Space =
  | 0 | 0.5 | 1 | 1.5 | 2 | 2.5 | 3 | 3.5 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 14 | 16 | 20 | 24 | 28 | 32
  | (string & {});

/** `4` → `calc(var(--spacing) * 4)`; strings pass through (`"2rem"`, `"var(--gutter)"`). */
export function spaceValue(value: Space): string {
  if (typeof value !== "number") return value;
  // NaN, Infinity and negatives would write invalid CSS and lose the spacing: treat them as 0
  if (!Number.isFinite(value) || value <= 0) return "0px";
  return `calc(var(--spacing) * ${value})`;
}

function isBreakpointRecord<T>(value: Responsive<T>): value is Partial<Record<Breakpoint, T>> {
  return typeof value === "object" && value !== null && !Array.isArray(value) && Object.keys(value).every((k) => (breakpointKeys as readonly string[]).includes(k));
}

/** Normalises a responsive value to a breakpoint record. */
export function toBreakpoints<T>(value: Responsive<T> | undefined): Partial<Record<Breakpoint, T>> {
  if (value === undefined) return {};
  return isBreakpointRecord(value) ? value : { base: value as T };
}

const varSuffix = (bp: Breakpoint) => (bp === "base" ? "" : `-${bp.startsWith("@") ? `c${bp.slice(1)}` : bp}`);

export type ResponsiveTable = Readonly<Record<Breakpoint, string>>;

/**
 * Turns a responsive prop into static classes plus CSS variables. Every class
 * is a literal in a table (Tailwind sees all of them at build time); only the
 * values travel through `style`, so any value works at any breakpoint.
 */
export function responsiveLayout<T>(
  value: Responsive<T> | undefined,
  varName: string,
  table: ResponsiveTable,
  toCss: (value: T) => string,
): { className: string[]; style: Record<string, string> } {
  const className: string[] = [];
  const style: Record<string, string> = {};
  const record = toBreakpoints(value);
  for (const bp of breakpointKeys) {
    const v = record[bp];
    if (v === undefined || v === null) continue;
    className.push(table[bp]);
    style[`--k-${varName}${varSuffix(bp)}`] = toCss(v);
  }
  return { className, style };
}

/** Collects several responsive props into one className list and one style object. */
export function collectLayout(parts: { className: string[]; style: Record<string, string> }[]) {
  return {
    className: parts.flatMap((p) => p.className),
    style: Object.assign({}, ...parts.map((p) => p.style)) as React.CSSProperties,
  };
}

/** Literal class tables shared by Box, Flex, Stack, Cluster and Grid. */
export const layoutTables = {
  gap: { "base": "gap-(--k-gap)", "sm": "sm:gap-(--k-gap-sm)", "md": "md:gap-(--k-gap-md)", "lg": "lg:gap-(--k-gap-lg)", "xl": "xl:gap-(--k-gap-xl)", "2xl": "2xl:gap-(--k-gap-2xl)", "@sm": "@sm:gap-(--k-gap-csm)", "@md": "@md:gap-(--k-gap-cmd)", "@lg": "@lg:gap-(--k-gap-clg)", "@xl": "@xl:gap-(--k-gap-cxl)", "@2xl": "@2xl:gap-(--k-gap-c2xl)" },
  gapX: { "base": "gap-x-(--k-gap-x)", "sm": "sm:gap-x-(--k-gap-x-sm)", "md": "md:gap-x-(--k-gap-x-md)", "lg": "lg:gap-x-(--k-gap-x-lg)", "xl": "xl:gap-x-(--k-gap-x-xl)", "2xl": "2xl:gap-x-(--k-gap-x-2xl)", "@sm": "@sm:gap-x-(--k-gap-x-csm)", "@md": "@md:gap-x-(--k-gap-x-cmd)", "@lg": "@lg:gap-x-(--k-gap-x-clg)", "@xl": "@xl:gap-x-(--k-gap-x-cxl)", "@2xl": "@2xl:gap-x-(--k-gap-x-c2xl)" },
  gapY: { "base": "gap-y-(--k-gap-y)", "sm": "sm:gap-y-(--k-gap-y-sm)", "md": "md:gap-y-(--k-gap-y-md)", "lg": "lg:gap-y-(--k-gap-y-lg)", "xl": "xl:gap-y-(--k-gap-y-xl)", "2xl": "2xl:gap-y-(--k-gap-y-2xl)", "@sm": "@sm:gap-y-(--k-gap-y-csm)", "@md": "@md:gap-y-(--k-gap-y-cmd)", "@lg": "@lg:gap-y-(--k-gap-y-clg)", "@xl": "@xl:gap-y-(--k-gap-y-cxl)", "@2xl": "@2xl:gap-y-(--k-gap-y-c2xl)" },
  p: { "base": "p-(--k-p)", "sm": "sm:p-(--k-p-sm)", "md": "md:p-(--k-p-md)", "lg": "lg:p-(--k-p-lg)", "xl": "xl:p-(--k-p-xl)", "2xl": "2xl:p-(--k-p-2xl)", "@sm": "@sm:p-(--k-p-csm)", "@md": "@md:p-(--k-p-cmd)", "@lg": "@lg:p-(--k-p-clg)", "@xl": "@xl:p-(--k-p-cxl)", "@2xl": "@2xl:p-(--k-p-c2xl)" },
  px: { "base": "px-(--k-px)", "sm": "sm:px-(--k-px-sm)", "md": "md:px-(--k-px-md)", "lg": "lg:px-(--k-px-lg)", "xl": "xl:px-(--k-px-xl)", "2xl": "2xl:px-(--k-px-2xl)", "@sm": "@sm:px-(--k-px-csm)", "@md": "@md:px-(--k-px-cmd)", "@lg": "@lg:px-(--k-px-clg)", "@xl": "@xl:px-(--k-px-cxl)", "@2xl": "@2xl:px-(--k-px-c2xl)" },
  py: { "base": "py-(--k-py)", "sm": "sm:py-(--k-py-sm)", "md": "md:py-(--k-py-md)", "lg": "lg:py-(--k-py-lg)", "xl": "xl:py-(--k-py-xl)", "2xl": "2xl:py-(--k-py-2xl)", "@sm": "@sm:py-(--k-py-csm)", "@md": "@md:py-(--k-py-cmd)", "@lg": "@lg:py-(--k-py-clg)", "@xl": "@xl:py-(--k-py-cxl)", "@2xl": "@2xl:py-(--k-py-c2xl)" },
  direction: { "base": "[flex-direction:var(--k-dir)]", "sm": "sm:[flex-direction:var(--k-dir-sm)]", "md": "md:[flex-direction:var(--k-dir-md)]", "lg": "lg:[flex-direction:var(--k-dir-lg)]", "xl": "xl:[flex-direction:var(--k-dir-xl)]", "2xl": "2xl:[flex-direction:var(--k-dir-2xl)]", "@sm": "@sm:[flex-direction:var(--k-dir-csm)]", "@md": "@md:[flex-direction:var(--k-dir-cmd)]", "@lg": "@lg:[flex-direction:var(--k-dir-clg)]", "@xl": "@xl:[flex-direction:var(--k-dir-cxl)]", "@2xl": "@2xl:[flex-direction:var(--k-dir-c2xl)]" },
  align: { "base": "[align-items:var(--k-align)]", "sm": "sm:[align-items:var(--k-align-sm)]", "md": "md:[align-items:var(--k-align-md)]", "lg": "lg:[align-items:var(--k-align-lg)]", "xl": "xl:[align-items:var(--k-align-xl)]", "2xl": "2xl:[align-items:var(--k-align-2xl)]", "@sm": "@sm:[align-items:var(--k-align-csm)]", "@md": "@md:[align-items:var(--k-align-cmd)]", "@lg": "@lg:[align-items:var(--k-align-clg)]", "@xl": "@xl:[align-items:var(--k-align-cxl)]", "@2xl": "@2xl:[align-items:var(--k-align-c2xl)]" },
  justify: { "base": "[justify-content:var(--k-justify)]", "sm": "sm:[justify-content:var(--k-justify-sm)]", "md": "md:[justify-content:var(--k-justify-md)]", "lg": "lg:[justify-content:var(--k-justify-lg)]", "xl": "xl:[justify-content:var(--k-justify-xl)]", "2xl": "2xl:[justify-content:var(--k-justify-2xl)]", "@sm": "@sm:[justify-content:var(--k-justify-csm)]", "@md": "@md:[justify-content:var(--k-justify-cmd)]", "@lg": "@lg:[justify-content:var(--k-justify-clg)]", "@xl": "@xl:[justify-content:var(--k-justify-cxl)]", "@2xl": "@2xl:[justify-content:var(--k-justify-c2xl)]" },
  wrap: { "base": "[flex-wrap:var(--k-wrap)]", "sm": "sm:[flex-wrap:var(--k-wrap-sm)]", "md": "md:[flex-wrap:var(--k-wrap-md)]", "lg": "lg:[flex-wrap:var(--k-wrap-lg)]", "xl": "xl:[flex-wrap:var(--k-wrap-xl)]", "2xl": "2xl:[flex-wrap:var(--k-wrap-2xl)]", "@sm": "@sm:[flex-wrap:var(--k-wrap-csm)]", "@md": "@md:[flex-wrap:var(--k-wrap-cmd)]", "@lg": "@lg:[flex-wrap:var(--k-wrap-clg)]", "@xl": "@xl:[flex-wrap:var(--k-wrap-cxl)]", "@2xl": "@2xl:[flex-wrap:var(--k-wrap-c2xl)]" },
  position: { "base": "[position:var(--k-pos)]", "sm": "sm:[position:var(--k-pos-sm)]", "md": "md:[position:var(--k-pos-md)]", "lg": "lg:[position:var(--k-pos-lg)]", "xl": "xl:[position:var(--k-pos-xl)]", "2xl": "2xl:[position:var(--k-pos-2xl)]", "@sm": "@sm:[position:var(--k-pos-csm)]", "@md": "@md:[position:var(--k-pos-cmd)]", "@lg": "@lg:[position:var(--k-pos-clg)]", "@xl": "@xl:[position:var(--k-pos-cxl)]", "@2xl": "@2xl:[position:var(--k-pos-c2xl)]" },
  maxHeight: { "base": "[max-height:var(--k-maxh)]", "sm": "sm:[max-height:var(--k-maxh-sm)]", "md": "md:[max-height:var(--k-maxh-md)]", "lg": "lg:[max-height:var(--k-maxh-lg)]", "xl": "xl:[max-height:var(--k-maxh-xl)]", "2xl": "2xl:[max-height:var(--k-maxh-2xl)]", "@sm": "@sm:[max-height:var(--k-maxh-csm)]", "@md": "@md:[max-height:var(--k-maxh-cmd)]", "@lg": "@lg:[max-height:var(--k-maxh-clg)]", "@xl": "@xl:[max-height:var(--k-maxh-cxl)]", "@2xl": "@2xl:[max-height:var(--k-maxh-c2xl)]" },
  overflowY: { "base": "[overflow-y:var(--k-ovy)]", "sm": "sm:[overflow-y:var(--k-ovy-sm)]", "md": "md:[overflow-y:var(--k-ovy-md)]", "lg": "lg:[overflow-y:var(--k-ovy-lg)]", "xl": "xl:[overflow-y:var(--k-ovy-xl)]", "2xl": "2xl:[overflow-y:var(--k-ovy-2xl)]", "@sm": "@sm:[overflow-y:var(--k-ovy-csm)]", "@md": "@md:[overflow-y:var(--k-ovy-cmd)]", "@lg": "@lg:[overflow-y:var(--k-ovy-clg)]", "@xl": "@xl:[overflow-y:var(--k-ovy-cxl)]", "@2xl": "@2xl:[overflow-y:var(--k-ovy-c2xl)]" },
  alignSelf: { "base": "[align-self:var(--k-self)]", "sm": "sm:[align-self:var(--k-self-sm)]", "md": "md:[align-self:var(--k-self-md)]", "lg": "lg:[align-self:var(--k-self-lg)]", "xl": "xl:[align-self:var(--k-self-xl)]", "2xl": "2xl:[align-self:var(--k-self-2xl)]", "@sm": "@sm:[align-self:var(--k-self-csm)]", "@md": "@md:[align-self:var(--k-self-cmd)]", "@lg": "@lg:[align-self:var(--k-self-clg)]", "@xl": "@xl:[align-self:var(--k-self-cxl)]", "@2xl": "@2xl:[align-self:var(--k-self-c2xl)]" },
} as const satisfies Record<string, ResponsiveTable>;

/* -------------------------------------------------------------------------- */
/* Sticky children                                                             */
/* -------------------------------------------------------------------------- */

/** The offset a sticky child adds to its own top: the sticky header's height, or nothing. */
export type StickyOffset = "header" | "none";

/** Props that make a layout child (a GridItem, a Sticky) stick while its siblings scroll. */
export interface StickyChildProps {
  /**
   * Stick while the rest of the layout scrolls. Responsive, so a side column
   * can stick only where it sits beside the main column: `sticky={{ base: false, lg: true }}`.
   * While sticky the item aligns to the start of its row, so it is only as tall as its content.
   */
  sticky?: Responsive<boolean>;
  /** Distance from the top of the scroll area, a spacing step or any CSS length. Default 0. */
  top?: Space;
  /** Add the sticky header's height (--kairos-header-height, set by SiteHeader and AppShell) to `top`. Default "header". */
  offset?: StickyOffset;
  /** Cap the item at the visible height and let it scroll on its own when it is taller (long tables of contents, filters). */
  stickyScroll?: boolean;
}

/** The CSS top of a sticky child: the header height (when offset is "header") plus `top`. */
export function stickyTop(top: Space = 0, offset: StickyOffset = "header"): string {
  const own = spaceValue(top);
  return offset === "header" ? `calc(var(--kairos-header-height, 0px) + ${own})` : own;
}

/** Responsive sticky props → classes and CSS variables (position, align-self, top, max-height). */
export function stickyLayout({ sticky, top, offset, stickyScroll }: StickyChildProps) {
  if (sticky === undefined || sticky === false) return { className: [] as string[], style: {} as Record<string, string> };
  const pos = responsiveLayout(sticky, "pos", layoutTables.position, (on) => (on ? "sticky" : "relative"));
  const self = responsiveLayout(sticky, "self", layoutTables.alignSelf, (on) => (on ? "start" : "auto"));
  const style: Record<string, string> = { ...pos.style, ...self.style, "--k-top": stickyTop(top, offset) };
  const className = [...pos.className, ...self.className, "top-(--k-top)"];
  if (stickyScroll) {
    // only where it sticks: a stacked column on a phone keeps its full height
    const maxh = responsiveLayout(sticky, "maxh", layoutTables.maxHeight, (on) => (on ? "calc(100dvh - var(--k-top))" : "none"));
    const ovy = responsiveLayout(sticky, "ovy", layoutTables.overflowY, (on) => (on ? "auto" : "visible"));
    Object.assign(style, maxh.style, ovy.style);
    className.push(...maxh.className, ...ovy.className, "overscroll-contain");
  }
  return { className, style };
}

export type FlexAlign = "start" | "center" | "end" | "stretch" | "baseline";
export type FlexJustify = "start" | "center" | "end" | "between" | "around" | "evenly";
export type FlexDirection = "row" | "column" | "row-reverse" | "column-reverse";

const alignCss: Record<FlexAlign, string> = { start: "flex-start", center: "center", end: "flex-end", stretch: "stretch", baseline: "baseline" };
const justifyCss: Record<FlexJustify, string> = {
  start: "flex-start", center: "center", end: "flex-end", between: "space-between", around: "space-around", evenly: "space-evenly",
};
export const toFlexAlign = (v: FlexAlign) => alignCss[v];
export const toFlexJustify = (v: FlexJustify) => justifyCss[v];
export const toFlexWrap = (v: boolean | "reverse") => (v === "reverse" ? "wrap-reverse" : v ? "wrap" : "nowrap");

/** Gap, padding, alignment: the responsive props every layout primitive shares. */
export interface SpacingProps {
  /** Padding on all sides. */
  p?: Responsive<Space>;
  /** Inline (left and right) padding. */
  px?: Responsive<Space>;
  /** Block (top and bottom) padding. */
  py?: Responsive<Space>;
}

export function spacingStyles({ p, px, py }: SpacingProps) {
  return [
    responsiveLayout(p, "p", layoutTables.p, spaceValue),
    responsiveLayout(px, "px", layoutTables.px, spaceValue),
    responsiveLayout(py, "py", layoutTables.py, spaceValue),
  ];
}

/* -------------------------------------------------------------------------- */
/* Box                                                                         */
/* -------------------------------------------------------------------------- */

export type BoxSurface = "none" | "background" | "card" | "muted" | "raised" | "ink";

const surfaceClass: Record<BoxSurface, string> = {
  none: "",
  background: "bg-background text-foreground",
  card: "bg-card text-card-foreground",
  muted: "bg-muted text-foreground",
  raised: "bg-raised text-foreground",
  /** The deep pine slab: code, terminals, inverted panels. The same in both themes. */
  ink: "bg-ink text-ink-foreground",
};

const roundedClass = {
  none: "rounded-none",
  sm: "rounded-sm",
  md: "rounded-md",
  lg: "rounded-lg",
  xl: "rounded-xl",
  "2xl": "rounded-2xl",
  "3xl": "rounded-3xl",
  full: "rounded-full",
} as const;

export interface BoxProps extends Omit<React.ComponentProps<"div">, "color">, SpacingProps {
  /** The element to render. Default "div". Use it for semantics: section, article, aside, ul, nav. */
  as?: React.ElementType;
  /** Merge Box's props onto its single child instead of rendering an element. */
  asChild?: boolean;
  /** Background and text colour pair. Default "none". */
  surface?: BoxSurface;
  /** 1px border in the border token. */
  border?: boolean;
  /** Corner radius from the radius scale. */
  rounded?: keyof typeof roundedClass;
}

/**
 * The polymorphic base every layout primitive is built on: an element with
 * responsive padding, an optional surface and nothing else. Reach for Stack,
 * Grid or Container first; use Box when you need one padded, semantic element.
 */
export function Box({ as: Tag = "div", asChild = false, p, px, py, surface = "none", border = false, rounded, className, style, ...props }: BoxProps) {
  const r = collectLayout(spacingStyles({ p, px, py }));
  const Comp = asChild ? Slot : Tag;
  return (
    <Comp
      data-slot="box"
      className={cn(r.className, surfaceClass[surface], border && "border border-border", rounded && roundedClass[rounded], className)}
      style={{ ...r.style, ...style }}
      {...props}
    />
  );
}
