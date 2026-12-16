"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { formatDateTime, formatRelativeTime, isValidDate, relativeTimeRefreshInterval } from "../lib/format.ts";
import { useLocale } from "./locale-provider.tsx";

const noopSubscribe = () => () => {};

/**
 * False on the server and during hydration, true after it (and straight away on
 * client-only renders). Use it to gate output that depends on the clock or the
 * browser, so the hydrating render matches the server HTML.
 */
export function useHydrated(): boolean {
  return React.useSyncExternalStore(noopSubscribe, () => true, () => false);
}

/**
 * `Date.now()` captured once the tree has hydrated; `null` on the server and in
 * the hydrating render. Clock-relative text ("3 hours ago") rendered from it
 * never mismatches the prerendered HTML. Pass `fixed` to pin the clock (tests,
 * snapshots, demos); pass `enabled: false` to skip the post-hydration re-render.
 */
export function useHydratedNow(options: { enabled?: boolean; fixed?: Date | number } = {}): number | null {
  const { enabled = true, fixed } = options;
  const pinned = fixed !== undefined;
  // The clock is read in getSnapshot, which only runs on the client after hydration, and
  // kept until `enabled` or `fixed` change, so every render returns the same instant.
  const captured = React.useRef<number | null>(null);
  const now = React.useSyncExternalStore(
    noopSubscribe,
    () => {
      if (pinned || !enabled) return (captured.current = null);
      return (captured.current ??= Date.now());
    },
    () => null,
  );
  return pinned ? new Date(fixed).valueOf() : now;
}

/**
 * A clock for elapsed times and countdowns, re-read every `ms` while `active`.
 * `null` on the server and in the hydrating render, like useHydratedNow: a
 * Client Component that reads the clock while rendering on the server cannot
 * be prerendered (Next.js cacheComponents) and would not match the browser
 * anyway. Pass `initial` to pin it (tests, static renders).
 */
export function useNow(active: boolean, ms = 60_000, initial?: number): number | null {
  const pinned = initial != null;
  const hydratedNow = useHydratedNow({ enabled: !pinned });
  const [tickNow, setNow] = React.useState<number | null>(null);
  React.useEffect(() => {
    if (!active || pinned) return;
    const tick = () => setNow(Date.now());
    // Catch up straight away when it starts ticking again.
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, ms);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [active, ms, pinned]);
  return pinned ? initial : (tickNow ?? hydratedNow);
}

/**
 * The time zone to format absolute dates in, so server HTML and the hydrating
 * render agree: the zone you pass, else LocaleProvider's `timeZone`, else UTC
 * on the server and during hydration and the browser's own zone after it
 * (`undefined`). Spread it into any Intl or lib/format date call that prints
 * an instant (timestamps, "added on", deadlines). Civil dates built from
 * year/month/day in the browser (calendars, pickers) don't need it.
 */
export function useHydrationSafeTimeZone(timeZone?: string): string | undefined {
  const ctx = useLocale();
  const hydrated = useHydrated();
  return timeZone ?? ctx.timeZone ?? (hydrated ? undefined : "UTC");
}

/** The absolute form printed before hydration: deterministic, UTC unless a zone is set. */
export function formatHydrationSafeDate(date: Date | number, locale: string, timeZone?: string): string {
  return formatDateTime(date, locale, { dateStyle: "medium", timeStyle: "short", timeZone: timeZone ?? "UTC" });
}

export interface RelativeTimeProps extends Omit<React.ComponentProps<"time">, "dateTime" | "children"> {
  date: Date | number | string;
  /** "auto" says "yesterday"; "always" says "1 day ago". Default "auto". */
  numeric?: "auto" | "always";
  /** "long" (in 3 days), "short" (in 3 days), "narrow" (in 3d). */
  formatStyle?: "long" | "short" | "narrow";
  /** Keep the text current. Default true: refreshes every second under a minute, then less often. */
  live?: boolean;
  /** Default: the nearest LocaleProvider. */
  locale?: string;
  /** Pin "now" (tests, screenshots). Default: the browser clock after hydration. */
  now?: Date | number;
}

/**
 * "3 minutes ago", "in 2 days", in the locale, inside a <time dateTime>.
 * The exact date is in the title for pointer users and agents read dateTime.
 */
export function RelativeTime({ date, numeric = "auto", formatStyle = "long", live = true, locale: localeProp, now: nowProp, className, title, ...props }: RelativeTimeProps) {
  const ctx = useLocale(localeProp);
  const timeZone = useHydrationSafeTimeZone(ctx.timeZone);
  const when = React.useMemo(() => new Date(date), [date]);
  // An unparsable date or NaN renders an empty <time>, never a RangeError.
  const valid = isValidDate(when);
  const hydratedNow = useHydratedNow({ fixed: nowProp });
  const [tickNow, setNow] = React.useState<number | null>(null);
  const now = nowProp !== undefined ? hydratedNow : (tickNow ?? hydratedNow);

  React.useEffect(() => {
    if (!live || nowProp !== undefined || !valid) return;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const t = Date.now();
      setNow(t);
      timer = setTimeout(tick, relativeTimeRefreshInterval(when, t));
    };
    timer = setTimeout(tick, relativeTimeRefreshInterval(when, Date.now()));
    return () => clearTimeout(timer);
  }, [when, live, nowProp, valid]);

  // Before hydration, print the absolute date (UTC unless a zone is set) so server and client agree.
  const text = !valid ? "" : now === null ? formatHydrationSafeDate(when, ctx.locale, ctx.timeZone) : formatRelativeTime(when, ctx.locale, { now, numeric, style: formatStyle });
  return (
    <time
      data-slot="relative-time"
      dateTime={valid ? when.toISOString() : undefined}
      title={title ?? (valid ? formatDateTime(when, ctx.locale, { dateStyle: "full", timeStyle: "short", timeZone }) : undefined)}
      className={cn("tabular-nums", className)}
      suppressHydrationWarning
      {...props}
    >
      {text}
    </time>
  );
}
