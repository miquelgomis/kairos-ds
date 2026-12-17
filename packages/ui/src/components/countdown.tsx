"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { formatList, formatUnit, getUnitLabel } from "../lib/format.ts";
import { useLocale } from "./locale-provider.tsx";
import { useHydratedNow } from "./relative-time.tsx";

type Unit = "day" | "hour" | "minute" | "second";

export interface CountdownParts {
  total: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

/** Split milliseconds into days, hours, minutes and seconds (never negative, seconds rounded up). */
export function countdownParts(ms: number): CountdownParts {
  // An unreadable time (an invalid target date) counts as nothing left, never NaN.
  const total = Number.isFinite(ms) ? Math.max(0, ms) : 0;
  // Whole seconds rounded up: "00:00:01" lasts until the very end, then it ends.
  let rest = Math.ceil(total / 1000);
  const days = Math.floor(rest / 86400);
  rest -= days * 86400;
  const hours = Math.floor(rest / 3600);
  rest -= hours * 3600;
  const minutes = Math.floor(rest / 60);
  return { total, days, hours, minutes, seconds: rest - minutes * 60 };
}

/** "2 days, 4 hours and 12 minutes" in the locale's words, to the given precision. */
export function describeCountdown(parts: CountdownParts, locale = "en", precision: Unit = "minute"): string {
  const order: Unit[] = ["day", "hour", "minute", "second"];
  const value: Record<Unit, number> = { day: parts.days, hour: parts.hours, minute: parts.minutes, second: parts.seconds };
  const until = order.indexOf(precision);
  const words = order
    .slice(0, until + 1)
    .filter((u) => value[u] > 0)
    .map((u) => formatUnit(value[u], u, locale, { display: "long", maximumFractionDigits: 0 }));
  if (words.length === 0) return formatUnit(0, precision, locale, { display: "long" });
  return formatList(words, locale);
}

export interface CountdownProps extends Omit<React.ComponentProps<"span">, "children"> {
  /** The moment it counts down to. */
  to: Date | number | string;
  /** "blocks": big tabular figures with unit labels. "inline": one line of text. Default "blocks". */
  variant?: "blocks" | "inline";
  /** Smallest unit shown. Default "second". */
  precision?: "minute" | "second";
  /** Hide the days block when it is zero. Default true. */
  hideZeroDays?: boolean;
  /** Called once when it reaches zero. */
  onComplete?: () => void;
  /** Shown (and announced) at zero instead of 00:00:00. Default "Ended". */
  completedLabel?: React.ReactNode;
  /** Label for screen readers, e.g. "Sale ends in". Default "Time left". */
  label?: string;
  /** Override the locale. */
  locale?: string;
}

/**
 * Time remaining to a moment (a sale end, an event start), in the locale's
 * words for screen readers and tabular figures on screen. It stops at zero
 * and shows an end state. No fake resets.
 */
export function Countdown({
  to,
  variant = "blocks",
  precision = "second",
  hideZeroDays = true,
  onComplete,
  completedLabel = "Ended",
  label = "Time left",
  locale: localeProp,
  className,
  ...props
}: CountdownProps) {
  const { locale } = useLocale(localeProp);
  const target = React.useMemo(() => new Date(to).getTime(), [to]);
  // null until hydrated: the server and the client never disagree about "now".
  const hydratedNow = useHydratedNow();
  const [tickNow, setNow] = React.useState<number | null>(null);
  const now = hydratedNow === null ? null : Math.max(hydratedNow, tickNow ?? hydratedNow);
  const done = now !== null && target - now <= 0;
  const completeRef = React.useRef(onComplete);
  React.useLayoutEffect(() => {
    completeRef.current = onComplete;
  });
  const fired = React.useRef(false);

  React.useEffect(() => {
    fired.current = false;
    const step = precision === "second" ? 1000 : 60_000;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const t = Date.now();
      setNow(t);
      if (target - t <= 0) return;
      // Align to the next whole unit so the figures change together.
      timer = setTimeout(tick, ((target - t) % step || step) + 15);
    };
    timer = setTimeout(tick, 0);
    return () => clearTimeout(timer);
  }, [target, precision]);

  React.useEffect(() => {
    if (done && !fired.current) {
      fired.current = true;
      if (typeof completedLabel === "string") announce(completedLabel);
      completeRef.current?.();
    }
  }, [done, completedLabel]);

  const parts = countdownParts(now === null ? 0 : target - now);
  // Round up to the shown precision, so "00:00" only appears at the end.
  const shown = precision === "minute" && parts.seconds > 0 ? countdownParts(parts.total + 60_000 - parts.seconds * 1000) : parts;
  const spoken = now === null || !Number.isFinite(target) ? "" : done ? (typeof completedLabel === "string" ? completedLabel : "Ended") : `${label}: ${describeCountdown(shown, locale, "minute")}`;
  const pad = (n: number) => String(n).padStart(2, "0");

  const units: { unit: Unit; value: number }[] = [
    ...(hideZeroDays && shown.days === 0 ? [] : [{ unit: "day" as const, value: shown.days }]),
    { unit: "hour", value: shown.hours },
    { unit: "minute", value: shown.minutes },
    ...(precision === "second" ? [{ unit: "second" as const, value: shown.seconds }] : []),
  ];

  return (
    // A span, so an inline countdown can sit inside a sentence (<p>).
    <span
      data-slot="countdown"
      data-state={now === null ? "pending" : done ? "ended" : "running"}
      data-variant={variant}
      role="timer"
      aria-live="off"
      aria-atomic="true"
      className={cn(variant === "blocks" ? "inline-flex" : "inline", className)}
      {...props}
    >
      {/* What screen readers get: words, at minute precision, never a ticking second. */}
      <span className="sr-only">{spoken}</span>
      {done ? (
        <span data-slot="countdown-ended" aria-hidden="true" className={cn("animate-snap-in", variant === "blocks" ? "font-display text-heading-3" : "font-medium")}>
          {completedLabel}
        </span>
      ) : variant === "inline" ? (
        <span aria-hidden="true" className="font-mono tabular-nums">
          {units.map((u, i) => (
            <React.Fragment key={u.unit}>
              {i > 0 ? (u.unit === "hour" ? " " : ":") : null}
              {u.unit === "day" ? `${u.value}${getUnitLabel("day", locale, "narrow").trim()}` : now === null ? "--" : pad(u.value)}
            </React.Fragment>
          ))}
        </span>
      ) : (
        <span aria-hidden="true" className="flex items-start gap-1.5 sm:gap-2">
          {units.map((u, i) => (
            <React.Fragment key={u.unit}>
              {i > 0 ? <span className="pt-1.5 font-display text-heading-3 text-muted-foreground sm:pt-2 sm:text-heading-2">:</span> : null}
              <span data-slot="countdown-unit" data-unit={u.unit} className="grid min-w-12 justify-items-center gap-1 rounded-xl border border-border bg-card px-2 py-2 sm:min-w-16 sm:px-3">
                <span className="font-display text-heading-3 tabular-nums sm:text-heading-2">{now === null ? "--" : pad(u.value)}</span>
                <span className="text-caption text-muted-foreground">{getUnitLabel(u.unit, locale, "long")}</span>
              </span>
            </React.Fragment>
          ))}
        </span>
      )}
    </span>
  );
}
