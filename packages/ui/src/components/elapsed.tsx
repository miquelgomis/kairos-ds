"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { describeDuration, formatDuration, formatTimecode, isoDuration } from "../lib/time.ts";

function useNow(active: boolean, interval: number) {
  const [now, setNow] = React.useState(() => Date.now());
  React.useEffect(() => {
    if (!active) return;
    const tick = () => setNow(Date.now());
    // Catch up straight away when it starts running again, then tick.
    const first = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, interval);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, [active, interval]);
  return now;
}

export interface ElapsedProps extends Omit<React.ComponentProps<"time">, "children"> {
  /** When the interval started (Date or epoch ms). */
  since: Date | number;
  /** When it ended. Omit while it is still running: the value ticks. */
  until?: Date | number;
  /** "duration" reads "38 s"; "timecode" reads "T+00:38.0". */
  format?: "duration" | "timecode";
}

/**
 * A live duration. It ticks visually but is never announced while ticking:
 * screen readers get the spoken value when they reach it.
 */
export function Elapsed({ since, until, format = "duration", className, ...props }: ElapsedProps) {
  const start = typeof since === "number" ? since : since.getTime();
  const end = until === undefined ? undefined : typeof until === "number" ? until : until.getTime();
  const now = useNow(end === undefined, format === "timecode" ? 100 : 1000);
  const ms = (end ?? now) - start;
  return (
    <time
      data-slot="elapsed"
      data-running={end === undefined || undefined}
      dateTime={isoDuration(ms)}
      aria-label={describeDuration(ms)}
      suppressHydrationWarning
      className={cn("font-mono text-caption tabular-nums text-muted-foreground slashed-zero", className)}
      {...props}
    >
      {format === "timecode" ? formatTimecode(ms) : formatDuration(ms)}
    </time>
  );
}
