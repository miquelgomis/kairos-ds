"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { formatCurrency, formatDate, formatNumber, toValidRange } from "../lib/format.ts";
import { ChevronDownIcon, StarIcon } from "../lib/icons.tsx";
import { AvailabilityCalendar, nightsBetween, type AvailabilityDay } from "./availability-calendar.tsx";
import { Button } from "./button.tsx";
import type { DateRange } from "./calendar.tsx";
import { GuestPicker, emptyGuests, formatGuestSummary, type GuestCounts, type GuestPickerProps } from "./guest-picker.tsx";
import { useLocale } from "./locale-provider.tsx";
import { Popover, PopoverContent, PopoverTrigger } from "./popover.tsx";

/** Whole amounts without decimals, anything else to the cent: the rule BookingWidget and BookingWidgetBar share. */
function formatStayMoney(n: number, currency: string, locale: string): string {
  const digits = Number.isInteger(n) ? 0 : 2;
  return formatCurrency(n, currency, locale, { maximumFractionDigits: digits, minimumFractionDigits: digits });
}

export interface BookingFee {
  id: string;
  label: React.ReactNode;
  /** Positive for fees and taxes; pass discounts as positive numbers with kind "discount". */
  amount: number;
  kind?: "fee" | "tax" | "discount";
  /** A short explanation shown under the line. */
  info?: React.ReactNode;
}

export interface BookingWidgetLabels {
  night: string;
  /** Spoken before the earlier, struck-through price. */
  was: string;
  nights: (n: number) => string;
  checkIn: string;
  checkOut: string;
  addDate: string;
  guests: string;
  reserve: string;
  request: string;
  checkAvailability: string;
  notCharged: string;
  total: string;
  totalBeforeTaxes: string;
  instantBook: string;
  reviews: (n: number) => string;
  unavailable: string;
  minStay: (n: number) => string;
  /** Shown instead of Reserve when the price or the total isn't a real amount (NaN, negative). */
  priceUnavailable: string;
  perNightTimes: (price: string, nights: number) => string;
  priceFor: (n: number) => string;
}

export const defaultBookingWidgetLabels: BookingWidgetLabels = {
  night: "night",
  was: "Was",
  nights: (n) => `${n} ${n === 1 ? "night" : "nights"}`,
  checkIn: "Check-in",
  checkOut: "Checkout",
  addDate: "Add date",
  guests: "Guests",
  reserve: "Reserve",
  request: "Request to book",
  checkAvailability: "Check availability",
  notCharged: "You won't be charged yet",
  total: "Total",
  totalBeforeTaxes: "Total before taxes",
  instantBook: "Instant book: confirmed as soon as you pay",
  reviews: (n) => `${n} ${n === 1 ? "review" : "reviews"}`,
  unavailable: "Those dates aren't available. Try other dates.",
  minStay: (n) => `This place has a ${n}-night minimum.`,
  priceUnavailable: "The price for these dates isn't available. Try again later.",
  perNightTimes: (price, n) => `${price} × ${n} ${n === 1 ? "night" : "nights"}`,
  priceFor: (n) => `for ${n} ${n === 1 ? "night" : "nights"}`,
};

/** Nights × price, plus fees and taxes, minus discounts. */
export function computeBookingTotal({ nightly, nights, fees = [] }: { nightly: number; nights: number; fees?: readonly BookingFee[] }) {
  const base = nightly * nights;
  const extra = fees.reduce((sum, f) => sum + (f.kind === "discount" ? -f.amount : f.amount), 0);
  return { base, total: base + extra };
}

export interface BookingWidgetProps extends Omit<React.ComponentProps<"section">, "onChange"> {
  /** Typical nightly price, shown in the header and used for the breakdown. */
  nightlyPrice: number;
  /** A struck-through earlier price. */
  compareAtPrice?: number;
  /** When nights cost differently: the sum of the selected nights. Default nightlyPrice × nights. */
  staySubtotal?: number;
  currency?: string;
  rating?: { value: number; count: number };
  dates?: DateRange;
  onDatesChange?: (dates: DateRange | undefined) => void;
  /** Availability for the calendar popover. */
  getDay?: (date: Date) => AvailabilityDay | undefined;
  minNights?: number;
  guests?: GuestCounts;
  onGuestsChange?: (guests: GuestCounts) => void;
  guestPickerProps?: Omit<GuestPickerProps, "value" | "onValueChange" | "defaultValue">;
  /** Cleaning, service, taxes, discounts. */
  fees?: readonly BookingFee[];
  /** Confirmed without the host's approval. Changes the button to "Reserve". Default true. */
  instantBook?: boolean;
  /** Shown above the button: unavailable dates, a min-stay error. Derived when omitted. */
  error?: React.ReactNode;
  onReserve?: () => void;
  pending?: boolean;
  /** Keep the card in view while the page scrolls. Default true. */
  sticky?: boolean;
  labels?: Partial<BookingWidgetLabels>;
  locale?: string;
}

/**
 * The reserve card on a listing page: price per night, dates and guests,
 * the price breakdown and one action. It says when nothing is charged yet
 * and why dates can't be booked. Pair with BookingWidgetBar on phones.
 */
export function BookingWidget({
  nightlyPrice,
  compareAtPrice,
  staySubtotal,
  currency: currencyProp,
  rating,
  dates: datesProp,
  onDatesChange,
  getDay,
  minNights = 1,
  guests = { ...emptyGuests, adults: 1 },
  onGuestsChange,
  guestPickerProps,
  fees = [],
  instantBook = true,
  error: errorProp,
  onReserve,
  pending,
  sticky = true,
  labels: labelsProp,
  locale: localeProp,
  className,
  ...props
}: BookingWidgetProps) {
  const labels = { ...defaultBookingWidgetLabels, ...labelsProp };
  const ctx = useLocale(localeProp);
  // An invalid check-in or checkout (Invalid Date, NaN) is read as not picked: the widget renders, never throws.
  // So is a reversed range (checkout on or before check-in): no negative nights, no total, no Reserve.
  const validDates = toValidRange(datesProp);
  const dates = validDates?.from && validDates.to && validDates.to.valueOf() <= validDates.from.valueOf() ? undefined : validDates;
  const currency = currencyProp ?? ctx.currency;
  const money = (n: number) => formatStayMoney(n, currency, ctx.locale);
  // A price that isn't a finite, non-negative number (NaN, Infinity, -100) is never printed: no "$NaN", no "-$100".
  const priceOk = Number.isFinite(nightlyPrice) && nightlyPrice >= 0;
  const [openPanel, setOpenPanel] = React.useState<"dates" | "guests" | null>(null);
  const nights = dates?.from && dates.to ? Math.max(0, nightsBetween(dates.from, dates.to)) : 0;
  const subtotal = staySubtotal ?? nightlyPrice * nights;
  const { total } = computeBookingTotal({ nightly: subtotal / Math.max(nights, 1), nights: Math.max(nights, 1), fees });
  const breakdownOk =
    Number.isFinite(subtotal) && subtotal >= 0 && Number.isFinite(total) && total >= 0 && fees.every((f) => Number.isFinite(f.amount) && f.amount >= 0);
  const blockedInside = React.useMemo(() => {
    if (!dates?.from || !dates.to || !getDay) return false;
    for (let i = 0; i < nights; i++) {
      const d = new Date(dates.from.getFullYear(), dates.from.getMonth(), dates.from.getDate() + i);
      const s = getDay(d)?.status;
      if (s === "blocked" || s === "booked") return true;
    }
    return false;
  }, [dates?.from, dates?.to, getDay, nights]);
  // With dates picked but no real total to charge, Reserve is never offered: the widget says the price is unavailable.
  const error =
    errorProp ??
    (blockedInside ? labels.unavailable : nights > 0 && nights < minNights ? labels.minStay(minNights) : nights > 0 && !breakdownOk ? labels.priceUnavailable : null);
  // Check-in and checkout are civil dates (local midnight of the day): printed as that day, not in the provider zone.
  const short = (d?: Date) => (d ? formatDate(d, ctx.locale, { day: "numeric", month: "numeric", year: "numeric" }) : labels.addDate);
  const errorId = React.useId();
  const titleId = React.useId();

  return (
    <section
      data-slot="booking-widget"
      data-state={error ? "error" : nights ? "ready" : "idle"}
      aria-labelledby={titleId}
      className={cn("flex flex-col gap-5 rounded-2xl border border-border bg-card p-6 text-card-foreground shadow-sm", sticky && "sticky top-6", className)}
      {...props}
    >
      <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id={titleId} className="flex flex-wrap items-baseline gap-x-1.5">
          {priceOk && compareAtPrice !== undefined && Number.isFinite(compareAtPrice) && compareAtPrice > nightlyPrice ? (
            <s className="text-body text-muted-foreground">
              <span className="sr-only">{labels.was} </span>
              {money(compareAtPrice)}
            </s>
          ) : null}
          {priceOk ? (
            <>
              <span className="font-display text-heading-3 tabular-nums">{money(nightlyPrice)}</span>
              <span className="text-body-sm text-muted-foreground">/ {labels.night}</span>
            </>
          ) : null}
        </h2>
        {rating ? (
          <p className="flex items-center gap-1 text-body-sm">
            <StarIcon className="size-3.5 fill-current" />
            <span className="font-semibold tabular-nums">{formatNumber(rating.value, ctx.locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
            <span className="text-muted-foreground">· {labels.reviews(rating.count)}</span>
          </p>
        ) : null}
      </header>

      <div data-slot="booking-widget-fields" className="overflow-hidden rounded-xl border border-input">
        <Popover open={openPanel === "dates"} onOpenChange={(o) => setOpenPanel(o ? "dates" : null)}>
          <PopoverTrigger asChild>
            {/* aria-invalid isn't supported on a button: the error reaches it as its description (and is announced as an alert). */}
            <button type="button" className="grid w-full grid-cols-2 text-start focus-ring focus-visible:-outline-offset-2" data-invalid={error ? "" : undefined} aria-describedby={error ? errorId : undefined}>
              <span className="border-e border-input px-3.5 py-2.5 transition-colors motion-hover hover:bg-accent">
                <span className="block text-caption font-semibold">{labels.checkIn}</span>
                <span className={cn("block text-body-sm tabular-nums", !dates?.from && "text-muted-foreground")}>{short(dates?.from)}</span>
              </span>
              <span className="px-3.5 py-2.5 transition-colors motion-hover hover:bg-accent">
                <span className="block text-caption font-semibold">{labels.checkOut}</span>
                <span className={cn("block text-body-sm tabular-nums", !dates?.to && "text-muted-foreground")}>{short(dates?.to)}</span>
              </span>
            </button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-[min(48rem,calc(100vw-1rem))] p-2">
            <AvailabilityCalendar
              value={dates}
              onValueChange={(r) => {
                onDatesChange?.(r);
                if (r?.from && r.to) setOpenPanel(null);
              }}
              getDay={getDay}
              minNights={minNights}
              currency={currency}
              locale={localeProp}
            />
          </PopoverContent>
        </Popover>
        <Popover open={openPanel === "guests"} onOpenChange={(o) => setOpenPanel(o ? "guests" : null)}>
          <PopoverTrigger asChild>
            <button type="button" className="flex w-full items-center justify-between border-t border-input px-3.5 py-2.5 text-start transition-colors motion-hover hover:bg-accent focus-ring focus-visible:-outline-offset-2">
              <span>
                <span className="block text-caption font-semibold">{labels.guests}</span>
                <span className="block text-body-sm">{formatGuestSummary(guests, ctx.locale)}</span>
              </span>
              <ChevronDownIcon className={cn("size-4 transition-transform motion-hover", openPanel === "guests" && "rotate-180")} />
            </button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-[min(22rem,calc(100vw-1rem))] p-5">
            <GuestPicker value={guests} onValueChange={(g) => onGuestsChange?.(g)} locale={localeProp} {...guestPickerProps} />
          </PopoverContent>
        </Popover>
      </div>

      {error ? (
        <p id={errorId} role="alert" data-slot="booking-widget-error" className="-mt-2 text-body-sm text-destructive">
          {error}
        </p>
      ) : null}

      <div className="flex flex-col gap-2">
        <Button size="lg" className="w-full" pending={pending} disabled={!!error && nights > 0} onClick={() => (nights ? onReserve?.() : setOpenPanel("dates"))}>
          {nights ? (instantBook ? labels.reserve : labels.request) : labels.checkAvailability}
        </Button>
        {nights ? <p className="text-center text-caption text-muted-foreground">{labels.notCharged}</p> : null}
        {nights && instantBook ? <p className="sr-only">{labels.instantBook}</p> : null}
      </div>

      {nights && !error && breakdownOk ? (
        <div data-slot="booking-widget-breakdown" className="flex flex-col gap-3">
          <dl className="flex flex-col gap-2.5 text-body-sm">
            <div className="flex justify-between gap-4">
              <dt>{staySubtotal !== undefined && staySubtotal !== nightlyPrice * nights ? labels.nights(nights) : labels.perNightTimes(money(nightlyPrice), nights)}</dt>
              <dd className="tabular-nums">{money(subtotal)}</dd>
            </div>
            {fees.map((f) => (
              <div key={f.id} data-kind={f.kind ?? "fee"} className="flex flex-wrap justify-between gap-x-4">
                <dt>{f.label}</dt>
                <dd className={cn("tabular-nums", f.kind === "discount" && "font-semibold")}>{f.kind === "discount" ? `−${money(f.amount)}` : money(f.amount)}</dd>
                {f.info ? <dd className="w-full text-caption text-muted-foreground">{f.info}</dd> : null}
              </div>
            ))}
          </dl>
          <div className="flex justify-between gap-4 border-t border-border pt-3 text-label">
            <span>{fees.some((f) => f.kind === "tax") ? labels.total : labels.totalBeforeTaxes}</span>
            <span className="font-display text-heading-4 tabular-nums">{money(total)}</span>
          </div>
        </div>
      ) : null}
    </section>
  );
}

export interface BookingWidgetBarProps extends React.ComponentProps<"div"> {
  nightlyPrice: number;
  /** Total for the selected stay. When set, the bar shows it instead of the nightly price. */
  total?: number;
  nights?: number;
  currency?: string;
  /** "12–17 May", shown as a link that reopens the dates. */
  datesText?: React.ReactNode;
  onDatesClick?: () => void;
  onReserve?: () => void;
  actionLabel?: React.ReactNode;
  /** "fixed" pins it to the bottom of the viewport on phones (default); "static" for previews. */
  position?: "fixed" | "static";
  labels?: Partial<BookingWidgetLabels>;
  locale?: string;
}

/** The phone version: a bottom bar with the price, the dates and the action. Hidden from md up when fixed. */
export function BookingWidgetBar({
  nightlyPrice,
  total,
  nights,
  currency: currencyProp,
  datesText,
  onDatesClick,
  onReserve,
  actionLabel,
  position = "fixed",
  labels: labelsProp,
  locale,
  className,
  ...props
}: BookingWidgetBarProps) {
  const labels = { ...defaultBookingWidgetLabels, ...labelsProp };
  const ctx = useLocale(locale);
  const currency = currencyProp ?? ctx.currency;
  const money = (n: number) => formatStayMoney(n, currency, ctx.locale);
  // NaN or Infinity is never printed: a bad total falls back to the nightly price, a bad nightly price shows no price.
  const shown = total !== undefined && Number.isFinite(total) ? total : Number.isFinite(nightlyPrice) ? nightlyPrice : null;
  const showsTotal = shown !== null && shown === total;
  return (
    <div
      data-slot="booking-widget-bar"
      data-position={position}
      className={cn(
        "flex items-center justify-between gap-4 border-t border-border bg-card px-5 py-3",
        position === "fixed" && "fixed inset-x-0 bottom-0 z-header pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden",
        className,
      )}
      {...props}
    >
      <div className="min-w-0">
        {shown !== null ? (
          <p className="text-body-sm">
            <span className="font-display text-heading-4 tabular-nums">{money(shown)}</span>{" "}
            <span className="text-muted-foreground">{showsTotal && nights ? labels.priceFor(nights) : `/ ${labels.night}`}</span>
          </p>
        ) : null}
        {datesText ? (
          onDatesClick ? (
            <button type="button" onClick={onDatesClick} className="truncate text-caption font-semibold underline underline-offset-2 focus-ring rounded-xs">
              {datesText}
            </button>
          ) : (
            <p className="truncate text-caption">{datesText}</p>
          )
        ) : null}
      </div>
      <Button size="lg" onClick={onReserve} className="shrink-0">
        {actionLabel ?? labels.reserve}
      </Button>
    </div>
  );
}
