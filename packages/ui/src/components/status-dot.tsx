import * as React from "react";
import { cn } from "../lib/cn.ts";

export type PresenceStatus = "online" | "away" | "busy" | "offline";
export type ServiceStatus = "operational" | "degraded" | "down" | "maintenance";
export type DotStatus = PresenceStatus | ServiceStatus;

/** Default words for each status. Override with `label`. */
export const statusDotLabel: Record<DotStatus, string> = {
  online: "Online",
  away: "Away",
  busy: "Busy",
  offline: "Offline",
  operational: "Operational",
  degraded: "Degraded",
  down: "Down",
  maintenance: "Maintenance",
};

/*
 * Shape first, colour second, so the status reads without colour:
 * online / operational  a filled dot
 * away / degraded       a half-filled dot
 * busy / down           a dot with a bar through it
 * offline               an empty ring
 * maintenance           a ring with a dot in it
 */
const tone: Record<DotStatus, string> = {
  online: "text-success",
  operational: "text-success",
  away: "text-warning",
  degraded: "text-warning",
  busy: "text-destructive",
  down: "text-destructive",
  offline: "text-muted-foreground",
  maintenance: "text-info",
};

function Glyph({ status }: { status: DotStatus }) {
  switch (status) {
    case "away":
    case "degraded":
      return (
        <>
          <circle cx="5" cy="5" r="4" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <path d="M5 1a4 4 0 0 1 0 8z" fill="currentColor" />
        </>
      );
    case "busy":
    case "down":
      return (
        <>
          <circle cx="5" cy="5" r="4.5" fill="currentColor" />
          <path d="M2.75 5h4.5" className="stroke-background" strokeWidth="1.5" strokeLinecap="round" />
        </>
      );
    case "offline":
      return <circle cx="5" cy="5" r="3.75" fill="none" stroke="currentColor" strokeWidth="1.5" />;
    case "maintenance":
      return (
        <>
          <circle cx="5" cy="5" r="3.75" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="5" cy="5" r="1.5" fill="currentColor" />
        </>
      );
    default:
      return <circle cx="5" cy="5" r="4.5" fill="currentColor" />;
  }
}

const dotSize = { sm: "size-2", md: "size-2.5", lg: "size-3" } as const;

export interface StatusDotProps extends React.ComponentProps<"span"> {
  status: DotStatus;
  /** Visible text. Default the status word; pass false to hide it (the dot is then labelled for screen readers). */
  label?: React.ReactNode | false;
  size?: keyof typeof dotSize;
}

/** A presence or service status as a shaped dot with its word: online, away, busy, offline; operational, degraded, down. */
export function StatusDot({ status, label, size = "md", className, ...props }: StatusDotProps) {
  const word = statusDotLabel[status];
  const hideText = label === false;
  return (
    <span
      data-slot="status-dot"
      data-status={status}
      className={cn("inline-flex items-center gap-1.5 text-body-sm text-foreground", className)}
      {...props}
    >
      <svg
        viewBox="0 0 10 10"
        data-slot="status-dot-mark"
        className={cn("shrink-0", dotSize[size], tone[status])}
        {...(hideText ? { role: "img", "aria-label": word } : { "aria-hidden": true })}
      >
        <Glyph status={status} />
      </svg>
      {hideText ? null : <span data-slot="status-dot-label">{label ?? word}</span>}
    </span>
  );
}

export interface PresenceProps extends React.ComponentProps<"span"> {
  status: PresenceStatus;
  /** Override the spoken word. */
  label?: string;
  /** Corner of the avatar. Default "bottom-end". */
  placement?: "bottom-end" | "top-end";
  /** The avatar. */
  children: React.ReactNode;
}

/**
 * Presence on an avatar: the status dot in a corner, cut out from the avatar
 * by a ring of the canvas colour. No pulse: presence is a state, not an event.
 */
export function Presence({ status, label, placement = "bottom-end", className, children, ...props }: PresenceProps) {
  return (
    <span data-slot="presence" data-status={status} className={cn("relative inline-flex shrink-0", className)} {...props}>
      {children}
      <span
        data-slot="presence-dot"
        role="img"
        aria-label={label ?? statusDotLabel[status]}
        className={cn(
          "absolute end-0 grid size-[32%] min-h-2.5 min-w-2.5 max-h-3.5 max-w-3.5 place-items-center rounded-full bg-background ring-2 ring-background",
          placement === "bottom-end" ? "bottom-0" : "top-0",
          tone[status],
        )}
      >
        <svg viewBox="0 0 10 10" aria-hidden="true" className="size-full">
          <Glyph status={status} />
        </svg>
      </span>
    </span>
  );
}
