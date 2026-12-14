"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { formatDateTime, formatRelativeTime, relativeTimeRefreshInterval } from "../lib/format.ts";
import { useLocale } from "./locale-provider.tsx";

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
}

/**
 * "3 minutes ago", "in 2 days", in the locale, inside a <time dateTime>.
 * The exact date is in the title for pointer users and agents read dateTime.
 */
export function RelativeTime({ date, numeric = "auto", formatStyle = "long", live = true, locale: localeProp, className, title, ...props }: RelativeTimeProps) {
  const ctx = useLocale(localeProp);
  const when = React.useMemo(() => new Date(date), [date]);
  const [now, setNow] = React.useState<number | null>(null);

  React.useEffect(() => {
    setNow(Date.now());
    if (!live) return;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const t = Date.now();
      setNow(t);
      timer = setTimeout(tick, relativeTimeRefreshInterval(when, t));
    };
    timer = setTimeout(tick, relativeTimeRefreshInterval(when, Date.now()));
    return () => clearTimeout(timer);
  }, [when, live]);

  // Before mount, print the absolute date so server and client agree.
  const text = now === null ? formatDateTime(when, ctx.locale, { dateStyle: "medium", timeStyle: "short", timeZone: ctx.timeZone }) : formatRelativeTime(when, ctx.locale, { now, numeric, style: formatStyle });
  return (
    <time
      data-slot="relative-time"
      dateTime={when.toISOString()}
      title={title ?? formatDateTime(when, ctx.locale, { dateStyle: "full", timeStyle: "short", timeZone: ctx.timeZone })}
      className={cn("tabular-nums", className)}
      suppressHydrationWarning
      {...props}
    >
      {text}
    </time>
  );
}
