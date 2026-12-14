"use client";

import * as React from "react";
import { ScrollArea as ScrollAreaPrimitive } from "radix-ui";
import { cn } from "../lib/cn.ts";

export interface ScrollAreaProps extends React.ComponentProps<typeof ScrollAreaPrimitive.Root> {
  /** Which scrollbars to render. Default "vertical". */
  orientation?: "vertical" | "horizontal" | "both";
  /** Props for the scrolling viewport, e.g. a ref to scroll it programmatically. */
  viewportProps?: React.ComponentProps<typeof ScrollAreaPrimitive.Viewport>;
}

/**
 * A scroll container with thin, quiet scrollbars that keep native scrolling.
 * The viewport is focusable so keyboard users can scroll it with arrow keys.
 */
export function ScrollArea({ orientation = "vertical", viewportProps, className, children, ...props }: ScrollAreaProps) {
  const { className: viewportClassName, ...viewport } = viewportProps ?? {};
  return (
    <ScrollAreaPrimitive.Root data-slot="scroll-area" className={cn("relative overflow-hidden", className)} {...props}>
      <ScrollAreaPrimitive.Viewport
        data-slot="scroll-area-viewport"
        tabIndex={0}
        className={cn(
          "size-full rounded-[inherit] outline-none",
          "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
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
