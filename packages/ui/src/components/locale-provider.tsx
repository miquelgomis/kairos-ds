"use client";

import * as React from "react";
import { Direction } from "radix-ui";
import {
  getDefaultCurrency,
  getDirection,
  getHourCycle,
  getWeekInfo,
  usableTimeZone,
  type DayOfWeek,
  type HourCycle,
} from "../lib/format.ts";

// The most used helpers, re-exported for client code that imports "@kairos-ds/ui/locale-provider". This module
// is "use client", so a Server Component gets client references from here: the package root ("@kairos-ds/ui")
// exports the same names straight from lib/format (see areas/forms-inputs.ts), and so does "@kairos-ds/ui/lib/format".
export {
  formatCompact,
  formatCurrency,
  formatDate,
  formatDateRange,
  formatDateTime,
  toIsoDate,
  formatList,
  formatNumber,
  formatPercent,
  formatRelativeTime,
  formatTime,
  formatTimeZone,
  formatUnit,
  getCurrencyDigits,
  getDateFieldOrder,
  getDefaultCurrency,
  getHourCycle,
  getMonthNames,
  getWeekInfo,
  getWeekNumber,
  getWeekdayNames,
  parseNumberInput,
  type DayOfWeek,
  type HourCycle,
  type WeekInfo,
} from "../lib/format.ts";

export interface LocaleContextValue {
  /** BCP 47 tag: "en-US", "es-ES", "ja-JP", "ar-EG". */
  locale: string;
  /** ISO 4217 code used by currency components when they get none. */
  currency: string;
  /** IANA zone for date and time display. undefined = the device's zone. */
  timeZone: string | undefined;
  /** 0 = Sunday … 6 = Saturday. */
  weekStartsOn: DayOfWeek;
  /** Weekend days, 0 = Sunday. */
  weekend: DayOfWeek[];
  /** 4 for ISO week numbers (most of Europe), 1 for US week numbers. */
  firstWeekContainsDate: 1 | 4;
  hourCycle: HourCycle;
  dir: "ltr" | "rtl";
}

export interface LocaleProviderProps {
  /** BCP 47 tag. Default "en-US". */
  locale?: string;
  /** Default: the usual currency of the locale's region (en-US → USD, es-ES → EUR). */
  currency?: string;
  timeZone?: string;
  /** Override the locale's first day of the week (0 = Sunday). */
  weekStartsOn?: DayOfWeek;
  /** Override the locale's week numbering. */
  firstWeekContainsDate?: 1 | 4;
  /** Override 12/24-hour time. */
  hourCycle?: HourCycle;
  children?: React.ReactNode;
}

/**
 * A usable BCP 47 tag: "es_ES" becomes "es-ES"; a tag Intl can't read falls back to en-US
 * (with a console warning) instead of throwing a RangeError in the first component that formats.
 */
function usableLocale(tag: string | undefined): string {
  if (!tag) return "en-US";
  const dashed = tag.replace(/_/g, "-");
  try {
    return Intl.getCanonicalLocales(dashed)[0] ?? "en-US";
  } catch {
    console.warn(`LocaleProvider: "${tag}" isn't a BCP 47 locale; using en-US.`);
    return "en-US";
  }
}

const warnedCurrencies = new Set<string>();

/**
 * An ISO 4217 code Intl can format, upper-cased ("eur" → "EUR"), or the
 * locale's own currency (with a console warning, once per code) for one it
 * can't ("EURO", "EU", ""), instead of a RangeError in the first Price or
 * CurrencyInput under the provider.
 */
function usableCurrency(code: string | undefined, locale: string): string {
  const fallback = getDefaultCurrency(locale);
  if (code === undefined || code === null) return fallback;
  const upper = String(code).trim().toUpperCase();
  try {
    if (!/^[A-Z]{3}$/.test(upper)) throw new RangeError(upper);
    new Intl.NumberFormat(locale, { style: "currency", currency: upper });
    return upper;
  } catch {
    if (!warnedCurrencies.has(String(code))) {
      warnedCurrencies.add(String(code));
      console.warn(`LocaleProvider: "${String(code)}" isn't an ISO 4217 currency code; using ${fallback}.`);
    }
    return fallback;
  }
}

const warnedSettings = new Set<string>();

/**
 * A week or hour setting as given when it is one of its allowed values, else the locale's own (with a
 * console warning, once per value): a cast or stored "h99" or 7 never reaches Intl or the calendars.
 */
function usableSetting<T>(name: string, value: unknown, check: (value: unknown) => T | undefined, fallback: T): T {
  if (value === undefined || value === null) return fallback;
  const usable = check(value);
  if (usable !== undefined) return usable;
  const key = `${name}:${String(value)}`;
  if (!warnedSettings.has(key)) {
    warnedSettings.add(key);
    console.warn(`LocaleProvider: ${name} "${String(value)}" isn't valid; using the locale's ${String(fallback)}.`);
  }
  return fallback;
}

export function resolveLocale(options: Omit<LocaleProviderProps, "children"> = {}): LocaleContextValue {
  const locale = usableLocale(options.locale);
  const week = getWeekInfo(locale);
  return {
    locale,
    currency: usableCurrency(options.currency, locale),
    // A zone Intl can't read ("Foo/Bar") falls back to the device's, with a warning, instead of throwing.
    timeZone: usableTimeZone(options.timeZone),
    weekStartsOn: usableSetting("weekStartsOn", options.weekStartsOn, (v) => (Number.isInteger(v) && (v as number) >= 0 && (v as number) <= 6 ? (v as DayOfWeek) : undefined), week.firstDay),
    weekend: week.weekend,
    firstWeekContainsDate: usableSetting("firstWeekContainsDate", options.firstWeekContainsDate, (v) => (v === 1 || v === 4 ? v : undefined), week.minimalDays),
    // "h11"/"h24" are the same 12/24-hour choice as "h12"/"h23"; anything else would throw in the first time format.
    hourCycle: usableSetting(
      "hourCycle",
      options.hourCycle,
      (v) => (v === "h12" || v === "h11" ? "h12" : v === "h23" || v === "h24" ? "h23" : undefined),
      getHourCycle(locale),
    ),
    dir: getDirection(locale),
  };
}

const defaultLocale = resolveLocale();
const LocaleContext = React.createContext<LocaleContextValue>(defaultLocale);

/**
 * Sets the locale every date, time, number and currency component reads:
 * formats, separators, first day of the week, week numbering, 12/24 h.
 * It does not render an element; set lang and dir on your own root. Radix
 * parts (menus, submenus, tabs, sliders) follow its direction for their
 * arrow keys.
 */
export function LocaleProvider({ children, ...options }: LocaleProviderProps) {
  const { locale, currency, timeZone, weekStartsOn, firstWeekContainsDate, hourCycle } = options;
  const value = React.useMemo(
    () => resolveLocale({ locale, currency, timeZone, weekStartsOn, firstWeekContainsDate, hourCycle }),
    [locale, currency, timeZone, weekStartsOn, firstWeekContainsDate, hourCycle],
  );
  return (
    <LocaleContext value={value}>
      <ProvidedContext value>
        <Direction.DirectionProvider dir={value.dir}>{children}</Direction.DirectionProvider>
      </ProvidedContext>
    </LocaleContext>
  );
}

const ProvidedContext = React.createContext(false);

/** The nearest LocaleProvider's currency, or undefined without a provider (so a component keeps its own default). */
export function useProvidedCurrency(): string | undefined {
  const provided = React.useContext(ProvidedContext);
  const { currency } = React.useContext(LocaleContext);
  return provided ? currency : undefined;
}

/**
 * The nearest LocaleProvider's settings, or en-US defaults. Pass a locale to override just the tag:
 * formats, week and direction follow it, while the currency and time zone stay the provider's
 * (a price in euros is still in euros when shown in another language).
 */
export function useLocale(override?: string): LocaleContextValue {
  const context = React.useContext(LocaleContext);
  return React.useMemo(
    () => (override && override !== context.locale ? { ...resolveLocale({ locale: override, timeZone: context.timeZone }), currency: context.currency } : context),
    [override, context],
  );
}
