/**
 * Shared class recipes for floating surfaces, so every popover-like
 * component enters, exits and sits on the z-scale the same way.
 */

/** Enter from the side of the anchor: Radix sets data-side on the content. */
export const anchoredMotion = [
  "data-[state=open]:animate-enter-popover data-[state=closed]:animate-exit-popover",
  "data-[side=bottom]:[--kairos-from-y:-1] data-[side=top]:[--kairos-from-y:1]",
  "data-[side=left]:[--kairos-from-x:1] data-[side=left]:[--kairos-from-y:0]",
  "data-[side=right]:[--kairos-from-x:-1] data-[side=right]:[--kairos-from-y:0]",
].join(" ");

export const popoverSurface = [
  "z-50 rounded-lg border border-border bg-popover text-popover-foreground shadow-md outline-none",
  "origin-(--radix-popper-transform-origin)",
].join(" ");

/** Rows inside menus and listboxes. */
export const menuItem = [
  "relative flex cursor-default items-center gap-2 rounded-sm px-2 py-1.5 text-body-sm outline-none select-none",
  "data-highlighted:bg-accent data-highlighted:text-accent-foreground",
  "data-disabled:pointer-events-none data-disabled:opacity-50",
  "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
].join(" ");
