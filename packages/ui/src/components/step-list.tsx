import * as React from "react";
import { cn } from "../lib/cn.ts";
import { iconHostSm } from "./icon.tsx";
import { StatusGlyph, type ActivityStatus } from "../lib/status.tsx";

/** An agent's plan: an ordered list whose items change state as work moves. */
export function StepList({ className, ...props }: React.ComponentProps<"ol">) {
  return <ol data-slot="step-list" className={cn("grid stagger", className)} {...props} />;
}

export interface StepProps extends React.ComponentProps<"li"> {
  status: ActivityStatus;
}

export function Step({ status, className, children, ...props }: StepProps) {
  const active = status === "running" || status === "waiting";
  return (
    <li
      data-slot="step"
      data-status={status}
      aria-current={active ? "step" : undefined}
      className={cn(
        "group/step relative grid grid-cols-[1rem_1fr] gap-x-3 pb-3 last:pb-0 animate-stream",
        // the rail between glyphs: a 2px rounded track that is drawn solid once the step is done
        "before:absolute before:top-5 before:bottom-0.5 before:left-[calc(0.5rem-1px)] before:w-0.5 before:origin-top before:rounded-full before:bg-border last:before:hidden rtl:before:right-[calc(0.5rem-1px)] rtl:before:left-auto",
        "data-[status=success]:before:bg-success/60 data-[status=success]:before:animate-draw-y",
        "data-[status=running]:before:bg-[repeating-linear-gradient(to_bottom,var(--rule)_0_2px,transparent_2px_5px)]",
        className,
      )}
      {...props}
    >
      <StatusGlyph status={status} className="mt-0.5" />
      <div
        className={cn(
          "grid gap-0.5 transition-colors motion-hover",
          active && "[&>[data-slot=step-title]]:font-semibold",
          status === "pending" && "text-muted-foreground",
          status === "cancelled" && "text-muted-foreground line-through decoration-rule",
        )}
      >
        {children}
      </div>
    </li>
  );
}

export function StepTitle({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="step-title" className={cn("text-body-sm [&:has(>svg,>[data-icon])]:flex [&:has(>svg,>[data-icon])]:items-center [&:has(>svg,>[data-icon])]:gap-1.5", iconHostSm, className)} {...props} />;
}

export function StepDescription({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="step-description" className={cn("text-body-sm text-muted-foreground", className)} {...props} />;
}
