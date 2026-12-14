import * as React from "react";
import { cn } from "../lib/cn.ts";
import { StatusGlyph, type ActivityStatus } from "../lib/status.tsx";

/** An agent's plan: an ordered list whose items change state as work moves. */
export function StepList({ className, ...props }: React.ComponentProps<"ol">) {
  return <ol data-slot="step-list" className={cn("grid", className)} {...props} />;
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
        "group/step relative grid grid-cols-[1rem_1fr] gap-x-3 pb-3 last:pb-0",
        // the rail between glyphs
        "before:absolute before:top-5 before:bottom-0.5 before:left-[calc(0.5rem-0.5px)] before:w-px before:bg-border last:before:hidden",
        "data-[status=success]:before:bg-foreground/30",
        className,
      )}
      {...props}
    >
      <StatusGlyph status={status} className="mt-0.5" />
      <div className={cn("grid gap-0.5", status === "pending" && "text-muted-foreground", status === "cancelled" && "text-muted-foreground line-through")}>
        {children}
      </div>
    </li>
  );
}

export function StepTitle({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="step-title" className={cn("text-body-sm", className)} {...props} />;
}

export function StepDescription({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="step-description" className={cn("text-body-sm text-muted-foreground", className)} {...props} />;
}
