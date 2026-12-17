/**
 * Pure helpers of the date and time pickers: presets, value formatters and
 * validators. No React and no "use client", so a Server Component can call
 * them and pass what they return to a picker. DatePicker, DateRangePicker,
 * MonthPicker, WeekPicker, TimePicker and TimeRangePicker re-export them, so
 * importing from a component path keeps working (in client code).
 */
import type { DateRange } from "react-day-picker";
import { formatList, formatUnit, getWeekNumber, isValidDate, localDate, toValidTime, type DayOfWeek, type HourCycle } from "./format.ts";

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d: Date, days: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + days);

// ── Presets ──────────────────────────────────────────────────────────────

/**
 * A day computed from the clock when the picker shows it, as plain data: a
 * Server Component can pass it to a client picker (a function can't cross).
 */
export type RelativeDate = { relative: "today" | "yesterday" | "tomorrow" } | { relative: "days"; days: number };

/** A range computed from the clock when the picker shows it, as plain data (see RelativeDate). */
export type RelativeDateRange =
  | { relative: "today" | "thisMonth" | "lastMonth" | "yearToDate" }
  | { relative: "lastDays"; days: number };

/**
 * A one-click choice next to the calendar. `value` is a fixed value, a named
 * relative value (`{ relative: "today" }`, what datePresets and
 * dateRangePresets build: serialisable, so a Server Component can pass it),
 * or a function, read when the picker shows it (client components only).
 */
export interface DatePreset<T> {
  label: string;
  value: T | (() => T) | (T extends Date ? RelativeDate : RelativeDateRange);
}

/** A whole number of days, at least 1; anything else (0, -3, NaN, 2.5) is read as the nearest that is. */
function dayCount(days: number): number {
  return Number.isFinite(days) ? Math.max(1, Math.round(days)) : 1;
}

/** A whole number of days (may be negative); NaN and Infinity read as 0. */
function dayOffset(days: number): number {
  return Number.isFinite(days) ? Math.round(days) : 0;
}

function isRelative(value: unknown): value is { relative: string; days?: number } {
  return typeof value === "object" && value !== null && !(value instanceof Date) && typeof (value as { relative?: unknown }).relative === "string";
}

function relativeDate(v: { relative: string; days?: number }, now: Date): Date {
  const today = startOfDay(now);
  switch (v.relative) {
    case "yesterday":
      return addDays(today, -1);
    case "tomorrow":
      return addDays(today, 1);
    case "days":
      return addDays(today, dayOffset(v.days ?? 0));
    default:
      return today;
  }
}

function relativeRange(v: { relative: string; days?: number }, now: Date): DateRange {
  const today = startOfDay(now);
  switch (v.relative) {
    case "lastDays":
      return { from: addDays(today, -(dayCount(v.days ?? 1) - 1)), to: today };
    case "thisMonth":
      return { from: new Date(today.getFullYear(), today.getMonth(), 1), to: today };
    case "lastMonth":
      return { from: new Date(today.getFullYear(), today.getMonth() - 1, 1), to: new Date(today.getFullYear(), today.getMonth(), 0) };
    case "yearToDate":
      return { from: new Date(today.getFullYear(), 0, 1), to: today };
    default:
      return { from: today, to: today };
  }
}

/**
 * The value of a preset now: a function is called, a named relative value
 * (`{ relative: "lastDays", days: 7 }`) is read from the clock, anything else
 * is returned as is. Pass `kind` for a relative value ("range" for a
 * DateRange preset); without it, the range names resolve to ranges.
 */
export function resolvePreset<T>(value: T | (() => T) | RelativeDate | RelativeDateRange, kind?: "date" | "range", now: Date = new Date()): T {
  if (typeof value === "function") return (value as () => T)();
  if (isRelative(value)) {
    const asRange = kind === "range" || (kind === undefined && ["lastDays", "thisMonth", "lastMonth", "yearToDate"].includes(value.relative));
    return (asRange ? relativeRange(value, now) : relativeDate(value, now)) as T;
  }
  return value as T;
}

/** Ready-made DatePicker presets, as plain data (a Server Component can pass them). Each takes an optional label. */
export const datePresets = {
  today: (label = "Today"): DatePreset<Date> => ({ label, value: { relative: "today" } }),
  yesterday: (label = "Yesterday"): DatePreset<Date> => ({ label, value: { relative: "yesterday" } }),
  tomorrow: (label = "Tomorrow"): DatePreset<Date> => ({ label, value: { relative: "tomorrow" } }),
  /** `days` from today: 3 is in three days, -7 a week ago. */
  inDays: (days: number, label?: string): DatePreset<Date> => {
    const n = dayOffset(days);
    return { label: label ?? (n < 0 ? `${-n} days ago` : `In ${n} days`), value: { relative: "days", days: n } };
  },
};

/**
 * Ready-made DateRangePicker presets, as plain data, so "today" is read when
 * the picker shows them and a Server Component can pass them. Each takes an
 * optional label for translation.
 */
export const dateRangePresets = {
  today: (label = "Today"): DatePreset<DateRange> => ({ label, value: { relative: "today" } }),
  /** The last `days` days, today included. A count below 1 (0, -3, NaN) is read as 1: never an inverted range. */
  lastDays: (days: number, label?: string): DatePreset<DateRange> => {
    const n = dayCount(days);
    return { label: label ?? `Last ${n} days`, value: { relative: "lastDays", days: n } };
  },
  thisMonth: (label = "This month"): DatePreset<DateRange> => ({ label, value: { relative: "thisMonth" } }),
  lastMonth: (label = "Last month"): DatePreset<DateRange> => ({ label, value: { relative: "lastMonth" } }),
  yearToDate: (label = "Year to date"): DatePreset<DateRange> => ({ label, value: { relative: "yearToDate" } }),
};

/** A range in order: invalid ends dropped, a start after the end swapped. */
export function orderRange(range: DateRange | undefined): DateRange | undefined {
  if (!range) return range;
  const from = range.from && isValidDate(range.from) ? range.from : undefined;
  const to = range.to && isValidDate(range.to) ? range.to : undefined;
  if (from && to && from > to) return { from: to, to: from };
  if (from === range.from && to === range.to) return range;
  return from || to ? { from, to } : undefined;
}

// ── Months ───────────────────────────────────────────────────────────────

/** A calendar month. `month` is 1–12. */
export interface MonthValue {
  year: number;
  month: number;
}

/** A month with a NaN, fractional or out-of-range year (1–9999) or month (1–12) is read as no month (null). */
export function toValidMonth(v: MonthValue | null | undefined): MonthValue | null | undefined {
  if (v === undefined || v === null) return v;
  return Number.isInteger(v.year) && Number.isInteger(v.month) && v.year >= 1 && v.year <= 9999 && v.month >= 1 && v.month <= 12 ? v : null;
}

/** The first day of a month as a local Date; years 1–99 stay those years. */
export function monthDate(value: MonthValue): Date {
  return localDate(value.year, value.month - 1, 1);
}

/** "2026-03" ("0999-03" for year 999): the hidden-input form of a MonthValue. */
export function monthValueString(value: MonthValue | null | undefined): string {
  if (!toValidMonth(value)) return "";
  return `${String(value!.year).padStart(4, "0")}-${String(value!.month).padStart(2, "0")}`;
}

/** Formats a MonthValue: "November 2026", "noviembre de 2026". "" for an invalid month. */
export function formatMonthValue(value: MonthValue, locale = "en"): string {
  if (!toValidMonth(value)) return "";
  return new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" }).format(monthDate(value));
}

// ── Weeks ────────────────────────────────────────────────────────────────

/** A week under the locale's rules: ISO weeks (Monday, week 1 holds Jan 4) in most of Europe, US weeks (Sunday, week 1 holds Jan 1) in the US. */
export interface WeekValue {
  /** Week-numbering year: may differ from the calendar year at the edges. */
  year: number;
  week: number;
  /** First and last day of the week. */
  from: Date;
  to: Date;
}

/** How many weeks the week-numbering `year` has under the rules: 52 or 53. */
export function weeksInYear(year: number, weekStartsOn: DayOfWeek = 1, firstWeekContainsDate: 1 | 4 = 4): number {
  // A day one week before week 1 of the next year is in this year's last week.
  return getWeekNumber(localDate(year + 1, 0, firstWeekContainsDate - 7), weekStartsOn, firstWeekContainsDate).week;
}

/**
 * The week containing `date`, under the given (or ISO) rules. An invalid
 * date gives a WeekValue with NaN fields, which WeekPicker reads as no week.
 */
export function getWeekOf(date: Date, weekStartsOn: DayOfWeek = 1, firstWeekContainsDate: 1 | 4 = 4): WeekValue {
  const day = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const offset = (day.getDay() - weekStartsOn + 7) % 7;
  const from = new Date(day.getFullYear(), day.getMonth(), day.getDate() - offset);
  const to = new Date(from.getFullYear(), from.getMonth(), from.getDate() + 6);
  const { week, year } = getWeekNumber(day, weekStartsOn, firstWeekContainsDate);
  return { year, week, from, to };
}

/**
 * A WeekValue that names a real week, or null: an integer year (1–9999), an
 * integer week from 1 to the year's last (53 only when the year has it under
 * the rules), and valid `from` ≤ `to`. undefined stays undefined.
 */
export function toValidWeek(
  w: WeekValue | null | undefined,
  weekStartsOn: DayOfWeek = 1,
  firstWeekContainsDate: 1 | 4 = 4,
): WeekValue | null | undefined {
  if (w === undefined || w === null) return w;
  if (!isValidDate(w.from) || !isValidDate(w.to) || w.from > w.to) return null;
  if (!Number.isInteger(w.year) || w.year < 1 || w.year > 9999 || !Number.isInteger(w.week) || w.week < 1) return null;
  if (w.week <= 52) return w;
  // Week 53 only in a year that has it: under the given rules, or ISO's (getWeekOf's default).
  return w.week === 53 && (weeksInYear(w.year, weekStartsOn, firstWeekContainsDate) === 53 || weeksInYear(w.year) === 53) ? w : null;
}

// ── Times ────────────────────────────────────────────────────────────────

/** Formats a time of day ({ hour, minute }) in the locale: "1:30 PM" (en-US), "13:30" (es-ES). "" for an invalid time. */
export function formatTimeValue(time: { hour: number; minute: number }, locale = "en", hourCycle?: HourCycle): string {
  if (!toValidTime(time)) return "";
  return new Intl.DateTimeFormat(locale, {
    hour: "numeric",
    minute: "2-digit",
    ...(hourCycle ? { hourCycle } : {}),
  }).format(new Date(2026, 0, 1, time.hour, time.minute));
}

/**
 * "8 h 30 min" in the locale, via Intl.DurationFormat where available.
 * Rounded to whole minutes; a negative span gets a leading minus ("-1 h 30 min");
 * NaN and Infinity give "".
 */
export function formatTimeSpan(minutes: number, locale = "en"): string {
  if (typeof minutes !== "number" || !Number.isFinite(minutes)) return "";
  const total = Math.round(Math.abs(minutes));
  const sign = minutes < 0 && total > 0 ? "-" : "";
  const hours = Math.floor(total / 60);
  const mins = total % 60;
  const DurationFormat = (Intl as unknown as { DurationFormat?: new (l: string, o: object) => { format(d: object): string } }).DurationFormat;
  if (DurationFormat) return sign + new DurationFormat(locale, { style: "narrow" }).format({ hours, minutes: mins });
  const parts = [hours ? formatUnit(hours, "hour", locale, { display: "narrow" }) : "", mins || !hours ? formatUnit(mins, "minute", locale, { display: "narrow" }) : ""];
  return sign + formatList(parts.filter(Boolean), locale, { type: "unit", style: "narrow" });
}
