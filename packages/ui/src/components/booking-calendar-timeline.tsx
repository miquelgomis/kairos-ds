"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { isRtl } from "../lib/direction.ts";
import { formatCurrency, formatDate, formatDateRange } from "../lib/format.ts";
import { revealPastStickyStart } from "../lib/sticky-focus.ts";
import { addDays, nightsBetween, startOfDay } from "./availability-calendar.tsx";
import { initialsOf } from "../lib/initials.ts";
import { useLocale } from "./locale-provider.tsx";
import { useHydratedNow } from "./relative-time.tsx";

export interface TimelineListing {
  id: string;
  title: string;
  image?: string;
  /** "2 bedrooms · Sóller". */
  subtitle?: React.ReactNode;
}

export type TimelineReservationStatus = "confirmed" | "pending" | "checked_in" | "blocked";

export interface TimelineReservation {
  id: string;
  listingId: string;
  /** Guest name, or the reason for a block ("Owner stay"). */
  guest: string;
  checkIn: Date;
  checkOut: Date;
  status?: TimelineReservationStatus;
}

export interface BookingCalendarTimelineLabels {
  listings: string;
  status: Record<TimelineReservationStatus, string>;
  nights: (n: number) => string;
  moved: (guest: string, dates: string) => string;
  overlap: string;
  hint: string;
  resize: (guest: string) => string;
}

export const defaultTimelineLabels: BookingCalendarTimelineLabels = {
  listings: "Listings",
  status: { confirmed: "Confirmed", pending: "Request", checked_in: "Checked in", blocked: "Blocked" },
  nights: (n) => `${n} ${n === 1 ? "night" : "nights"}`,
  moved: (g, d) => `${g} moved to ${d}.`,
  overlap: "That overlaps another reservation. Nothing changed.",
  hint: "Left and right arrows move the stay by a day; with Shift they change the checkout.",
  resize: (g) => `Change checkout for ${g}`,
};

export interface BookingCalendarTimelineProps extends Omit<React.ComponentProps<"div">, "onChange"> {
  listings: readonly TimelineListing[];
  reservations: readonly TimelineReservation[];
  /** First day shown. */
  start: Date;
  /** Days shown. Default 14. */
  days?: number;
  /** Price of an open night, printed in empty cells. */
  getPrice?: (listingId: string, date: Date) => number | undefined;
  currency?: string;
  /** Drag bars to move them, drag their end to change checkout; arrow keys do the same. */
  editable?: boolean;
  onReservationChange?: (id: string, next: { checkIn: Date; checkOut: Date }) => void;
  onReservationSelect?: (id: string) => void;
  /** Today's column gets a marker. Default: the device date after mount. */
  today?: Date;
  labels?: Partial<BookingCalendarTimelineLabels>;
  locale?: string;
}

/**
 * A host's multi-calendar: one row per listing, one column per day,
 * reservations as bars from noon to noon, blocks hatched, prices in open
 * nights. Bars drag to move or extend, and the keyboard does the same.
 */
export function BookingCalendarTimeline({
  listings,
  reservations,
  start: startProp,
  days = 14,
  getPrice,
  currency: currencyProp,
  editable = false,
  onReservationChange,
  onReservationSelect,
  today: todayProp,
  labels: labelsProp,
  locale,
  className,
  style,
  ...props
}: BookingCalendarTimelineProps) {
  const labels = { ...defaultTimelineLabels, ...labelsProp, status: { ...defaultTimelineLabels.status, ...labelsProp?.status } };
  const ctx = useLocale(locale);
  const currency = currencyProp ?? ctx.currency;
  const start = startOfDay(startProp);
  // Days and stays are civil dates (local midnight of the day): printed as that day, not in the provider zone.
  const columns = Array.from({ length: days }, (_, i) => addDays(start, i));
  // Today is read after hydration, so server and client agree.
  const now = useHydratedNow({ fixed: todayProp });
  const today = now === null ? null : startOfDay(new Date(now));
  // `step` is +1 left to right and -1 right to left: delta counts days, which run the other way in RTL.
  const [drag, setDrag] = React.useState<{ id: string; mode: "move" | "end"; x: number; delta: number; width: number; step: 1 | -1 } | null>(null);
  const hintId = React.useId();
  // Distinguishes a click from the end of a drag.
  const dragMoved = React.useRef(false);

  const money = (n: number) => formatCurrency(n, currency, ctx.locale, { maximumFractionDigits: 0, minimumFractionDigits: 0 });
  const weekend = new Set(ctx.weekend);

  const tryChange = (r: TimelineReservation, next: { checkIn: Date; checkOut: Date }) => {
    if (nightsBetween(next.checkIn, next.checkOut) < 1) return;
    const clash = reservations.some(
      (o) => o.id !== r.id && o.listingId === r.listingId && o.checkIn < next.checkOut && next.checkIn < o.checkOut,
    );
    if (clash) {
      announce(labels.overlap);
      return;
    }
    onReservationChange?.(r.id, next);
    announce(labels.moved(r.guest, formatDateRange(next.checkIn, next.checkOut, ctx.locale, { day: "numeric", month: "short" }).replace(/\s/g, " ")));
  };

  return (
    <div
      data-slot="booking-calendar-timeline"
      // A focused booking must not end up under the sticky room column, which would cover it.
      onFocus={revealPastStickyStart}
      className={cn("overflow-x-auto scroll-ps-(--label) rounded-2xl border border-border bg-card [--day:3.5rem] [--label:8.5rem] sm:[--day:4.5rem] sm:[--label:14rem]", className)}
      style={style}
      {...props}
    >
      {editable ? (
        <p id={hintId} className="sr-only">
          {labels.hint}
        </p>
      ) : null}
      <div
        role="region"
        aria-label={labels.listings}
        data-slot="booking-calendar-timeline-grid"
        className="grid w-max min-w-full"
        style={{ gridTemplateColumns: `var(--label) repeat(${days}, var(--day))` }}
      >
        {/* Header */}
        <div className="contents">
          <div data-slot="booking-calendar-timeline-corner" className="sticky start-0 z-[3] border-e border-b border-border bg-card px-3 py-2 text-caption font-semibold text-muted-foreground">
            {labels.listings}
          </div>
          {columns.map((d) => {
            const isToday = today && d.valueOf() === today.valueOf();
            return (
              <div
                key={d.valueOf()}
                data-slot="booking-calendar-timeline-day"
                aria-current={isToday ? "date" : undefined}
                className={cn("flex flex-col items-center justify-center border-b border-border py-2 text-caption", weekend.has(d.getDay() as never) && "bg-foreground/[0.04]")}
              >
                <span className="text-muted-foreground">{formatDate(d, ctx.locale, { weekday: "short" })}</span>
                <span className={cn("grid size-7 place-content-center rounded-full text-label tabular-nums", isToday && "bg-foreground text-background")}>
                  {formatDate(d, ctx.locale, { day: "numeric" })}
                </span>
              </div>
            );
          })}
        </div>

        {/* Rows */}
        {listings.map((listing, rowIndex) => {
          const rowRes = reservations.filter((r) => r.listingId === listing.id);
          return (
            <div key={listing.id} data-slot="booking-calendar-timeline-row" className="contents">
              <div
                data-slot="booking-calendar-timeline-listing"
                className="sticky start-0 z-[3] flex min-w-0 items-center gap-2.5 border-e border-b border-border bg-card px-3 py-2"
                style={{ gridRow: rowIndex + 2 }}
              >
                {listing.image ? <img src={listing.image} alt="" className="size-9 shrink-0 rounded-lg object-cover max-sm:hidden" /> : null}
                <div className="min-w-0">
                  <p className="truncate text-label">{listing.title}</p>
                  {listing.subtitle ? <p className="truncate text-caption text-muted-foreground max-sm:hidden">{listing.subtitle}</p> : null}
                </div>
              </div>
              {columns.map((d, i) => {
                const taken = rowRes.some((r) => startOfDay(r.checkIn) <= d && d < startOfDay(r.checkOut));
                const price = !taken ? getPrice?.(listing.id, d) : undefined;
                return (
                  <div
                    key={d.valueOf()}
                    data-slot="booking-calendar-timeline-cell"
                    className={cn(
                      "flex h-16 items-end justify-center border-b border-border pb-1.5 text-caption text-muted-foreground tabular-nums",
                      i > 0 && "border-s border-s-border/60",
                      weekend.has(d.getDay() as never) && "bg-foreground/[0.04]",
                    )}
                    style={{ gridRow: rowIndex + 2, gridColumn: i + 2 }}
                  >
                    {price !== undefined ? money(price) : null}
                  </div>
                );
              })}
              {/* Bars layer over the day cells of this row */}
              <div className="pointer-events-none relative" style={{ gridRow: rowIndex + 2, gridColumn: `2 / span ${days}` }}>
                {rowRes.map((r) => {
                  const live = drag?.id === r.id ? drag : null;
                  const shift = live?.mode === "move" ? live.delta : 0;
                  const grow = live?.mode === "end" ? live.delta : 0;
                  const inDay = nightsBetween(start, r.checkIn) + shift;
                  const nights = nightsBetween(r.checkIn, r.checkOut) + grow;
                  const from = Math.max(inDay + 0.5, 0);
                  const to = Math.min(inDay + nights + 0.5, days);
                  if (to <= 0 || from >= days || nights < 1) return null;
                  const status = r.status ?? "confirmed";
                  const dates = formatDateRange(r.checkIn, r.checkOut, ctx.locale, { day: "numeric", month: "short" }).replace(/\s/g, " ");
                  return (
                    <div
                      key={r.id}
                      data-slot="booking-calendar-timeline-bar"
                      data-status={status}
                      data-state={live ? "dragging" : undefined}
                      className="pointer-events-auto absolute top-2 flex h-8 items-center px-0.5"
                      style={{ insetInlineStart: `${(from / days) * 100}%`, width: `${((to - from) / days) * 100}%` }}
                    >
                      <button
                        type="button"
                        aria-label={`${r.guest}, ${listing.title}, ${labels.status[status]}, ${dates}, ${labels.nights(nightsBetween(r.checkIn, r.checkOut))}`}
                        aria-describedby={editable ? hintId : undefined}
                        onClick={() => {
                          if (!dragMoved.current) onReservationSelect?.(r.id);
                          dragMoved.current = false;
                        }}
                        onKeyDown={(e) => {
                          if (!editable || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
                          e.preventDefault();
                          const rtl = isRtl(e.currentTarget);
                          const step = (e.key === "ArrowRight" ? 1 : -1) * (rtl ? -1 : 1);
                          if (e.shiftKey) tryChange(r, { checkIn: r.checkIn, checkOut: addDays(r.checkOut, step) });
                          else tryChange(r, { checkIn: addDays(r.checkIn, step), checkOut: addDays(r.checkOut, step) });
                        }}
                        onPointerDown={(e) => {
                          if (!editable) return;
                          const cell = e.currentTarget.closest("[data-slot=booking-calendar-timeline-grid]")?.querySelector<HTMLElement>("[data-slot=booking-calendar-timeline-day]");
                          setDrag({ id: r.id, mode: "move", x: e.clientX, delta: 0, width: cell?.offsetWidth ?? 72, step: isRtl(e.currentTarget) ? -1 : 1 });
                          e.currentTarget.setPointerCapture?.(e.pointerId);
                        }}
                        onPointerMove={(e) => {
                          if (!drag || drag.id !== r.id) return;
                          const delta = Math.round((e.clientX - drag.x) / drag.width) * drag.step;
                          if (delta !== drag.delta) {
                            dragMoved.current = true;
                            setDrag({ ...drag, delta });
                          }
                        }}
                        onPointerUp={() => finishDrag(r)}
                        onPointerCancel={() => setDrag(null)}
                        className={cn(
                          "pressable focus-ring flex h-8 w-full min-w-0 items-center gap-1.5 overflow-hidden rounded-full px-1 text-start text-caption font-semibold",
                          editable && "cursor-grab touch-none active:cursor-grabbing",
                          status === "confirmed" && "bg-foreground text-background",
                          status === "checked_in" && "bg-foreground text-background ring-2 ring-foreground/30 ring-offset-1 ring-offset-card",
                          status === "pending" && "border-2 border-dashed border-foreground bg-card text-foreground",
                          status === "blocked" && "bg-[repeating-linear-gradient(135deg,var(--color-foreground)_0_2px,transparent_2px_7px)] px-3 text-foreground [&>*]:rounded-full [&>*]:bg-card [&>*]:px-1.5",
                          live && "shadow-md",
                        )}
                      >
                        {status !== "blocked" ? (
                          // Decorative initials, drawn with CSS content so the name starts with the visible guest name (WCAG 2.5.3).
                          <span
                            aria-hidden="true"
                            data-initials={initialsOf(r.guest)}
                            className="grid size-6 shrink-0 place-content-center rounded-full bg-background/20 text-[0.625rem] font-bold before:content-[attr(data-initials)]"
                          />
                        ) : null}
                        <span className="truncate">{r.guest}</span>
                      </button>
                      {editable ? (
                        <span
                          aria-hidden="true"
                          title={labels.resize(r.guest)}
                          onPointerDown={(e) => {
                            e.stopPropagation();
                            const cell = e.currentTarget.closest("[data-slot=booking-calendar-timeline-grid]")?.querySelector<HTMLElement>("[data-slot=booking-calendar-timeline-day]");
                            setDrag({ id: r.id, mode: "end", x: e.clientX, delta: 0, width: cell?.offsetWidth ?? 72, step: isRtl(e.currentTarget) ? -1 : 1 });
                            e.currentTarget.setPointerCapture?.(e.pointerId);
                          }}
                          onPointerMove={(e) => {
                            if (!drag || drag.id !== r.id) return;
                            const delta = Math.round((e.clientX - drag.x) / drag.width) * drag.step;
                            if (delta !== drag.delta) setDrag({ ...drag, delta });
                          }}
                          onPointerUp={() => finishDrag(r)}
                          className="absolute inset-y-1 end-0.5 w-3 cursor-ew-resize touch-none rounded-full after:absolute after:inset-y-1.5 after:start-1 after:w-0.5 after:rounded-full after:bg-current text-muted-foreground"
                        />
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  function finishDrag(r: TimelineReservation) {
    const d = drag;
    setDrag(null);
    if (!d || d.id !== r.id || d.delta === 0) return;
    if (d.mode === "move") tryChange(r, { checkIn: addDays(r.checkIn, d.delta), checkOut: addDays(r.checkOut, d.delta) });
    else tryChange(r, { checkIn: r.checkIn, checkOut: addDays(r.checkOut, d.delta) });
  }
}

