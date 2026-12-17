/**
 * Shared class recipes, so every surface sits at the same elevation, enters
 * and exits the same way, and every control answers the hand the same way.
 *
 * Elevation follows docs/DESIGN-LANGUAGE.md: flat at rest, printed shadows
 * (a hard pine offset) when something floats.
 *   0  background   the canvas
 *   1  card         + 1px border, flat                     (raisedSurface)
 *   2  popover      + border + 4px printed shadow          (popoverSurface)
 *   3  dialog       + border + 6px printed shadow           (overlaySurface)
 */

/** Enter from the side of the anchor: Radix sets data-side on the content. */
export const anchoredMotion = [
  "data-[state=open]:animate-enter-popover data-[state=closed]:animate-exit-popover",
  "data-[side=bottom]:[--kairos-from-y:-1] data-[side=top]:[--kairos-from-y:1]",
  "data-[side=left]:[--kairos-from-x:1] data-[side=left]:[--kairos-from-y:0]",
  "data-[side=right]:[--kairos-from-x:-1] data-[side=right]:[--kairos-from-y:0]",
].join(" ");

/** Elevation 2: menus, popovers, selects, hover cards. */
export const popoverSurface = [
  "z-popover rounded-xl border border-border bg-popover text-popover-foreground shadow-md outline-none",
  "origin-(--radix-popper-transform-origin)",
].join(" ");

/** Elevation 1: cards, panels, framed figures. */
export const raisedSurface = "rounded-2xl border border-border bg-card text-card-foreground";

/** Elevation 3: dialogs, sheets, drawers. Position it yourself; never with translate. */
export const overlaySurface = "rounded-3xl border border-border bg-popover text-popover-foreground shadow-lg outline-none";

/** A recessed well inside a surface: code, payloads, previews. */
export const wellSurface = "rounded-lg border border-border bg-background";

/** Rows inside menus and listboxes: rounded rows whose fill eases in under the pointer or the keyboard. */
export const menuItem = [
  "relative flex cursor-default items-center gap-2 rounded-md px-2.5 py-1.5 text-body-sm outline-none select-none",
  "transition-colors motion-hover",
  "data-highlighted:bg-accent data-highlighted:text-accent-foreground",
  // forced colours flatten the accent fill to Canvas: use the system highlight instead
  "forced-colors:data-highlighted:forced-color-adjust-none forced-colors:data-highlighted:bg-[Highlight] forced-colors:data-highlighted:text-[HighlightText]",
  "data-disabled:pointer-events-none data-disabled:opacity-50",
  "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  "[&_[data-icon]]:pointer-events-none [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-4",
].join(" ");

/** Pressable controls: hover colour, a press dip and a spring back. Pair with focusRing. */
export const pressable = "pressable";

/** The focus indicator: 2px ring, 2px gap, locks on as it appears. */
export const focusRing = "focus-ring";
