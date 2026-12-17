"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { Slot } from "../lib/slot.tsx";
import { HEADER_HEIGHT_VAR } from "../lib/sticky.ts";
import { spaceValue, stickyTop, type Space, type StickyOffset } from "./box.tsx";

export { HEADER_HEIGHT_VAR };

export interface StickyProps extends React.ComponentProps<"div"> {
  /** Render another element: "aside", "nav", "header"… Default "div". */
  as?: React.ElementType;
  /** Merge onto the single child instead of rendering a wrapper. */
  asChild?: boolean;
  /** The edge it sticks to. Default "top". */
  side?: "top" | "bottom";
  /** Distance from the top edge (side="top"): a spacing step or any CSS length. Default 0. */
  top?: Space;
  /** Distance from the bottom edge (side="bottom"). Default 0. */
  bottom?: Space;
  /**
   * "header" adds the height of a sticky SiteHeader or AppShell header
   * (--kairos-header-height) to `top`, so the element sits under it and moves
   * up when the header hides on scroll. "none" ignores it. Default "header".
   */
  offset?: StickyOffset;
  /**
   * The scroll element it sticks inside, when the browser cannot find it
   * (stuck detection only: CSS stickiness always follows the nearest scroll container).
   */
  scrollContainer?: React.RefObject<HTMLElement | null>;
  /** Called when it starts or stops being stuck. */
  onStuckChange?: (stuck: boolean) => void;
}

function scrollParent(el: HTMLElement): HTMLElement | null {
  let node = el.parentElement;
  while (node && node !== document.body && node !== document.documentElement) {
    const { overflowY } = getComputedStyle(node);
    if (overflowY === "auto" || overflowY === "scroll" || overflowY === "overlay") return node;
    node = node.parentElement;
  }
  return null;
}

/**
 * Keeps its content in view while the rest of the page (or a scroll container)
 * moves: a section header, a filter bar, a summary box, a "Buy" bar on a
 * phone. It sits under the sticky site header on its own, and sets
 * data-stuck while it is pinned so styles can change (a shadow, a border).
 * Works in any flow: in a grid or flex row it aligns to the start, so it is
 * only as tall as its content.
 */
export function Sticky({
  as: Tag = "div",
  asChild = false,
  side = "top",
  top = 0,
  bottom = 0,
  offset = "header",
  scrollContainer,
  onStuckChange,
  className,
  style,
  children,
  ref,
  ...props
}: StickyProps) {
  const localRef = React.useRef<HTMLElement | null>(null);
  const sentinelRef = React.useRef<HTMLSpanElement | null>(null);
  const [stuck, setStuck] = React.useState(false);
  const onStuckRef = React.useRef(onStuckChange);
  React.useLayoutEffect(() => {
    onStuckRef.current = onStuckChange;
  });

  const edge = side === "top" ? stickyTop(top, offset) : spaceValue(bottom);

  React.useEffect(() => {
    const el = localRef.current;
    const sentinel = sentinelRef.current;
    if (!el || !sentinel || typeof IntersectionObserver === "undefined") return;
    const root = scrollContainer?.current ?? scrollParent(el);
    // The sentinel sits one pixel beyond the sticking line, inside the element.
    // While the element moves with the page the sentinel stays inside the
    // scroll area; once the element pins, the sentinel crosses the edge.
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        const bounds = entry.rootBounds ?? { top: 0, bottom: window.innerHeight };
        const rect = el.getBoundingClientRect();
        const next =
          side === "top"
            ? !entry.isIntersecting && entry.boundingClientRect.top < bounds.top && rect.bottom > bounds.top
            : !entry.isIntersecting && entry.boundingClientRect.bottom > bounds.bottom && rect.top < bounds.bottom;
        setStuck((prev) => {
          if (prev !== next) onStuckRef.current?.(next);
          return next;
        });
      },
      { root, threshold: [0, 1] },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [side, scrollContainer]);

  const sentinel = (
    <span
      ref={sentinelRef}
      aria-hidden="true"
      data-slot="sticky-sentinel"
      className="pointer-events-none invisible absolute inset-x-0 h-px"
      style={side === "top" ? { top: `calc(-1 * (${edge}) - 1px)` } : { bottom: `calc(-1 * (${edge}) - 1px)` }}
    />
  );

  const sharedProps = {
    "data-slot": "sticky",
    "data-side": side,
    "data-stuck": stuck ? "" : undefined,
    "data-state": stuck ? "stuck" : "static",
    ref: (node: HTMLElement | null) => {
      localRef.current = node;
      if (typeof ref === "function") ref(node as HTMLDivElement);
      else if (ref) (ref as React.RefObject<HTMLElement | null>).current = node;
    },
    className: cn(
      // z-30: under the site header (z-40) and every overlay (dialogs, sheets, popovers: z-50). The --z-sticky token
      // (100) sits above those overlays, so a pinned bar on the page showed through an open dialog.
      "sticky z-30 self-start",
      "transition-[box-shadow,background-color,border-color] motion-hover",
      className,
    ),
    style: { ...(side === "top" ? { top: edge } : { bottom: edge }), ...style },
    ...props,
  };

  if (asChild && React.isValidElement<{ children?: React.ReactNode }>(children)) {
    return (
      <Slot {...sharedProps}>
        {React.cloneElement(children, undefined, sentinel, children.props.children)}
      </Slot>
    );
  }
  return (
    <Tag {...sharedProps}>
      {sentinel}
      {children}
    </Tag>
  );
}
