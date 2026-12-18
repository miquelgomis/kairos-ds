import * as React from "react";
import { cn } from "../lib/cn.ts";
import { Slot } from "../lib/slot.tsx";

/**
 * The icon contract. Kairos ships no icon set: every component that shows an
 * icon accepts one from anywhere (lucide, heroicons, phosphor, tabler, an
 * inline SVG, an icon-font glyph such as Material Symbols, or an <img>).
 *
 * Two halves make that work:
 * - Hosts (Button, Badge, Tabs, menu rows…) size any <svg> or any element
 *   marked `data-icon` that has no `size-*` class of its own. Use the
 *   `iconHost*` recipes below on anything that holds icons.
 * - `<Icon>` adapts whatever you have into one of those: it marks the element
 *   with `data-icon`, makes it decorative (aria-hidden) unless you give it a
 *   `label`, and aligns it optically with the text around it.
 */

/** Icon host recipe at 16px (body text, md controls, menu rows). */
export const iconHost =
  "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_[data-icon]]:pointer-events-none [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-4 [&_[data-icon]:not([class*='size-'])]:text-[1rem]";
/** Icon host recipe at 12px (badges, captions, dense chips). */
export const iconHostXs =
  "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3 [&_[data-icon]]:pointer-events-none [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-3 [&_[data-icon]:not([class*='size-'])]:text-[0.75rem]";
/** Icon host recipe at 14px (small controls, toolbars). */
export const iconHostSm =
  "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5 [&_[data-icon]]:pointer-events-none [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-3.5 [&_[data-icon]:not([class*='size-'])]:text-[0.875rem]";
/** Icon host recipe at 20px (44px controls, empty states, results). */
export const iconHostLg =
  "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5 [&_[data-icon]]:pointer-events-none [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-5 [&_[data-icon]:not([class*='size-'])]:text-[1.25rem]";

/**
 * Sizes follow the type scale, so an icon next to text matches it:
 * xs 12px (caption), sm 14px (body-sm, label), md 16px (body), lg 20px
 * (heading-4), xl 24px (heading-2), 2xl 32px. "em" matches the surrounding text.
 * Leave `size` out and the host decides (or 1em outside a host).
 */
const sizeClass = {
  xs: "size-3 text-[0.75rem]",
  sm: "size-3.5 text-[0.875rem]",
  md: "size-4 text-[1rem]",
  lg: "size-5 text-[1.25rem]",
  xl: "size-6 text-[1.5rem]",
  "2xl": "size-8 text-[2rem]",
  em: "size-[1em]",
} as const;

export type IconSize = keyof typeof sizeClass;

/** Stroke widths for outline icons (lucide, tabler, Kairos glyphs). Leave out to keep the icon's own weight. */
const strokeClass = {
  thin: "[stroke-width:1.25]",
  regular: "[stroke-width:1.5]",
  bold: "[stroke-width:2]",
} as const;

const toneClass = {
  inherit: "",
  default: "text-foreground",
  muted: "text-muted-foreground",
  danger: "text-destructive",
  success: "text-success",
  warning: "text-warning",
  info: "text-info",
  ai: "text-ai",
  moment: "text-primary",
} as const;

/** Anything that can be an icon: a component (lucide's `Heart`) or an element (`<svg>…</svg>`, `<Heart />`). */
export type IconSource = React.ElementType | React.ReactElement;

export interface IconProps extends Omit<React.HTMLAttributes<HTMLElement>, "children"> {
  /** The icon: a component such as lucide's `Heart`, or an element such as `<svg>…</svg>`. */
  as?: IconSource;
  /** Alias of `as`, kept for earlier code. */
  icon?: IconSource;
  /** Icon-font glyph name, e.g. "home" for Material Symbols. Use with `font`. */
  name?: string;
  /** Class that selects the icon font, e.g. "material-symbols-rounded" or "ph ph-heart". */
  font?: string;
  /** Image URL (a PNG, an SVG file, a brand mark). */
  src?: string;
  /** Style the single child element instead (inline SVG, an SVGR import). */
  asChild?: boolean;
  /** Size on the type scale, or a number in px. Leave out to let the host size it. */
  size?: IconSize | number;
  /** Outline stroke weight. Leave out to keep the icon's own. */
  stroke?: keyof typeof strokeClass;
  /** Colour. Default "inherit" (currentColor). "moment" spends the accent: only for the human's moment. */
  tone?: keyof typeof toneClass;
  /**
   * Accessible name. With a label the icon is an image (role="img"); without
   * one it is decorative and hidden from assistive technology. Label icons
   * that carry meaning on their own (a status with no text next to it).
   */
  label?: string;
  /** Raw SVG children (paths) when no other source is given; drawn in a 24px viewBox unless you pass viewBox. */
  children?: React.ReactNode;
  viewBox?: string;
  ref?: React.Ref<HTMLElement>;
}

/**
 * The universal icon adapter: wraps an icon from any source, sizes it on the
 * type scale, aligns it with text, and makes the decorative-or-meaningful
 * decision explicit.
 */
export function Icon({
  as,
  icon,
  name,
  font,
  src,
  asChild = false,
  size,
  stroke,
  tone = "inherit",
  label,
  className,
  style,
  viewBox,
  children,
  ...props
}: IconProps) {
  const source = as ?? icon;
  const numeric = typeof size === "number";
  const sizing = numeric ? { width: size, height: size, fontSize: size } : undefined;
  const a11y = label
    ? { role: "img", "aria-label": label }
    : { "aria-hidden": true as const };
  const shared = {
    "data-slot": "icon",
    "data-icon": "",
    "data-size": numeric ? String(size) : (size ?? "auto"),
    className: cn(
      // Optical alignment: sits on the text's x-height when inline, centred when a flex child.
      "inline-block shrink-0 align-[-0.125em]",
      // With no size, follow the surrounding text; hosts override this (their selector is more specific).
      size === undefined && "w-[1em] h-[1em]",
      typeof size === "string" && sizeClass[size],
      stroke && strokeClass[stroke],
      toneClass[tone],
      className,
    ),
    style: sizing ? { ...sizing, ...style } : style,
    ...a11y,
    ...props,
  };

  if (src) {
    // An <img> is already an image: its alt is the one name, without a role or aria-label repeating it.
    const { role: _role, "aria-label": _name, ...unnamed } = shared as React.ComponentProps<"img">;
    const imgProps = label ? unnamed : (shared as React.ComponentProps<"img">);
    return <img {...imgProps} src={src} alt={label ?? ""} className={cn(shared.className, "object-contain")} />;
  }
  if (name !== undefined || font) {
    // The glyph sits in its own span sized to the box (100cqmin), not to the font's own CSS: icon
    // fonts set a fixed font-size (Material Symbols: 24px), so a host that sizes the box (a 16px
    // Button slot) would otherwise clip or overflow the glyph.
    return (
      <span
        {...(shared as React.ComponentProps<"span">)}
        translate="no"
        className={cn("inline-flex items-center justify-center overflow-hidden leading-none select-none [container-type:size]", shared.className)}
      >
        <span aria-hidden="true" className={cn(font, "leading-none")} style={{ fontSize: "100cqmin" }}>
          {name}
        </span>
      </span>
    );
  }
  if (asChild) return <Slot {...(shared as React.ComponentProps<typeof Slot>)}>{children}</Slot>;
  if (React.isValidElement(source)) {
    return <Slot {...(shared as React.ComponentProps<typeof Slot>)}>{source}</Slot>;
  }
  if (source) {
    const Component = source as React.ElementType;
    return <Component focusable="false" {...shared} />;
  }
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={viewBox ?? "0 0 24 24"}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      focusable="false"
      {...(shared as unknown as React.ComponentProps<"svg">)}
    >
      {children}
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Icon-only controls: a missing name is the most common a11y bug.     */
/* ------------------------------------------------------------------ */

const warned = new Set<string>();

/** True when this React subtree renders readable text (ignores aria-hidden and icon parts). */
export function hasReadableText(node: React.ReactNode): boolean {
  if (node === null || node === undefined || typeof node === "boolean") return false;
  if (typeof node === "string") return node.trim().length > 0;
  if (typeof node === "number" || typeof node === "bigint") return true;
  if (Array.isArray(node)) return node.some(hasReadableText);
  if (React.isValidElement(node)) {
    const props = node.props as Record<string, unknown>;
    if (props["aria-hidden"] === true || props["aria-hidden"] === "true") return false;
    if (node.type === Icon) return typeof props.label === "string" && props.label.length > 0;
    if (typeof props["aria-label"] === "string" && props["aria-label"]) return true;
    return hasReadableText(props.children as React.ReactNode);
  }
  return false;
}

/**
 * Development-only warning for icon-only controls with no accessible name.
 * Call it during render: it needs no hooks, so server components can use it.
 */
export function warnIfUnnamed(component: string, props: { children?: React.ReactNode; "aria-label"?: string; "aria-labelledby"?: string; title?: string }): void {
  // Read NODE_ENV without assuming Node types: bundlers inline it, and it is simply absent elsewhere.
  const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.NODE_ENV;
  if (env === undefined || env === "production") return;
  if (props["aria-label"] || props["aria-labelledby"] || props.title) return;
  if (hasReadableText(props.children)) return;
  const message = `[kairos] ${component} is icon-only and has no accessible name. Add aria-label="…" (or visually hidden text) so screen readers can say what it does.`;
  if (warned.has(message)) return;
  warned.add(message);
  console.warn(message);
}
