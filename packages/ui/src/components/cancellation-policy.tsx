"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { formatCurrency, formatDate, formatPercent, isValidDate } from "../lib/format.ts";
import { useLocale } from "./locale-provider.tsx";
import { useHydratedNow, useHydrationSafeTimeZone } from "./relative-time.tsx";

export interface RefundTier {
  /** The tier ends at this moment. The last tier usually ends at check-in. */
  until: Date;
  /** Share refunded when cancelling in this tier: 1 = full, 0.5 = half, 0 = nothing. */
  refund: number;
  /** "Full refund". Default derived from `refund`. */
  label?: React.ReactNode;
  /** "Get back 100% of what you paid." */
  description?: React.ReactNode;
}

export interface CancellationPolicyLabels {
  fullRefund: string;
  partialRefund: (pct: string) => string;
  noRefund: string;
  until: (date: string) => string;
  after: (date: string) => string;
  today: string;
  checkIn: string;
  booked: string;
  youGetBack: (amount: string) => string;
  current: string;
  /** Printed on tiers whose window has closed. */
  passed: string;
}

export const defaultCancellationLabels: CancellationPolicyLabels = {
  fullRefund: "Full refund",
  partialRefund: (p) => `${p} refund`,
  noRefund: "No refund",
  until: (d) => `Before ${d}`,
  after: (d) => `After ${d}`,
  today: "Today",
  checkIn: "Check-in",
  booked: "Booked",
  youGetBack: (a) => `You get back ${a}`,
  current: "Cancelling now",
  passed: "Passed",
};

export interface CancellationPolicyProps extends React.ComponentProps<"div"> {
  tiers: readonly RefundTier[];
  checkIn: Date;
  /** Amount paid: each tier shows what comes back. */
  total?: number;
  currency?: string;
  /** Default: the device clock, read after mount. */
  now?: Date;
  /** Default "auto": a horizontal ladder from 36rem, a vertical list below. */
  orientation?: "auto" | "horizontal" | "vertical";
  labels?: Partial<CancellationPolicyLabels>;
  locale?: string;
}

/**
 * The refund ladder: what comes back if you cancel before each date, with
 * a Today marker on the tier that applies now. Equal-width steps, so short
 * windows stay readable.
 */
export function CancellationPolicy({
  tiers,
  checkIn,
  total,
  currency: currencyProp,
  now: nowProp,
  orientation = "auto",
  labels: labelsProp,
  locale,
  className,
  ...props
}: CancellationPolicyProps) {
  const labels = { ...defaultCancellationLabels, ...labelsProp };
  const ctx = useLocale(locale);
  const currency = currencyProp ?? ctx.currency;
  // The device clock is read after hydration, so server and client agree.
  const now = useHydratedNow({ fixed: nowProp });

  // Tiers in order, then the no-refund stretch up to check-in if the last tier ends earlier.
  // A tier without a valid date or share is dropped, and a share is held to 0–100%: never NaN% or more than was paid.
  const steps = tiers
    .filter((t) => isValidDate(t.until) && Number.isFinite(t.refund))
    .map((t) => ({ ...t, refund: Math.min(1, Math.max(0, t.refund)) }))
    .sort((a, b) => a.until.valueOf() - b.until.valueOf());
  const last = steps[steps.length - 1];
  const rows: (RefundTier & { start?: Date; tail?: boolean })[] = steps.map((t, i) => ({ ...t, start: steps[i - 1]?.until }));
  if (!last || last.until < checkIn || last.refund > 0) rows.push({ until: checkIn, refund: 0, start: last?.until, tail: true });
  const currentIndex = now === null ? -1 : rows.findIndex((r) => now < r.until.valueOf());

  // Deadlines are instants: the provider's zone, or UTC until hydration, so server and client agree.
  const timeZone = useHydrationSafeTimeZone();
  const when = (d: Date) => formatDate(d, ctx.locale, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone });
  const tierLabel = (r: RefundTier) =>
    r.label ?? (r.refund >= 1 ? labels.fullRefund : r.refund <= 0 ? labels.noRefund : labels.partialRefund(formatPercent(r.refund, ctx.locale)));
  const h = orientation === "horizontal";
  const auto = orientation === "auto";
  // Without a valid check-in there is no ladder to draw.
  if (!isValidDate(checkIn)) return null;

  return (
    <div data-slot="cancellation-policy" className={cn("@container", className)} {...props}>
      <ol className={cn("flex flex-col", h && "flex-row", auto && "@xl:flex-row")}>
        {rows.map((r, i) => {
          const isCurrent = i === currentIndex;
          const past = currentIndex > i;
          // Where today falls inside the current tier, for the marker.
          const startMs = r.start?.valueOf();
          const pos = isCurrent && now !== null && startMs !== undefined ? Math.min(0.95, Math.max(0.05, (now - startMs) / (r.until.valueOf() - startMs))) : 0.05;
          return (
            <li
              key={`${r.until.valueOf()}-${i}`}
              data-slot="cancellation-policy-tier"
              data-refund={r.refund >= 1 ? "full" : r.refund <= 0 ? "none" : "partial"}
              data-state={isCurrent ? "current" : past ? "past" : "upcoming"}
              aria-current={isCurrent ? "step" : undefined}
              className={cn("relative flex min-w-0 gap-4", h && "flex-1 flex-col gap-3", auto && "@xl:flex-1 @xl:flex-col @xl:gap-3")}
            >
              {/* A passed tier fades its track only: the text stays at full contrast and says "Passed". */}
              <div aria-hidden="true" className={cn("relative w-1.5 shrink-0 self-stretch", h && "h-1.5 w-auto", auto && "@xl:h-1.5 @xl:w-auto", past && "opacity-40")}>
                <span
                  className={cn(
                    "absolute inset-0 rounded-full",
                    i > 0 && "top-1",
                    h && "inset-0 top-0 me-1",
                    auto && "@xl:inset-0 @xl:top-0 @xl:me-1",
                    r.refund >= 1 ? "bg-foreground" : r.refund <= 0 ? "bg-foreground/15" : "bg-[repeating-linear-gradient(135deg,var(--color-foreground)_0_3px,transparent_3px_6px)]",
                  )}
                />
                {isCurrent ? (
                  <span
                    data-slot="cancellation-policy-today"
                    className={cn(
                      "absolute z-[1] size-4 rounded-full border-[3px] border-card bg-foreground shadow-xs animate-snap-in",
                      "start-1/2 top-(--pos) -ms-2 -mt-2",
                      h && "start-(--pos) top-1/2",
                      auto && "@xl:start-(--pos) @xl:top-1/2",
                    )}
                    style={{ ["--pos" as string]: `${pos * 100}%` }}
                  />
                ) : null}
              </div>
              <div className={cn("min-w-0 pb-5", h && "pe-3 pb-0", auto && "@xl:pe-3 @xl:pb-0", i === rows.length - 1 && "pb-0")}>
                {isCurrent ? <p className="mb-1 inline-flex h-5 items-center rounded-full bg-foreground px-2 text-caption font-semibold text-background">{labels.today}</p> : null}
                {past ? <p className="mb-1 inline-flex h-5 items-center rounded-full border border-border px-2 text-caption text-muted-foreground">{labels.passed}</p> : null}
                <p className={cn("text-label", past && "text-muted-foreground line-through decoration-muted-foreground")}>{tierLabel(r)}</p>
                <p className="text-caption text-muted-foreground tabular-nums">
                  {r.tail ? (r.start ? labels.after(when(r.start)) : labels.checkIn) : labels.until(when(r.until))}
                </p>
                {total !== undefined && Number.isFinite(total) ? (
                  <p className="text-caption tabular-nums">{labels.youGetBack(formatCurrency(total * r.refund, currency, ctx.locale))}</p>
                ) : null}
                {r.description ? <p className="mt-0.5 text-caption text-pretty text-muted-foreground">{r.description}</p> : null}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
