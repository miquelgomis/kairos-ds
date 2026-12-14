import * as React from "react";
import { cn } from "../lib/cn.ts";
import { Slot } from "../lib/slot.tsx";

export interface EmptyStateProps extends React.ComponentProps<"div"> {
  /** "framed" draws a dashed border around it; "plain" sits inside an existing surface. */
  variant?: "framed" | "plain";
}

/**
 * What a person sees where content will be: why it is empty and the one thing
 * to do next. Says what happened plainly; no illustrations of robots.
 */
export function EmptyState({ variant = "framed", className, ...props }: EmptyStateProps) {
  return (
    <div
      data-slot="empty-state"
      data-variant={variant}
      className={cn(
        "flex flex-col items-center justify-center gap-4 px-6 py-12 text-center text-balance",
        variant === "framed" && "rounded-2xl border-2 border-dashed border-border",
        className,
      )}
      {...props}
    />
  );
}

export function EmptyStateMedia({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="empty-state-media"
      aria-hidden="true"
      className={cn(
        "grid size-12 place-content-center overflow-hidden rounded-2xl bg-raised text-foreground animate-snap-in",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-6 [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-6 [&_[data-icon]]:text-[1.5rem] [&>img]:size-full [&>img]:object-cover",
        className,
      )}
      {...props}
    />
  );
}

export function EmptyStateHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="empty-state-header" className={cn("grid max-w-sm gap-1.5", className)} {...props} />;
}

export interface EmptyStateTitleProps extends React.ComponentProps<"h3"> {
  /** Render your own heading level with `asChild`. Default h3. */
  asChild?: boolean;
}

/** A plain statement in the display face: "No runs yet." */
export function EmptyStateTitle({ asChild = false, className, ...props }: EmptyStateTitleProps) {
  const Comp = asChild ? Slot : "h3";
  return <Comp data-slot="empty-state-title" className={cn("font-display text-heading-3 text-balance text-foreground", className)} {...props} />;
}

export function EmptyStateDescription({ className, ...props }: React.ComponentProps<"p">) {
  return <p data-slot="empty-state-description" className={cn("text-body-sm text-pretty text-muted-foreground", className)} {...props} />;
}

export function EmptyStateActions({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="empty-state-actions" className={cn("flex flex-wrap items-center justify-center gap-2", className)} {...props} />;
}
