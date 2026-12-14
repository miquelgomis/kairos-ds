/**
 * One status vocabulary for everything an agent does. Shape and text carry
 * the meaning; colour only reinforces it.
 */
import * as React from "react";
import { cn } from "./cn.ts";

export type ActivityStatus = "pending" | "running" | "success" | "error" | "cancelled" | "waiting";

export const statusLabel: Record<ActivityStatus, string> = {
  pending: "Pending",
  running: "Running",
  success: "Done",
  error: "Failed",
  cancelled: "Cancelled",
  waiting: "Waiting for you",
};

export interface StatusGlyphProps extends React.ComponentProps<"span"> {
  status: ActivityStatus;
  /** Text for assistive tech. Defaults to the status label; pass "" when nearby text already says it. */
  label?: string;
}

/** A 16px glyph per status. Running and waiting animate only when motion is allowed. */
export function StatusGlyph({ status, label, className, ...props }: StatusGlyphProps) {
  const text = label ?? statusLabel[status];
  return (
    <span
      data-slot="status-glyph"
      data-status={status}
      className={cn("relative inline-grid size-4 shrink-0 place-content-center", className)}
      {...props}
    >
      <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {status === "pending" ? <circle cx="8" cy="8" r="3.25" className="text-muted-foreground" /> : null}
        {status === "running" ? (
          <>
            <circle cx="8" cy="8" r="5.5" className="text-border" />
            <path d="M8 2.5a5.5 5.5 0 0 1 5.5 5.5" className="origin-center animate-spin text-ai [transform-box:view-box]" />
          </>
        ) : null}
        {status === "success" ? <path d="M4 8.5l2.75 2.75L12 5.5" className="text-success" /> : null}
        {status === "error" ? <path d="M5 5l6 6M11 5l-6 6" className="text-destructive" /> : null}
        {status === "cancelled" ? <path d="M4.5 8h7" className="text-muted-foreground" /> : null}
        {status === "waiting" ? <circle cx="8" cy="8" r="3.5" fill="currentColor" stroke="none" className="text-primary" /> : null}
      </svg>
      {status === "waiting" ? (
        <span aria-hidden="true" className="absolute inset-0.5 rounded-full bg-primary/40 animate-ping" />
      ) : null}
      {text ? <span className="sr-only">{text}</span> : null}
    </span>
  );
}
