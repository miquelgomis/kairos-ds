import * as React from "react";
import { cn } from "../lib/cn.ts";
import { Slot } from "../lib/slot.tsx";
import {
  collectLayout,
  responsiveLayout,
  layoutTables,
  spaceValue,
  spacingStyles,
  toFlexAlign,
  toFlexJustify,
  toFlexWrap,
  type FlexAlign,
  type FlexDirection,
  type FlexJustify,
  type Responsive,
  type Space,
  type SpacingProps,
} from "./box.tsx";

export interface FlexLayoutProps extends SpacingProps {
  /** Main axis. Default "row". Responsive: `{ base: "column", md: "row" }`. */
  direction?: Responsive<FlexDirection>;
  /** Cross-axis alignment of the children (align-items). */
  align?: Responsive<FlexAlign>;
  /** Main-axis distribution (justify-content). */
  justify?: Responsive<FlexJustify>;
  /** Let children wrap onto new lines. */
  wrap?: Responsive<boolean | "reverse">;
  /** Space between children, from the spacing scale (or any CSS length). */
  gap?: Responsive<Space>;
  /** Horizontal gap, when it differs from the vertical one. */
  gapX?: Responsive<Space>;
  /** Vertical gap, when it differs from the horizontal one. */
  gapY?: Responsive<Space>;
}

/** Shared by Flex, Stack and Cluster: responsive flex props → classes and CSS variables. */
export function flexLayout({ direction, align, justify, wrap, gap, gapX, gapY, p, px, py }: FlexLayoutProps) {
  return collectLayout([
    responsiveLayout(direction, "dir", layoutTables.direction, (v) => v),
    responsiveLayout(align, "align", layoutTables.align, toFlexAlign),
    responsiveLayout(justify, "justify", layoutTables.justify, toFlexJustify),
    responsiveLayout(wrap, "wrap", layoutTables.wrap, toFlexWrap),
    responsiveLayout(gap, "gap", layoutTables.gap, spaceValue),
    responsiveLayout(gapX, "gap-x", layoutTables.gapX, spaceValue),
    responsiveLayout(gapY, "gap-y", layoutTables.gapY, spaceValue),
    ...spacingStyles({ p, px, py }),
  ]);
}

export interface FlexProps extends React.ComponentProps<"div">, FlexLayoutProps {
  /** The element to render. Default "div". */
  as?: React.ElementType;
  /** Merge onto the single child instead of rendering an element. */
  asChild?: boolean;
  /** inline-flex instead of flex. */
  inline?: boolean;
}

/**
 * The flexbox primitive, with every knob responsive. Prefer Stack for a list
 * of siblings with even spacing and Cluster for wrapping groups; use Flex when
 * you need the raw axes.
 */
export function Flex({ as: Tag = "div", asChild = false, inline = false, direction, align, justify, wrap, gap, gapX, gapY, p, px, py, className, style, ...props }: FlexProps) {
  const r = flexLayout({ direction, align, justify, wrap, gap, gapX, gapY, p, px, py });
  const Comp = asChild ? Slot : Tag;
  return (
    <Comp
      data-slot="flex"
      className={cn(inline ? "inline-flex" : "flex", r.className, className)}
      style={{ ...r.style, ...style }}
      {...props}
    />
  );
}

export interface FlexItemProps extends React.ComponentProps<"div"> {
  as?: React.ElementType;
  asChild?: boolean;
  /** Take up free space. `true` is 1. */
  grow?: boolean | number;
  /** Give up space when there is not enough. Default: browser default (1). `false` pins the size. */
  shrink?: boolean | number;
  /** Starting size before growing or shrinking: a spacing step, a CSS length or "auto". */
  basis?: Space | "auto";
  /** Override the parent's cross-axis alignment for this child. */
  alignSelf?: FlexAlign | "auto";
  /** Allow the item to shrink below its content width (min-width: 0), so long text truncates. Default true. */
  minZero?: boolean;
}

const alignSelfClass = {
  auto: "self-auto", start: "self-start", center: "self-center", end: "self-end", stretch: "self-stretch", baseline: "self-baseline",
} as const;

/** A flex child with grow, shrink and basis as props. */
export function FlexItem({ as: Tag = "div", asChild = false, grow, shrink, basis, alignSelf, minZero = true, className, style, ...props }: FlexItemProps) {
  const Comp = asChild ? Slot : Tag;
  const itemStyle: React.CSSProperties = {};
  // A factor from data that is NaN, Infinity or negative is invalid CSS: leave the browser default instead.
  const factor = (v: boolean | number) => (v === true ? 1 : v === false ? 0 : Number.isFinite(v) && v >= 0 ? v : undefined);
  if (grow !== undefined) itemStyle.flexGrow = factor(grow);
  if (shrink !== undefined) itemStyle.flexShrink = factor(shrink);
  if (basis !== undefined) itemStyle.flexBasis = basis === "auto" ? "auto" : spaceValue(basis);
  return (
    <Comp
      data-slot="flex-item"
      className={cn(minZero && "min-w-0", alignSelf && alignSelfClass[alignSelf], className)}
      style={{ ...itemStyle, ...style }}
      {...props}
    />
  );
}
