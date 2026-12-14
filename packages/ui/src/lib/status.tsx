/**
 * One status vocabulary for everything an agent does. Shape and text carry
 * the meaning; colour only reinforces it.
 *
 * The glyphs are drawn as a small chronometer: pending is an empty dial,
 * running is a dial whose hand ticks round (twelve steps, never a spinner),
 * done writes its check, failed writes its cross, and waiting is the one
 * pink mark (a person must act), which signals three times on arrival and then holds still.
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

/** Text colour per status, for labels that sit next to a glyph. Waiting is the only status that spends pink. */
export const statusTone: Record<ActivityStatus, string> = {
  pending: "text-muted-foreground",
  running: "text-ai",
  success: "text-success",
  error: "text-destructive",
  cancelled: "text-muted-foreground",
  waiting: "text-primary",
};

export interface StatusGlyphProps extends React.ComponentProps<"span"> {
  status: ActivityStatus;
  /** Text for assistive tech. Defaults to the status label; pass "" when nearby text already says it. */
  label?: string;
}

/** Strokes that write themselves on arrival (see `animate-draw-stroke`). */
const written = "animate-draw-stroke [stroke-dasharray:1]";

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
      <svg
        key={status}
        viewBox="0 0 16 16"
        className="size-4 animate-morph"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {status === "pending" ? (
          <circle cx="8" cy="8" r="5" strokeDasharray="1.2 2.73" className="text-muted-foreground" />
        ) : null}
        {status === "running" ? (
          <>
            <circle cx="8" cy="8" r="5.5" className="text-ai/35" />
            <g className="origin-center animate-tick text-ai [transform-box:view-box]">
              <path d="M8 8V3.75" />
            </g>
            <circle cx="8" cy="8" r="1" fill="currentColor" stroke="none" className="text-ai" />
          </>
        ) : null}
        {status === "success" ? <path d="M4 8.5l2.75 2.75L12 5.5" pathLength={1} className={cn("text-success", written)} /> : null}
        {status === "error" ? <path d="M5 5l6 6M11 5l-6 6" pathLength={1} className={cn("text-destructive", written)} /> : null}
        {status === "cancelled" ? <path d="M4.5 8h7" pathLength={1} className={cn("text-muted-foreground", written)} /> : null}
        {status === "waiting" ? (
          <>
            <circle cx="8" cy="8" r="5.5" className="text-primary/40" />
            <circle cx="8" cy="8" r="3" fill="currentColor" stroke="none" className="text-primary" />
          </>
        ) : null}
      </svg>
      {status === "waiting" ? (
        <span aria-hidden="true" className="absolute inset-1 rounded-full bg-primary/50 animate-ping [animation-iteration-count:3]" />
      ) : null}
      {text ? <span className="sr-only">{text}</span> : null}
    </span>
  );
}
