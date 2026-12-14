import * as React from "react";
import { cn } from "../lib/cn.ts";
import { Slot } from "../lib/slot.tsx";

export interface VisuallyHiddenProps extends React.ComponentProps<"span"> {
  /** Merge onto the single child (e.g. a heading that only screen readers need). */
  asChild?: boolean;
  /** Become visible while it, or something inside it, has keyboard focus (skip links). */
  focusable?: boolean;
}

/**
 * Content for screen readers and agents only: labels for icon buttons, a
 * heading that structures a page visually organised by layout, context for a number.
 */
export function VisuallyHidden({ asChild = false, focusable = false, className, ...props }: VisuallyHiddenProps) {
  const Comp = asChild ? Slot : "span";
  return (
    <Comp
      data-slot="visually-hidden"
      className={cn("sr-only", focusable && "focus:not-sr-only focus-within:not-sr-only", className)}
      {...props}
    />
  );
}
