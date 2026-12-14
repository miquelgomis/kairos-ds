import * as React from "react";
import { cn } from "../lib/cn.ts";

export interface SpinnerProps extends React.ComponentProps<"span"> {
  /** Spoken to assistive tech. Say what is loading: "Loading runs". Pass "" if nearby text already says it. */
  label?: string;
  size?: "sm" | "md" | "lg";
}

/**
 * A small arc that turns while something brief happens. It exists for
 * completeness: when you know the elapsed time or the amount of work, show
 * Elapsed or Progress instead. Under reduced motion it holds still.
 */
export function Spinner({ label = "Loading", size = "md", className, ...props }: SpinnerProps) {
  return (
    <span
      data-slot="spinner"
      data-size={size}
      role={label ? "status" : undefined}
      className={cn(
        "relative inline-grid shrink-0 place-content-center text-muted-foreground",
        size === "sm" && "size-3",
        size === "md" && "size-4",
        size === "lg" && "size-6",
        className,
      )}
      {...props}
    >
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" className="size-full" aria-hidden="true">
        <circle cx="8" cy="8" r="6" className="opacity-25" />
        <path d="M8 2a6 6 0 0 1 6 6" className="origin-center animate-spin [transform-box:view-box]" />
      </svg>
      {label ? <span className="sr-only">{label}</span> : null}
    </span>
  );
}
