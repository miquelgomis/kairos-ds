"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { isValidDate } from "../lib/format.ts";
import { ClockIcon } from "../lib/icons.tsx";
import { Button } from "./button.tsx";
import { useHydratedNow } from "./relative-time.tsx";

export interface CountdownHoldLabels {
  holding: string;
  expired: string;
  expiredDetail: string;
  warning: (time: string) => string;
  remaining: (minutes: number, seconds: number) => string;
}

export const defaultCountdownHoldLabels: CountdownHoldLabels = {
  holding: "We'll hold this price for",
  expired: "Your hold has ended",
  expiredDetail: "Prices and availability may have changed. Check again to continue.",
  warning: (t) => `${t} left to complete your booking.`,
  remaining: (m, s) => `${m} ${m === 1 ? "minute" : "minutes"} ${s} ${s === 1 ? "second" : "seconds"}`,
};

export interface CountdownHoldProps extends React.ComponentProps<"div"> {
  /** When the hold ends. */
  expiresAt: Date;
  /** Called once when the time is up. */
  onExpire?: () => void;
  /** Below this many seconds the hold turns to a warning and is announced once. Default 120. */
  warnAt?: number;
  /** "Check price again", shown after expiry. */
  action?: { label: React.ReactNode; onSelect: () => void };
  /** Replace the expired message. */
  expiredContent?: React.ReactNode;
  /** "banner" (a full-width strip, default) or "inline" (a chip beside a total). */
  variant?: "banner" | "inline";
  icon?: React.ReactNode;
  labels?: Partial<CountdownHoldLabels>;
}

function split(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  return { m: Math.floor(total / 60), s: total % 60, total };
}

/**
 * "We'll hold this price for 09:52": a reservation hold in checkout or
 * pending payment. It ticks every second but speaks only twice: when time
 * runs low and when it runs out. After that it says what happened and offers
 * the way back.
 */
export function CountdownHold({
  expiresAt,
  onExpire,
  warnAt = 120,
  action,
  expiredContent,
  variant = "banner",
  icon,
  labels: labelsProp,
  className,
  ...props
}: CountdownHoldProps) {
  const labels = { ...defaultCountdownHoldLabels, ...labelsProp };
  // null until hydrated, so server and client agree; then a tick every second.
  const hydratedNow = useHydratedNow();
  const [tickNow, setNow] = React.useState<number | null>(null);
  const now = hydratedNow === null ? null : Math.max(hydratedNow, tickNow ?? hydratedNow);
  const fired = React.useRef<{ warn: boolean; done: boolean }>({ warn: false, done: false });
  // Keyed on the instant, not the Date object: apps often build a fresh Date from the same timestamp on every render.
  const deadline = expiresAt.valueOf();
  // An Invalid Date (or a non-date) has no countdown: nothing is shown and onExpire never fires.
  const validDeadline = isValidDate(expiresAt);

  React.useEffect(() => {
    fired.current = { warn: false, done: false };
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [deadline]);

  const left = now === null || !validDeadline ? null : split(deadline - now);
  const expired = left !== null && left.total === 0;
  const warning = left !== null && !expired && left.total <= warnAt;
  const clock = left === null ? "--:--" : `${String(left.m).padStart(2, "0")}:${String(left.s).padStart(2, "0")}`;

  React.useEffect(() => {
    if (!left) return;
    if (warning && !fired.current.warn) {
      fired.current.warn = true;
      announce(labels.warning(labels.remaining(left.m, left.s)));
    }
    if (expired && !fired.current.done) {
      fired.current.done = true;
      announce(labels.expired, "assertive");
      onExpire?.();
    }
  });

  const state = expired ? "expired" : warning ? "warning" : "holding";

  if (!validDeadline) return null;

  if (expired) {
    return (
      <div
        data-slot="countdown-hold"
        data-state={state}
        data-variant={variant}
        className={cn(
          "flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-border bg-card px-4 py-3",
          variant === "inline" && "rounded-full py-1.5",
          className,
        )}
        {...props}
      >
        {expiredContent ?? (
          <div className="min-w-0 flex-1">
            <p className="text-label">{labels.expired}</p>
            {variant === "banner" ? <p className="text-body-sm text-muted-foreground">{labels.expiredDetail}</p> : null}
          </div>
        )}
        {action ? (
          <Button size="sm" onClick={action.onSelect}>
            {action.label}
          </Button>
        ) : null}
      </div>
    );
  }

  return (
    <div
      data-slot="countdown-hold"
      data-state={state}
      data-variant={variant}
      className={cn(
        "flex items-center gap-2.5 text-body-sm transition-colors motion-hover",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_[data-icon]]:shrink-0",
        variant === "banner" && "rounded-2xl border border-border bg-raised px-4 py-3",
        variant === "inline" && "inline-flex h-8 rounded-full border border-border px-3",
        warning && "border-transparent bg-warning text-warning-foreground",
        className,
      )}
      {...props}
    >
      <span aria-hidden="true">{icon ?? <ClockIcon />}</span>
      <span>
        {labels.holding}{" "}
        <span role="timer" aria-label={left ? labels.remaining(left.m, left.s) : undefined} className="font-mono font-semibold tabular-nums">
          {clock}
        </span>
      </span>
    </div>
  );
}
