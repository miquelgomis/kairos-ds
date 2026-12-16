"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { formatCurrency, formatDate, formatDateRange, fromZonedWallTime } from "../lib/format.ts";
import { Button } from "./button.tsx";
import { Calendar, type DateRange, type Modifiers } from "./calendar.tsx";
import { CurrencyInput } from "./currency-input.tsx";
import { useLocale } from "./locale-provider.tsx";
import { useHydratedNow } from "./relative-time.tsx";

/* -------------------------------------------------------------------------------------------------
 * Date helpers (local calendar days, no time-zone drift)
 * -----------------------------------------------------------------------------------------------*/

/** "2026-05-12" for the local calendar day. */
export function toISODate(date: Date): string {
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${m}-${d}`;
}

export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

/** Nights between check-in and check-out. */
export function nightsBetween(from: Date, to: Date): number {
  return Math.round((startOfDay(to).valueOf() - startOfDay(from).valueOf()) / 86_400_000);
}

/* -------------------------------------------------------------------------------------------------
 * Types
 * -----------------------------------------------------------------------------------------------*/

export interface AvailabilityDay {
  /** Price for the night that starts this day. */
  price?: number;
  /** Minimum nights for a stay that checks in this day. */
  minNights?: number;
  /** "booked" and "blocked" nights can't be stayed; "booked" shows its booking in host mode. */
  status?: "available" | "blocked" | "booked";
  /** Arrivals only (no departures) and the reverse. */
  checkInOnly?: boolean;
  checkOutOnly?: boolean;
  /** A notably cheap or rare day: a small dot. */
  rare?: boolean;
  /** Host mode: who booked it. Shown on the first night. */
  booking?: { id: string; guest: string; start?: boolean };
}

export type AvailabilityHostAction = { type: "block" } | { type: "open" } | { type: "price"; price: number };

export interface AvailabilityCalendarLabels {
  selectCheckIn: string;
  selectCheckOut: string;
  minNights: (n: number) => string;
  maxNights: (n: number) => string;
  nights: (n: number) => string;
  clear: string;
  crossesBlocked: string;
  checkInOnly: string;
  checkOutOnly: string;
  selected: (n: number) => string;
  block: string;
  open: string;
  setPrice: string;
  price: string;
  booked: (guest: string) => string;
  hostHint: string;
}

export const defaultAvailabilityLabels: AvailabilityCalendarLabels = {
  selectCheckIn: "Select a check-in date",
  selectCheckOut: "Select a check-out date",
  minNights: (n) => `Minimum stay: ${n} ${n === 1 ? "night" : "nights"}`,
  maxNights: (n) => `Maximum stay: ${n} nights`,
  nights: (n) => `${n} ${n === 1 ? "night" : "nights"}`,
  clear: "Clear dates",
  crossesBlocked: "Those dates include nights that aren't available.",
  checkInOnly: "Check-in only",
  checkOutOnly: "Check-out only",
  selected: (n) => `${n} ${n === 1 ? "night" : "nights"} selected`,
  block: "Block",
  open: "Open",
  setPrice: "Set price",
  price: "Nightly price",
  booked: (g) => `Booked by ${g}`,
  hostHint: "Select nights to block, open or reprice them.",
};

export interface AvailabilityCalendarProps {
  className?: string;
  /** Months side by side (stacked under 640px). Default 2. */
  numberOfMonths?: number;
  /** The month shown first. */
  defaultMonth?: Date;
  month?: Date;
  onMonthChange?: (month: Date) => void;
  startMonth?: Date;
  endMonth?: Date;
  /** Extra content in the footer, under the summary. */
  footer?: React.ReactNode;
  /** BCP 47 tag. Default: the nearest LocaleProvider. */
  locale?: string;
  /** Data per day: price, min stay, status. Return undefined for an ordinary available day. */
  getDay?: (date: Date) => AvailabilityDay | undefined;
  /** "guest" picks a stay; "host" selects nights to block, open or price. Default "guest". */
  mode?: "guest" | "host";
  /** Guest mode: the stay. `to` is the check-out day. */
  value?: DateRange;
  defaultValue?: DateRange;
  onValueChange?: (range: DateRange | undefined) => void;
  /** Used when a day sets no minNights. Default 1. */
  minNights?: number;
  maxNights?: number;
  /** Host mode: selected nights. */
  selectedNights?: Date[];
  onSelectedNightsChange?: (dates: Date[]) => void;
  /** Host mode: apply an action to the selected nights. */
  onHostAction?: (dates: Date[], action: AvailabilityHostAction) => void;
  /** Show the nightly price under each day. Default true. */
  showPrices?: boolean;
  currency?: string;
  /** First bookable day. Default today. */
  fromDate?: Date;
  /** Hide the summary and toolbar footer. */
  hideFooter?: boolean;
  labels?: Partial<AvailabilityCalendarLabels>;
}

/**
 * A two-month calendar whose days carry the price per night, minimum stays,
 * blocked and check-in/out-only days. Guests pick a stay that respects the
 * minimum and never crosses an unavailable night; hosts select nights to
 * block, open or reprice. Built on Calendar.
 */
export function AvailabilityCalendar({
  getDay = () => undefined,
  mode = "guest",
  value: valueProp,
  defaultValue,
  onValueChange,
  minNights: defaultMin = 1,
  maxNights,
  selectedNights: selectedProp,
  onSelectedNightsChange,
  onHostAction,
  showPrices = true,
  currency: currencyProp,
  fromDate,
  hideFooter = false,
  numberOfMonths = 2,
  labels: labelsProp,
  locale: localeProp,
  className,
  footer,
  ...props
}: AvailabilityCalendarProps) {
  const ctx = useLocale(localeProp);
  const currency = currencyProp ?? ctx.currency;
  const labels = { ...defaultAvailabilityLabels, ...labelsProp };
  const [internal, setInternal] = React.useState<DateRange | undefined>(defaultValue);
  const range = valueProp ?? internal;
  const [selInternal, setSelInternal] = React.useState<Date[]>([]);
  const selected = selectedProp ?? selInternal;
  const [message, setMessage] = React.useState<string | null>(null);
  const [price, setPrice] = React.useState<number | null>(null);
  // Today is read after hydration, so server and client agree.
  const now = useHydratedNow({ fixed: fromDate });
  const today = React.useMemo(() => (now === null ? null : startOfDay(new Date(now))), [now]);
  // Stay days are civil dates (local midnight of the day picked); the grid runs in the provider's
  // zone and hands back that zone's midnights. Civil dates go in as the zone's midnight of the same
  // day, and grid days are read back with startOfDay (its getters read the zone's fields).
  const zoned = (d: Date) => fromZonedWallTime(d, ctx.timeZone);
  const zonedMonth = (d: Date | undefined) => (d ? zoned(d) : undefined);

  const info = React.useCallback((d: Date) => getDay(startOfDay(d)) ?? {}, [getDay]);
  const unavailable = React.useCallback(
    (d: Date) => {
      const s = info(d).status;
      return s === "blocked" || s === "booked";
    },
    [info],
  );
  const minFor = (d: Date) => info(d).minNights ?? defaultMin;

  /** The first unavailable night after check-in; the latest possible check-out day. */
  // Keyed by the check-in time, not the Date object, which may be new on every render.
  const pendingCheckIn = range?.from && !range.to ? range.from.valueOf() : undefined;
  const lastCheckout = React.useMemo(() => {
    if (pendingCheckIn === undefined) return undefined;
    const from = new Date(pendingCheckIn);
    for (let i = 1; i <= 366; i++) {
      const d = addDays(from, i);
      if (unavailable(d)) return d;
    }
    return undefined;
  }, [pendingCheckIn, unavailable]);

  const setRange = (next: DateRange | undefined) => {
    if (valueProp === undefined) setInternal(next);
    onValueChange?.(next);
  };

  const canCheckIn = (d: Date) => !unavailable(d) && !info(d).checkOutOnly;
  const checkoutProblem = (from: Date, d: Date): string | null => {
    const n = nightsBetween(from, d);
    if (n < minFor(from)) return labels.minNights(minFor(from));
    if (maxNights && n > maxNights) return labels.maxNights(maxNights);
    if (lastCheckout && d > lastCheckout) return labels.crossesBlocked;
    if (info(d).checkInOnly) return labels.checkInOnly;
    return null;
  };

  const pick = (day: Date) => {
    const d = startOfDay(day);
    const pending = range?.from && !range.to ? range.from : undefined;
    if (pending && d > pending) {
      const problem = checkoutProblem(pending, d);
      if (problem) {
        setMessage(problem);
        announce(problem);
        return;
      }
      setMessage(null);
      setRange({ from: pending, to: d });
      announce(`${labels.nights(nightsBetween(pending, d))}, ${formatDateRange(pending, d, ctx.locale, { day: "numeric", month: "long" }).replace(/\s/g, " ")}`);
      return;
    }
    if (pending && d.valueOf() === pending.valueOf()) {
      setRange(undefined);
      setMessage(null);
      return;
    }
    if (!canCheckIn(d)) return;
    setRange({ from: d, to: undefined });
    const min = minFor(d);
    setMessage(min > 1 ? labels.minNights(min) : null);
  };

  const pending = range?.from && !range.to ? range.from : undefined;
  const isPast = (d: Date) => (today ? d < today : false);

  const disabled = (day: Date) => {
    const d = startOfDay(day);
    if (isPast(d)) return true;
    if (mode === "host") return info(d).status === "booked";
    if (pending && d > pending) return checkoutProblem(pending, d) !== null && !(nightsBetween(pending, d) < minFor(pending));
    return !canCheckIn(d);
  };

  const civilModifiers: Record<string, (d: Date) => boolean> = {
    blocked: (d) => unavailable(d) && !(pending && lastCheckout && d.valueOf() === lastCheckout.valueOf()),
    checkin_only: (d) => !!info(d).checkInOnly,
    checkout_only: (d) => !!info(d).checkOutOnly || !!(pending && lastCheckout && d.valueOf() === lastCheckout.valueOf()),
    rare: (d) => !!info(d).rare,
    too_short: (d) => !!pending && d > pending && nightsBetween(pending, d) < minFor(pending),
  };
  const modifiers = Object.fromEntries(Object.entries(civilModifiers).map(([key, test]) => [key, (day: Date) => test(startOfDay(day))]));
  const months = { defaultMonth: zonedMonth(props.defaultMonth), month: zonedMonth(props.month), startMonth: zonedMonth(props.startMonth), endMonth: zonedMonth(props.endMonth) };

  const compact = (n: number) => formatCurrency(n, currency, ctx.locale, { maximumFractionDigits: 0, minimumFractionDigits: 0 });
  const dayContent = (d: Date, m: Modifiers) => {
    const i = info(d);
    if (mode === "host" && i.booking?.start) return <span className="font-semibold">{i.booking.guest}</span>;
    if (!showPrices || i.price === undefined || m.blocked || m.disabled) return null;
    return (
      <>
        {i.rare ? <span aria-hidden="true" className="me-0.5 inline-block size-1 rounded-full bg-current align-middle" /> : null}
        {compact(i.price)}
      </>
    );
  };
  const full = new Intl.DateTimeFormat(ctx.locale, { dateStyle: "full", timeZone: ctx.timeZone });
  const labelDayButton = (d: Date, m: Modifiers) => {
    const i = info(d);
    return [
      full.format(d),
      m.today && "today",
      m.selected && "selected",
      i.status === "booked" && i.booking ? labels.booked(i.booking.guest) : m.blocked && "unavailable",
      m.checkin_only && labels.checkInOnly.toLowerCase(),
      m.checkout_only && labels.checkOutOnly.toLowerCase(),
      showPrices && i.price !== undefined && !m.blocked && compact(i.price),
      !pending && mode === "guest" && i.minNights && i.minNights > 1 && labels.minNights(i.minNights).toLowerCase(),
    ]
      .filter(Boolean)
      .join(", ");
  };

  const nights = range?.from && range.to ? nightsBetween(range.from, range.to) : 0;
  const summary =
    mode === "host"
      ? selected.length
        ? labels.selected(selected.length)
        : labels.hostHint
      : nights
        ? `${labels.nights(nights)} · ${formatDateRange(range!.from!, range!.to!, ctx.locale, { day: "numeric", month: "short" }).replace(/\s/g, " ")}`
        : pending
          ? labels.selectCheckOut
          : labels.selectCheckIn;

  // Months sit side by side only when the container has room for both.
  const monthsClasses = { months: "relative flex flex-col gap-6 @[46rem]:flex-row" };

  const calendar =
    mode === "host" ? (
      <Calendar
        mode="multiple"
        selected={selected}
        onSelect={(dates) => {
          const next = dates ?? [];
          if (selectedProp === undefined) setSelInternal(next);
          onSelectedNightsChange?.(next);
        }}
        numberOfMonths={numberOfMonths}
        size={showPrices ? "lg" : "md"}
        // cells shrink to fit a narrow container (the root is a size container; 1.5rem is the calendar's padding)
        className={showPrices ? "[--cell-size:min(--spacing(12),calc((100cqi-1.5rem)/7))]" : "[--cell-size:min(--spacing(9),calc((100cqi-1.5rem)/7))]"}
        dayContent={dayContent}
        modifiers={modifiers}
        disabled={disabled}
        labels={{ labelDayButton }}
        locale={localeProp}
        showOutsideDays={false}
        classNames={monthsClasses}
        {...props}
        {...months}
      />
    ) : (
      <Calendar
        mode="range"
        selected={range ? { from: range.from && zoned(range.from), to: range.to && zoned(range.to) } : undefined}
        onSelect={(_, day) => pick(day)}
        numberOfMonths={numberOfMonths}
        size={showPrices ? "lg" : "md"}
        // cells shrink to fit a narrow container (the root is a size container; 1.5rem is the calendar's padding)
        className={showPrices ? "[--cell-size:min(--spacing(12),calc((100cqi-1.5rem)/7))]" : "[--cell-size:min(--spacing(9),calc((100cqi-1.5rem)/7))]"}
        dayContent={dayContent}
        modifiers={modifiers}
        disabled={disabled}
        labels={{ labelDayButton }}
        locale={localeProp}
        showOutsideDays={false}
        classNames={monthsClasses}
        modifiersClassNames={{ too_short: "opacity-50" }}
        {...props}
        {...months}
      />
    );

  return (
    <div
      data-slot="availability-calendar"
      data-mode={mode}
      data-state={mode === "guest" ? (nights ? "complete" : pending ? "check-out" : "check-in") : selected.length ? "selecting" : "idle"}
      className={cn("@container flex w-full flex-col items-center gap-3", className)}
    >
      {calendar}
      {hideFooter ? null : (
        <div data-slot="availability-calendar-footer" className="flex w-full flex-col gap-3 px-3 @md:flex-row @md:items-center @md:justify-between">
          <div className="min-w-0">
            <p className="text-label tabular-nums">{summary}</p>
            {message ? (
              <p data-slot="availability-calendar-message" className="text-caption text-muted-foreground">
                {message}
              </p>
            ) : null}
            {footer}
          </div>
          {mode === "guest" && range?.from ? (
            <Button variant="link" size="sm" onClick={() => (setRange(undefined), setMessage(null))}>
              {labels.clear}
            </Button>
          ) : null}
          {mode === "host" && selected.length ? (
            <div data-slot="availability-calendar-toolbar" className="flex flex-wrap items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => onHostAction?.(selected, { type: "block" })}>
                {labels.block}
              </Button>
              <Button variant="outline" size="sm" onClick={() => onHostAction?.(selected, { type: "open" })}>
                {labels.open}
              </Button>
              <div className="flex items-center gap-2">
                <CurrencyInput aria-label={labels.price} value={price} onValueChange={setPrice} currency={currency} size="sm" groupClassName="w-28" />
                <Button size="sm" variant="secondary" disabled={price === null} onClick={() => price !== null && onHostAction?.(selected, { type: "price", price })}>
                  {labels.setPrice}
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}

/** "12 May" style short date, exported for booking summaries. */
export function formatStayDate(date: Date, locale: string, timeZone?: string): string {
  return formatDate(date, locale, { day: "numeric", month: "short", timeZone });
}
