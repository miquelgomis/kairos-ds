import * as React from "react";
import { cn } from "../lib/cn.ts";

/**
 * A chronicle of things that already happened, each pinned to a time:
 * deploys, edits, approvals. Unlike StepList (a plan that is still moving),
 * a timeline is a record: its items do not change state.
 */
export function Timeline({ className, ...props }: React.ComponentProps<"ol">) {
  return <ol data-slot="timeline" className={cn("grid [--timeline-time:4.5rem]", className)} {...props} />;
}

export interface TimelineItemProps extends React.ComponentProps<"li"> {
  /**
   * Who or what caused the event. "human" is the pink dot: a person decided
   * here. "agent" is the solid ai-green disc. "danger" marks a failure. Default "event".
   */
  tone?: "event" | "agent" | "human" | "danger";
}

export function TimelineItem({ tone = "event", className, ...props }: TimelineItemProps) {
  return (
    <li
      data-slot="timeline-item"
      data-tone={tone}
      className={cn(
        "group/timeline relative grid grid-cols-[var(--timeline-time)_0.75rem_1fr] gap-x-3 pb-5 last:pb-0",
        // the rail, behind the marker column
        "before:absolute before:top-5 before:bottom-1 before:start-[calc(var(--timeline-time)+0.75rem+0.375rem-1px)] before:w-0.5 before:rounded-full before:bg-foreground/15 last:before:hidden",
        className,
      )}
      {...props}
    />
  );
}

export type TimelineTimeProps = React.ComponentProps<"time">;

/** The timestamp (width set by --timeline-time on Timeline), in the machine voice: "14:02", "T+00:38.0", "Dec 3". Use dateTime for the exact value. */
export function TimelineTime({ className, ...props }: TimelineTimeProps) {
  return (
    <time
      data-slot="timeline-time"
      className={cn("pt-0.5 text-end font-mono text-caption tabular-nums text-muted-foreground", className)}
      {...props}
    />
  );
}

/**
 * The tick on the rail. Shape changes with tone, so colour is never the only
 * signal. Put an icon inside (any source) and the marker grows into a 24px disc.
 */
export function TimelineMarker({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="timeline-marker"
      aria-hidden="true"
      className={cn(
        // event: a hollow ring; agent: a solid ai disc; human: the solid pink dot; danger: a ring with a core
        "relative z-10 mt-1 grid size-3.5 place-content-center justify-self-center rounded-full border-2 border-foreground/60 bg-background text-foreground",
        "group-data-[tone=agent]/timeline:border-ai group-data-[tone=agent]/timeline:bg-ai group-data-[tone=agent]/timeline:text-ai-foreground",
        "group-data-[tone=human]/timeline:border-primary group-data-[tone=human]/timeline:bg-primary group-data-[tone=human]/timeline:text-primary-foreground",
        "group-data-[tone=danger]/timeline:border-destructive group-data-[tone=danger]/timeline:text-destructive",
        "group-data-[tone=danger]/timeline:not-has-[svg,[data-icon],img]:after:absolute group-data-[tone=danger]/timeline:not-has-[svg,[data-icon],img]:after:inset-[2px] group-data-[tone=danger]/timeline:not-has-[svg,[data-icon],img]:after:rounded-full group-data-[tone=danger]/timeline:not-has-[svg,[data-icon],img]:after:bg-destructive",
        // with an icon: a 24px disc
        "has-[svg,[data-icon],img]:-mt-0.5 has-[svg,[data-icon],img]:size-6 has-[svg,[data-icon],img]:border",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5 [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-3.5 [&_img]:size-full [&_img]:rounded-full [&_img]:object-cover",
        "animate-snap-in",
        className,
      )}
      {...props}
    />
  );
}

export function TimelineContent({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="timeline-content" className={cn("grid min-w-0 gap-0.5", className)} {...props} />;
}

export function TimelineTitle({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="timeline-title" className={cn("text-body-sm font-medium text-foreground", className)} {...props} />;
}

export function TimelineDescription({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="timeline-description" className={cn("text-body-sm text-pretty text-muted-foreground", className)} {...props} />;
}
