"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { describeDuration, formatDuration, formatTimecode, isoDuration } from "../lib/time.ts";

const noopSubscribe = () => () => {};

/**
 * The clock, re-read every `interval` while `active`. Null on the server and in the hydrating
 * render: Next.js (cacheComponents) cannot prerender a Client Component that reads the clock
 * while it renders, and the server's instant would not match the browser's anyway.
 */
function useNow(active: boolean, interval: number): number | null {
  const captured = React.useRef<number | null>(null);
  const hydratedNow = React.useSyncExternalStore(noopSubscribe, () => (captured.current ??= Date.now()), () => null);
  const [tickNow, setNow] = React.useState<number | null>(null);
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
  return tickNow ?? hydratedNow;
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
  // A running interval reads 0 until the clock is known after hydration.
  const ms = (end ?? now ?? start) - start;
  // An invalid date (new Date("x"), NaN) has no duration to show: a dash, never "NaN h NaN min".
  if (!Number.isFinite(ms)) {
    return (
      <time
        data-slot="elapsed"
        data-invalid=""
        suppressHydrationWarning
        className={cn("font-mono text-caption tabular-nums text-muted-foreground slashed-zero", className)}
        {...props}
      >
        –
      </time>
    );
  }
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
