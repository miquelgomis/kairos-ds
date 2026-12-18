"use client";

import * as React from "react";
import { isValidDate, toIsoDate } from "../lib/format.ts";
import { TruckIcon } from "lucide-react";
import { cn } from "../lib/cn.ts";
import { useLocale } from "./locale-provider.tsx";
import { useHydratedNow } from "./relative-time.tsx";

export interface DeliveryEstimateProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** Earliest arrival. */
  from: Date;
  /** Latest arrival. Omit for a single day. */
  to?: Date;
  /** Order before this moment to get the estimate. Shows a countdown that updates every minute. */
  cutoff?: Date;
  /** Shipping method or carrier: "Standard", "Express · DHL". */
  method?: React.ReactNode;
  /** Cost line: "Free", or a <Price />. */
  cost?: React.ReactNode;
  /** BCP 47 locale for dates. Default: the nearest LocaleProvider (en-US without one). */
  locale?: string;
  /** Replace the truck glyph with any icon (lucide, inline SVG, a [data-icon] span, an <img>), or pass null to hide it. */
  icon?: React.ReactNode;
  labels?: { arrives?: string; orderWithin?: string };
}

const dayFormat: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric", month: "short" };

function formatRange(from: Date, to: Date | undefined, locale: string, timeZone?: string) {
  const fmt = new Intl.DateTimeFormat(locale, { ...dayFormat, timeZone });
  // A "to" before "from" is no range anyone can arrive in: state the earliest day only, as for an invalid "to".
  if (!to || !isValidDate(to) || to.getTime() < from.getTime() || to.toDateString() === from.toDateString()) return fmt.format(from);
  try {
    // ICU builds disagree on the spaces around the dash (thin, narrow no-break or plain), so
    // server and browser could render different text: settle on plain spaces.
    return fmt.formatRange(from, to).replace(/[\u2009\u202f]/g, " ");
  } catch {
    // engines that refuse a range ending before it starts: show the first day only
    return fmt.format(from);
  }
}

function formatCountdown(ms: number) {
  const minutes = Math.max(1, Math.ceil(ms / 60000));
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h} h ${String(m).padStart(2, "0")} min` : `${m} min`;
}

/** Minute clock that only starts after hydration, so server and client agree. */
function useNow(enabled: boolean) {
  const hydratedNow = useHydratedNow({ enabled });
  const [tickNow, setNow] = React.useState<number | null>(null);
  React.useEffect(() => {
    if (!enabled) return;
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, [enabled]);
  return hydratedNow === null ? null : Math.max(hydratedNow, tickNow ?? hydratedNow);
}

/**
 * When it arrives, as dates rather than "3–5 business days", and how long is
 * left to order for that estimate. The countdown is clock time made visible:
 * it ticks by the minute, quietly, and is never read out on every tick.
 */
export function DeliveryEstimate({
  from,
  to,
  cutoff,
  method,
  cost,
  locale,
  icon,
  labels: labelsProp,
  className,
  ...props
}: DeliveryEstimateProps) {
  const labels = { arrives: "Arrives", orderWithin: "Order within", ...labelsProp };
  const ctx = useLocale(locale);
  // an Invalid Date (or anything but a Date) never reaches Intl, which would throw a RangeError in render
  const validCutoff = cutoff && isValidDate(cutoff) ? cutoff : undefined;
  const now = useNow(Boolean(validCutoff));
  const remaining = validCutoff && now !== null ? validCutoff.getTime() - now : null;
  // without a real earliest date there is no estimate to state: render nothing rather than invent one
  if (!isValidDate(from)) return null;

  return (
    <div
      data-slot="delivery-estimate"
      data-state={remaining !== null && remaining <= 0 ? "missed" : "open"}
      className={cn("grid grid-cols-[auto_1fr_auto] items-start gap-x-3 gap-y-0.5 text-body-sm", className)}
      {...props}
    >
      {icon === null ? null : (
        <span data-slot="delivery-estimate-icon" aria-hidden="true" className="row-span-2 pt-0.5 text-muted-foreground [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_[data-icon]]:block [&_[data-icon]:not([class*='size-'])]:size-4 [&_[data-icon]]:text-[1rem] [&_[data-icon]]:leading-none [&_img]:size-4">
          {icon ?? <TruckIcon strokeWidth={1.75} />}
        </span>
      )}
      <p data-slot="delivery-estimate-date" className={cn("text-foreground", icon === null && "col-span-2")}>
        {`${labels.arrives} `}
        <time dateTime={toIsoDate(from, ctx.timeZone)} className="font-semibold">
          {formatRange(from, to, ctx.locale, ctx.timeZone)}
        </time>
        {method ? <span className="text-muted-foreground">{" · "}{method}</span> : null}
      </p>
      {cost ? <span data-slot="delivery-estimate-cost" className="text-foreground tabular-nums">{cost}</span> : <span />}
      {remaining !== null && remaining > 0 ? (
        <p data-slot="delivery-estimate-cutoff" className={cn("col-span-2 text-caption text-muted-foreground", icon === null && "col-start-1")}>
          {`${labels.orderWithin} `}
          <span className="font-mono text-foreground tabular-nums">{formatCountdown(remaining)}</span>
        </p>
      ) : null}
    </div>
  );
}
