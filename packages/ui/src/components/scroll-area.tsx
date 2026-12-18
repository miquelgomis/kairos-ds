"use client";

import * as React from "react";
import { ScrollArea as ScrollAreaPrimitive } from "radix-ui";
import { cn } from "../lib/cn.ts";

/** Focus ring for a scroll container: drawn inside, so an overflow parent never clips it. */
export const scrollRegionFocus = "outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-ring";

/** The name of the scrolled content itself (a direct child's caption, label or labelledby), never of a control deep inside. */
function regionName(el: HTMLElement): string {
  const child = el.firstElementChild as HTMLElement | null;
  const labelledBy = child?.getAttribute("aria-labelledby");
  const text =
    child?.querySelector(":scope > caption")?.textContent ||
    child?.getAttribute("aria-label") ||
    (labelledBy ? labelledBy.split(/\s+/).map((id) => el.ownerDocument.getElementById(id)?.textContent ?? "").join(" ") : "");
  return text.trim().replace(/\s+/g, " ").slice(0, 80) || "Scrollable content";
}

export interface ScrollRegionOptions {
  /** Accessible name of the region. Default: the caption or first aria-label inside, else "Scrollable content". */
  label?: string;
  /** Which overflow counts. Default "both". */
  axis?: "x" | "y" | "both";
  /** Turn the behaviour off (the element is never made focusable). Default true. */
  enabled?: boolean;
}

export interface ScrollRegionProps {
  tabIndex?: number;
  role?: "region";
  "aria-label"?: string;
  "data-overflowing"?: "";
}

/**
 * Keyboard access for a native overflow container (WCAG 2.1.1). While the element
 * actually overflows it becomes a named, focusable region (tabIndex 0, role region,
 * aria-label), so keyboard users can scroll it with the arrow keys. When everything
 * fits it is a plain box again: no stray tab stop. Spread the result on the element.
 */
export function useScrollRegion(ref: React.RefObject<HTMLElement | null>, options: ScrollRegionOptions = {}): ScrollRegionProps {
  const { label, axis = "both", enabled = true } = options;
  const [state, setState] = React.useState<{ overflowing: boolean; name: string }>({ overflowing: false, name: "" });
  React.useEffect(() => {
    const el = ref.current;
    if (!el || !enabled) {
      setState((s) => (s.overflowing ? { overflowing: false, name: "" } : s));
      return;
    }
    const read = () => {
      const x = el.scrollWidth - el.clientWidth > 1;
      const y = el.scrollHeight - el.clientHeight > 1;
      const overflowing = axis === "x" ? x : axis === "y" ? y : x || y;
      const name = overflowing ? (label ?? regionName(el)) : "";
      setState((s) => (s.overflowing === overflowing && s.name === name ? s : { overflowing, name }));
    };
    read();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(read);
    ro.observe(el);
    for (const child of Array.from(el.children)) ro.observe(child);
    return () => ro.disconnect();
  }, [ref, axis, enabled, label]);
  return state.overflowing ? { tabIndex: 0, role: "region", "aria-label": state.name, "data-overflowing": "" } : {};
}

export interface ScrollAreaProps extends React.ComponentProps<typeof ScrollAreaPrimitive.Root> {
  /** Which scrollbars to render. Default "vertical". */
  orientation?: "vertical" | "horizontal" | "both";
  /** Props for the scrolling viewport, e.g. a ref to scroll it programmatically. */
  viewportProps?: React.ComponentProps<typeof ScrollAreaPrimitive.Viewport>;
}

/**
 * A scroll container with thin, quiet scrollbars that keep native scrolling.
 * While its content overflows, the viewport is a named, focusable region so
 * keyboard users can scroll it with arrow keys; when everything fits it is no tab stop.
 */
export function ScrollArea({ orientation = "vertical", viewportProps, className, children, ...props }: ScrollAreaProps) {
  const { className: viewportClassName, ref: viewportRef, ...viewport } = viewportProps ?? {};
  const innerRef = React.useRef<HTMLDivElement | null>(null);
  const setRef = React.useCallback(
    (node: HTMLDivElement | null) => {
      innerRef.current = node;
      if (typeof viewportRef === "function") viewportRef(node);
      else if (viewportRef) viewportRef.current = node;
    },
    [viewportRef],
  );
  const region = useScrollRegion(innerRef, {
    label: viewport["aria-label"],
    axis: orientation === "horizontal" ? "x" : orientation === "vertical" ? "y" : "both",
  });
  return (
    <ScrollAreaPrimitive.Root data-slot="scroll-area" className={cn("relative overflow-hidden", className)} {...props}>
      <ScrollAreaPrimitive.Viewport
        data-slot="scroll-area-viewport"
        ref={setRef}
        {...region}
        className={cn(
          "size-full rounded-[inherit] outline-none",
          "focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-ring",
          viewportClassName,
        )}
        {...viewport}
      >
        {children}
      </ScrollAreaPrimitive.Viewport>
      {orientation !== "horizontal" ? <ScrollBar orientation="vertical" /> : null}
      {orientation !== "vertical" ? <ScrollBar orientation="horizontal" /> : null}
      <ScrollAreaPrimitive.Corner data-slot="scroll-area-corner" />
    </ScrollAreaPrimitive.Root>
  );
}

export function ScrollBar({ orientation = "vertical", className, ...props }: React.ComponentProps<typeof ScrollAreaPrimitive.Scrollbar>) {
  return (
    <ScrollAreaPrimitive.Scrollbar
      data-slot="scroll-area-scrollbar"
      orientation={orientation}
      className={cn(
        "flex touch-none p-px select-none transition-colors motion-hover",
        orientation === "vertical" && "h-full w-2.5 border-l border-l-transparent",
        orientation === "horizontal" && "h-2.5 flex-col border-t border-t-transparent",
        className,
      )}
      {...props}
    >
      <ScrollAreaPrimitive.Thumb
        data-slot="scroll-area-thumb"
        className="relative flex-1 rounded-full bg-foreground/25 transition-colors motion-hover hover:bg-foreground/45 active:bg-foreground/60"
      />
    </ScrollAreaPrimitive.Scrollbar>
  );
}
