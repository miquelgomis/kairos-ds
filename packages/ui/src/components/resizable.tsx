"use client";

import * as React from "react";
import { Group, Panel, Separator } from "react-resizable-panels";
import { cn } from "../lib/cn.ts";

/**
 * A row or column of panels people can resize by dragging or with the arrow keys.
 * It fills its parent. A vertical group needs a height to split, so it keeps at least
 * 12rem when the parent has none (panels would otherwise collapse to nothing);
 * set a height on the parent, or `className="min-h-0"`, to change it.
 */
export function ResizablePanelGroup({ className, orientation = "horizontal", ...props }: React.ComponentProps<typeof Group>) {
  return (
    <Group
      data-slot="resizable-panel-group"
      data-orientation={orientation}
      orientation={orientation}
      className={cn("flex size-full data-[orientation=vertical]:min-h-48 data-[orientation=vertical]:flex-col", className)}
      {...props}
    />
  );
}

export function ResizablePanel({ className, ...props }: React.ComponentProps<typeof Panel>) {
  return <Panel data-slot="resizable-panel" className={cn("min-w-0", className)} {...props} />;
}

export interface ResizableHandleProps extends React.ComponentProps<typeof Separator> {
  /** Draw a visible grip in the middle of the rule. */
  withHandle?: boolean;
}

/**
 * The rule between two panels. It is a focusable separator: arrow keys
 * move it, Home and End jump to the limits, double-click restores the default.
 */
export function ResizableHandle({ withHandle = false, className, ...props }: ResizableHandleProps) {
  return (
    <Separator
      data-slot="resizable-handle"
      className={cn(
        "group/handle relative flex w-px shrink-0 items-center justify-center bg-border outline-none",
        "transition-colors motion-hover",
        // a wider invisible hit area than the 1px rule
        "after:absolute after:inset-y-0 after:left-1/2 after:w-2 after:-translate-x-1/2",
        "data-[separator=hover]:bg-foreground/40 data-[separator=active]:bg-foreground",
        "focus-visible:bg-ring data-[separator=focus]:bg-ring",
        // vertical groups put a horizontal rule between rows
        "aria-[orientation=horizontal]:h-px aria-[orientation=horizontal]:w-full",
        "aria-[orientation=horizontal]:after:inset-x-0 aria-[orientation=horizontal]:after:inset-y-auto aria-[orientation=horizontal]:after:left-0 aria-[orientation=horizontal]:after:h-2 aria-[orientation=horizontal]:after:w-full aria-[orientation=horizontal]:after:translate-x-0 aria-[orientation=horizontal]:after:-translate-y-1/2",
        className,
      )}
      {...props}
    >
      {withHandle ? (
        <span
          data-slot="resizable-grip"
          aria-hidden="true"
          className={cn(
            "z-10 flex h-8 w-4 items-center justify-center rounded-full border border-border bg-card text-muted-foreground shadow-xs transition-[border-color,color,scale] motion-hover",
            "group-aria-[orientation=horizontal]/handle:h-4 group-aria-[orientation=horizontal]/handle:w-8",
            "group-data-[separator=hover]/handle:text-foreground group-data-[separator=active]/handle:scale-110",
            "group-data-[separator=active]/handle:border-foreground group-data-[separator=active]/handle:text-foreground",
            "group-data-[separator=focus]/handle:border-ring",
          )}
        >
          <svg viewBox="0 0 6 12" className="h-3 w-1.5 fill-current group-aria-[orientation=horizontal]/handle:rotate-90" aria-hidden="true">
            <circle cx="1.5" cy="2" r="0.9" />
            <circle cx="4.5" cy="2" r="0.9" />
            <circle cx="1.5" cy="6" r="0.9" />
            <circle cx="4.5" cy="6" r="0.9" />
            <circle cx="1.5" cy="10" r="0.9" />
            <circle cx="4.5" cy="10" r="0.9" />
          </svg>
        </span>
      ) : null}
    </Separator>
  );
}
