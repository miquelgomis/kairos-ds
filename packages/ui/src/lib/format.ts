/**
 * Locale-aware formatting and parsing, on Intl only. Pure functions: pass a
 * BCP 47 locale ("en-US", "es-ES", "ar-EG") or read one from LocaleProvider.
 * Week start, hour cycle and field order come from the locale, never from
 * a hard-coded US default.
 */

export type DayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6;
export type HourCycle = "h12" | "h23";

export interface WeekInfo {
  /** First day of the week, 0 = Sunday … 6 = Saturday. */
  firstDay: DayOfWeek;
  /** Weekend days, 0 = Sunday. */
  weekend: DayOfWeek[];
  /** Days of January 1st's week that must fall in the new year for it to be week 1: 4 (ISO) or 1 (US). */
  minimalDays: 1 | 4;
}

// CLDR weekData, for engines without Intl.Locale#getWeekInfo.
const SUNDAY_FIRST = new Set(
  "AG AS BD BR BS BT BW BZ CA CN CO DM DO ET GT GU HK HN ID IL IN JM JP KE KH KR LA MH MM MO MT MX MZ NI NP PA PE PH PK PR PT PY SA SG SV TH TT TW UM US VE VI WS YE ZA ZW".split(" "),
);
const SATURDAY_FIRST = new Set("AE AF BH DJ DZ EG IQ IR JO KW LY OM QA SD SY".split(" "));
const FRIDAY_FIRST = new Set(["MV"]);
const FRI_SAT_WEEKEND = new Set("AE BH DZ EG IQ JO KW LY OM QA SA SD SY YE".split(" "));
const ISO_WEEKS = new Set(
  "AD AN AT AX BE BG CH CZ DE DK EE ES FI FJ FO FR GB GF GG GI GP GR HU IE IM IS IT JE LI LT LU MC MQ NL NO PL RE RU SE SJ SK SM VA".split(" "),
);
const RTL_LANGUAGES = new Set(["ar", "he", "fa", "ur", "ps", "sd", "ug", "yi", "dv", "ckb"]);

function localeInfo(locale: string) {
  try {
    const l = new Intl.Locale(locale).maximize();
    return { language: l.language, region: l.region ?? "US", locale: l };
  } catch {
    return { language: "en", region: "US", locale: undefined };
  }
}

/** Week start, weekend and week-numbering rule for a locale. en-US starts on Sunday, es-ES on Monday, ar-EG on Saturday. */
export function getWeekInfo(locale: string): WeekInfo {
  const { region, locale: l } = localeInfo(locale);
  const minimalDays: 1 | 4 = ISO_WEEKS.has(region) ? 4 : 1;
  const native = l as (Intl.Locale & { getWeekInfo?: () => { firstDay: number; weekend: number[] }; weekInfo?: { firstDay: number; weekend: number[] } }) | undefined;
  const info = native?.getWeekInfo?.() ?? native?.weekInfo;
  if (info) {
    return {
      firstDay: (info.firstDay % 7) as DayOfWeek,
      weekend: info.weekend.map((d) => (d % 7) as DayOfWeek),
      minimalDays,
    };
  }
  const firstDay: DayOfWeek = SUNDAY_FIRST.has(region) ? 0 : SATURDAY_FIRST.has(region) ? 6 : FRIDAY_FIRST.has(region) ? 5 : 1;
  return { firstDay, weekend: FRI_SAT_WEEKEND.has(region) ? [5, 6] : [6, 0], minimalDays };
}

/** "h12" for en-US and ar-EG, "h23" for es-ES, de-DE, ja-JP. */
export function getHourCycle(locale: string): HourCycle {
  try {
    const cycle = new Intl.DateTimeFormat(locale, { hour: "numeric" }).resolvedOptions().hourCycle;
    return cycle === "h11" || cycle === "h12" ? "h12" : "h23";
  } catch {
    return "h23";
  }
}

/** Writing direction of the locale's script. */
export function getDirection(locale: string): "ltr" | "rtl" {
  const { language, locale: l } = localeInfo(locale);
  const info = (l as (Intl.Locale & { getTextInfo?: () => { direction: string }; textInfo?: { direction: string } }) | undefined);
  const direction = info?.getTextInfo?.().direction ?? info?.textInfo?.direction;
  if (direction === "rtl" || direction === "ltr") return direction;
  return RTL_LANGUAGES.has(language) ? "rtl" : "ltr";
}

const REGION_CURRENCY: Record<string, string> = {
  US: "USD", CA: "CAD", MX: "MXN", BR: "BRL", AR: "ARS", CL: "CLP", CO: "COP", PE: "PEN",
  GB: "GBP", CH: "CHF", SE: "SEK", NO: "NOK", DK: "DKK", PL: "PLN", CZ: "CZK", HU: "HUF", RO: "RON", TR: "TRY", RU: "RUB", UA: "UAH",
  JP: "JPY", CN: "CNY", KR: "KRW", IN: "INR", ID: "IDR", TH: "THB", VN: "VND", PH: "PHP", SG: "SGD", HK: "HKD", TW: "TWD", MY: "MYR",
  AU: "AUD", NZ: "NZD", ZA: "ZAR", NG: "NGN", KE: "KES", EG: "EGP", MA: "MAD", SA: "SAR", AE: "AED", IL: "ILS", KW: "KWD", QA: "QAR",
};
const EURO = new Set("AT BE CY DE EE ES FI FR GR HR IE IT LT LU LV MT NL PT SI SK AD MC SM VA ME XK".split(" "));

/** The usual currency of the locale's region: en-US → USD, es-ES → EUR, ja-JP → JPY. Falls back to USD. */
export function getDefaultCurrency(locale: string): string {
  const { region } = localeInfo(locale);
  if (EURO.has(region)) return "EUR";
  return REGION_CURRENCY[region] ?? "USD";
}

/** Minor-unit digits of a currency: JPY 0, EUR 2, KWD 3. */
export function getCurrencyDigits(currency: string): number {
  try {
    return new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions().maximumFractionDigits ?? 2;
  } catch {
    return 2;
  }
}

/** Where the currency sign sits and what it looks like: "$" before for en-US, "€" after for es-ES. */
export function getCurrencyAffix(currency: string, locale: string, display: "symbol" | "narrowSymbol" | "code" | "name" = "symbol") {
  let parts: Intl.NumberFormatPart[];
  try {
    parts = new Intl.NumberFormat(locale, { style: "currency", currency, currencyDisplay: display }).formatToParts(1);
  } catch {
    // A code Intl can't read ("EURO") or a malformed locale: show the code as given, never throw in render.
    warnOnce(`"${String(currency)}" isn't a currency code Intl can format in "${String(locale)}"; showing the code as given.`);
    return { symbol: String(currency ?? ""), position: "prefix" as const };
  }
  const index = parts.findIndex((p) => p.type === "currency");
  const integer = parts.findIndex((p) => p.type === "integer");
  return { symbol: parts[index]?.value ?? currency, position: index < integer ? ("prefix" as const) : ("suffix" as const) };
}

export interface Separators {
  group: string;
  decimal: string;
  minus: string;
  percent: string;
  /** The locale's digits, 0 to 9 ("٠".."٩" for ar-EG). */
  digits: string[];
}

const separatorCache = new Map<string, Separators>();

export function getSeparators(locale: string): Separators {
  const cached = separatorCache.get(locale);
  if (cached) return cached;
  const parts = new Intl.NumberFormat(locale, { useGrouping: true }).formatToParts(-12345.6);
  const percentParts = new Intl.NumberFormat(locale, { style: "percent" }).formatToParts(0.5);
  const plain = new Intl.NumberFormat(locale, { useGrouping: false });
  const value: Separators = {
    group: parts.find((p) => p.type === "group")?.value ?? ",",
    decimal: parts.find((p) => p.type === "decimal")?.value ?? ".",
    minus: parts.find((p) => p.type === "minusSign")?.value ?? "-",
    percent: percentParts.find((p) => p.type === "percentSign")?.value ?? "%",
    digits: Array.from({ length: 10 }, (_, i) => plain.format(i)),
  };
  separatorCache.set(locale, value);
  return value;
}

const DIGIT_RANGES = [0x0660, 0x06f0, 0x0966, 0x09e6, 0xff10];

/** Turns Arabic-Indic, Persian, Devanagari, Bengali and full-width digits into 0–9. */
export function toLatinDigits(text: string): string {
  return text.replace(/[٠-٩۰-۹०-९০-৯０-９]/g, (ch) => {
    const code = ch.charCodeAt(0);
    const base = DIGIT_RANGES.find((b) => code >= b && code <= b + 9) ?? 0x30;
    return String(code - base);
  });
}

/** Removes bidi marks and normalises spaces, so formatted strings can be compared and parsed. */
export function stripBidi(text: string): string {
  return text.replace(/[‎‏؜‪-‮⁦-⁩]/g, "").replace(/[  ]/g, " ");
}

/**
 * Parses what a person typed, in the locale's conventions: grouping,
 * decimal separator, local digits, currency signs, units, a trailing %.
 * Returns null for empty or unreadable text.
 */
export function parseNumberInput(text: string, locale = "en", percent = false): number | null {
  const { group, decimal } = getSeparators(locale);
  let cleaned = toLatinDigits(stripBidi(text)).trim();
  const negative = /^[\s(]*[-−‐]|[-−]\s*$|\(.*\)/.test(cleaned) || cleaned.includes("−");
  // The locale's own marks, when they are neither "." nor "," (Arabic ٫ ٬), become "." and ",".
  const ownDecimal = decimal === "," ? "," : ".";
  if (decimal !== ownDecimal) cleaned = cleaned.split(decimal).join(ownDecimal);
  const ownGroup = group === "." || group === "," ? group : /^[\s'’]$/u.test(group) ? "" : ownDecimal === "." ? "," : ".";
  if (ownGroup && group !== ownGroup) cleaned = cleaned.split(group).join(ownGroup);
  // Spaces and apostrophes group thousands in any locale ("1 234", "1'234"): drop them before three digits.
  cleaned = cleaned.replace(/(\d)[\s'’](?=\d{3}(?!\d))/gu, "$1");
  // One run of digits with its marks; signs, symbols and units may surround it. "12abc34" is unreadable, not 1234.
  const runs = cleaned.match(/\d[\d.,]*|[.,]\d[\d.,]*/g);
  if (!runs || runs.length !== 1) return null;
  const plain = resolveSeparators(runs[0]!.replace(/[.,]+$/, ""), ownGroup);
  if (plain === null) return null;
  const n = Number(plain);
  if (Number.isNaN(n)) return null;
  const signed = negative ? -n : n;
  return percent ? signed / 100 : signed;
}

/**
 * Which of "." and "," is the decimal point in a run of digits, whatever the
 * locale, so a numpad dot in es-ES or a value pasted from another locale
 * keeps its size:
 * - both marks: the last one is the decimal point, the other groups ("1.234,56", "1,234.56");
 * - one mark repeated: grouping when the last group has three digits ("1.234.567", "1,00,000"), else unreadable ("1.2.3");
 * - one mark once: grouping only when it is the locale's own group separator followed by exactly
 *   three digits after a non-zero integer part ("1.234" in es-ES is 1234, "1,234" in en-US is 1234);
 *   anything else is the decimal point ("12.5" in es-ES, "12,5" in en-US, "1,5" in de-CH, "0,125" anywhere).
 * Returns the run with "." as its only mark, or null when it cannot be read.
 */
function resolveSeparators(run: string, localeGroup: string): string | null {
  const marks = run.match(/[.,]/g) ?? [];
  if (marks.length === 0) return run;
  const groupsOk = (parts: string[]) => parts.slice(1).every((p) => p.length === 2 || p.length === 3) && parts[parts.length - 1]!.length === 3;
  if (new Set(marks).size === 2) {
    const dec = run[Math.max(run.lastIndexOf("."), run.lastIndexOf(","))]!;
    const [whole = "", frac = "", ...more] = run.split(dec);
    if (more.length) return null;
    const parts = whole.split(dec === "." ? "," : ".");
    if (!parts[0] || !groupsOk(parts)) return null;
    return `${parts.join("")}.${frac}`;
  }
  const mark = marks[0]!;
  const parts = run.split(mark);
  if (parts.length > 2) return parts[0] && groupsOk(parts) ? parts.join("") : null;
  const [whole = "", frac = ""] = parts;
  if (mark === localeGroup && frac.length === 3 && /[1-9]/.test(whole)) return whole + frac;
  return `${whole || "0"}.${frac}`;
}

// ── Numbers ──────────────────────────────────────────────────────────────

const warned = new Set<string>();
/** One console warning per message, so a bad setting doesn't flood the console on every render. */
function warnOnce(message: string) {
  if (warned.has(message)) return;
  warned.add(message);
  console.warn(message);
}

/** A number in the locale, or in the runtime's default locale when the tag is malformed; never throws. */
function plainNumber(value: number, locale: string, options: Intl.NumberFormatOptions = {}): string {
  for (const tag of [locale, undefined]) {
    try {
      return new Intl.NumberFormat(tag, options).format(value);
    } catch {
      // try the next
    }
  }
  return String(value);
}

export function formatNumber(value: number, locale = "en", options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(locale, options).format(value);
}

/**
 * A number as editable text in the locale ("1,5" in de-DE): every digit it
 * has, no grouping separators, so parseNumberInput(text, locale) gives the
 * same number back. For edit drafts and copied cells.
 */
export function formatNumberInput(value: number, locale = "en"): string {
  if (!Number.isFinite(value)) return String(value);
  return new Intl.NumberFormat(locale, { useGrouping: false, maximumFractionDigits: 20 }).format(value);
}

export interface CurrencyFormatOptions extends Omit<Intl.NumberFormatOptions, "style" | "currency"> {
  /** Negative amounts in parentheses, as accountants write them: ($5.00). */
  accounting?: boolean;
  /** Short form: $1.2K, 1,2 M €. */
  compact?: boolean;
  display?: "symbol" | "narrowSymbol" | "code" | "name";
}

/** Money with the currency's own minor units (JPY 0, EUR 2, KWD 3) unless you override digits. */
export function formatCurrency(value: number, currency: string, locale = "en", options: CurrencyFormatOptions = {}): string {
  const { accounting, compact, display = "symbol", ...rest } = options;
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      currencyDisplay: display,
      currencySign: accounting ? "accounting" : "standard",
      ...(compact ? { notation: "compact", maximumFractionDigits: 1 } : {}),
      ...rest,
    }).format(value);
  } catch {
    // Invalid currency or locale: the plain number and the code as given, instead of a RangeError.
    warnOnce(`formatCurrency: "${String(currency)}" in "${String(locale)}" can't be formatted by Intl; showing the plain number and the code.`);
    const max = rest.maximumFractionDigits ?? getCurrencyDigits(currency);
    const min = rest.minimumFractionDigits ?? Math.min(max, getCurrencyDigits(currency));
    return `${plainNumber(value, locale, { ...rest, minimumFractionDigits: min, maximumFractionDigits: max })} ${String(currency ?? "")}`.trim();
  }
}

/** A ratio as a percentage, one decimal at most: 0.256 → "25.6%" (en), "25,6 %" (es, de, fr). */
export function formatPercent(ratio: number, locale = "en", options: Omit<Intl.NumberFormatOptions, "style"> = {}): string {
  return new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1, ...options }).format(ratio);
}

/** "1.2K", "3.4M", "12万" (ja). */
export function formatCompact(value: number, locale = "en", options: Omit<Intl.NumberFormatOptions, "notation"> = {}): string {
  return new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1, ...options }).format(value);
}

/** A measured quantity with its unit, through Intl: formatUnit(12, "kilometer") → "12 km". */
export function formatUnit(
  value: number,
  unit: string,
  locale = "en",
  options: Omit<Intl.NumberFormatOptions, "style" | "unit"> & { display?: "short" | "long" | "narrow" } = {},
): string {
  const { display = "short", ...rest } = options;
  try {
    return new Intl.NumberFormat(locale, { style: "unit", unit, unitDisplay: display, maximumFractionDigits: 1, ...rest }).format(value);
  } catch {
    // A unit Intl doesn't know ("furlong") or a malformed locale: the plain number and the unit as given.
    warnOnce(`formatUnit: "${String(unit)}" in "${String(locale)}" can't be formatted by Intl; showing the plain number and the unit.`);
    return `${plainNumber(value, locale, { maximumFractionDigits: 1, ...rest })} ${String(unit ?? "")}`.trim();
  }
}

/** The unit's label alone in the locale: "km", "kg", "MB", "キロメートル". A unit Intl doesn't know is returned as given. */
export function getUnitLabel(unit: string, locale = "en", display: "short" | "long" | "narrow" = "short"): string {
  try {
    const parts = new Intl.NumberFormat(locale, { style: "unit", unit, unitDisplay: display }).formatToParts(2);
    return parts.filter((p) => p.type === "unit").map((p) => p.value).join(" ") || unit;
  } catch {
    warnOnce(`getUnitLabel: "${String(unit)}" isn't a unit Intl can format in "${String(locale)}"; showing it as given.`);
    return String(unit ?? "");
  }
}

const BYTE_UNITS = ["byte", "kilobyte", "megabyte", "gigabyte", "terabyte", "petabyte"] as const;

/** File sizes in decimal units, as file managers show them: "4.8 MB", "312 kB" (de), "18 B". */
export function formatBytes(bytes: number, locale = "en", options: { display?: "short" | "long" | "narrow" } = {}): string {
  // Not a size: nothing to show (no "NaN B" or "∞ PB").
  if (!Number.isFinite(bytes)) return "";
  let n = Math.max(0, bytes);
  let i = 0;
  const digits = (value: number, unit: number) => (unit === 0 || value >= 100 ? 0 : 1);
  const rounded = (value: number, unit: number) => Number(value.toFixed(digits(value, unit)));
  // Promote on the rounded value too: 999,999 bytes is "1 MB", not "1000 kB".
  while ((n >= 1000 || rounded(n, i) >= 1000) && i < BYTE_UNITS.length - 1) {
    n /= 1000;
    i++;
  }
  // Intl prints "byte" in full even in short form; "B" is the universal symbol.
  if (i === 0) return `${new Intl.NumberFormat(locale).format(n)} B`;
  return new Intl.NumberFormat(locale, {
    style: "unit",
    unit: BYTE_UNITS[i],
    unitDisplay: options.display ?? "short",
    maximumFractionDigits: digits(n, i),
  }).format(n);
}

// ── Dates and times ──────────────────────────────────────────────────────

/**
 * A date range with any invalid end (Invalid Date, NaN) dropped; the same
 * object when both ends are fine, undefined when neither end is left.
 */
export function toValidRange(range: { from: Date | undefined; to?: Date } | undefined): { from: Date | undefined; to?: Date } | undefined {
  if (!range) return range;
  const fromOk = !range.from || isValidDate(range.from);
  const toOk = !range.to || isValidDate(range.to);
  if (fromOk && toOk) return range;
  const from = fromOk ? range.from : undefined;
  const to = toOk ? range.to : undefined;
  return from || to ? { from, to } : undefined;
}

/**
 * A time of day ({ hour, minute }) reduced to a usable value or null: NaN,
 * fractional or out-of-range hours and minutes become null. undefined stays undefined.
 */
export function toValidTime<T extends { hour: number; minute: number }>(time: T | null | undefined): T | null | undefined {
  if (time === undefined || time === null) return time;
  const { hour, minute } = time;
  if (!Number.isInteger(hour) || !Number.isInteger(minute) || hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;
  return time;
}

/** True for a Date (or epoch ms) that names a real instant; false for Invalid Date, NaN and anything else. */
export function isValidDate(date: unknown): date is Date | number {
  if (date instanceof Date) return !Number.isNaN(date.getTime());
  return typeof date === "number" && Number.isFinite(date);
}

/**
 * A date input reduced to a usable Date or null: Invalid Date, NaN and
 * unparsable strings become null, so a control renders empty instead of
 * throwing. undefined stays undefined (a prop that was not passed).
 */
export function toValidDate(date: Date | number | string | null | undefined): Date | null | undefined {
  if (date === undefined) return undefined;
  if (date === null) return null;
  const d = date instanceof Date ? date : new Date(date);
  return Number.isNaN(d.getTime()) ? null : d;
}

export type DateStyle = "short" | "medium" | "long" | "full";

export interface DateFormatOptions extends Intl.DateTimeFormatOptions {
  /** Shortcut for dateStyle. */
  style?: DateStyle;
}

function dateOptions(options: DateFormatOptions | DateStyle | undefined, kind: "date" | "time" | "both"): Intl.DateTimeFormatOptions {
  const o: DateFormatOptions = typeof options === "string" ? { style: options } : { ...options };
  const { style, ...rest } = o;
  const hasFields = ["year", "month", "day", "weekday", "hour", "minute", "second", "dateStyle", "timeStyle", "era"].some((k) => k in rest);
  if (hasFields) return rest;
  if (kind === "date") return { dateStyle: style ?? "medium", ...rest };
  if (kind === "time") return { timeStyle: style === "full" || style === "long" ? "medium" : "short", ...rest };
  return { dateStyle: style ?? "medium", timeStyle: "short", ...rest };
}

/** "Nov 23, 2026" (en-US), "23 nov 2026" (es-ES), "2026/11/23" (ja-JP, short). */
export function formatDate(date: Date | number, locale = "en", options?: DateFormatOptions | DateStyle): string {
  if (!isValidDate(date)) return "";
  return new Intl.DateTimeFormat(locale, dateOptions(options, "date")).format(date);
}

/** "1:05 PM" (en-US), "13:05" (es-ES). Pass hourCycle to override the locale. */
export function formatTime(date: Date | number, locale = "en", options?: DateFormatOptions & { hourCycle?: "h11" | "h12" | "h23" | "h24" }): string {
  if (!isValidDate(date)) return "";
  const o = dateOptions(options, "time");
  if (options?.hourCycle && "timeStyle" in o) {
    const { timeStyle, ...rest } = o;
    return new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit", ...(timeStyle === "medium" ? { second: "2-digit" } : {}), ...rest }).format(date);
  }
  return new Intl.DateTimeFormat(locale, o).format(date);
}

/**
 * "2026-11-23": the calendar date for <time dateTime>, in the given zone or,
 * by default, the runtime's local zone (the same day formatDate prints).
 * Unlike toISOString().slice(0, 10), a local-midnight date stays on its day.
 */
export function toIsoDate(date: Date | number, timeZone?: string): string {
  if (!isValidDate(date)) return "";
  return new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit", timeZone }).format(date);
}

const wallFormats = new Map<string, Intl.DateTimeFormat>();
const warnedZones = new Set<string>();
const validZones = new Set<string>();

/**
 * An IANA zone Intl can use, or undefined (the device's zone) for one it
 * can't ("Foo/Bar"), with a console warning once per zone, instead of a
 * RangeError in the first component that formats. undefined stays undefined.
 */
export function usableTimeZone(timeZone: string | undefined | null): string | undefined {
  if (!timeZone || typeof timeZone !== "string") return undefined;
  if (validZones.has(timeZone)) return timeZone;
  if (warnedZones.has(timeZone)) return undefined;
  try {
    // Only constructed to see whether Intl accepts the zone; never formats.
    new Intl.DateTimeFormat("en-US", { timeZone, hourCycle: "h23" });
    validZones.add(timeZone);
    return timeZone;
  } catch {
    warnedZones.add(timeZone);
    console.warn(`Kairos: "${timeZone}" isn't an IANA time zone; using the device's zone.`);
    return undefined;
  }
}

/** Epoch ms of UTC fields; unlike Date.UTC, years 0–99 stay those years (not 1900–1999). */
function utcFields(year: number, month: number, day: number, hours: number, minutes: number, seconds: number, ms: number): number {
  const d = new Date(0);
  d.setUTCFullYear(year, month, day);
  d.setUTCHours(hours, minutes, seconds, ms);
  return d.getTime();
}

/** A local Date from its fields; unlike the Date constructor, years 0–99 stay those years (not 1900–1999). */
export function localDate(year: number, monthIndex: number, day = 1, hours = 0, minutes = 0): Date {
  const d = new Date(2000, 0, 1);
  d.setFullYear(year, monthIndex, day);
  d.setHours(hours, minutes, 0, 0);
  return d;
}

/**
 * The wall-clock time of an instant in a time zone, as a local Date: its
 * getHours(), getDate()… read what a clock in `timeZone` shows. Lets a control
 * that edits local fields edit another zone's time. Without a zone, the date as is.
 */
export function toZonedWallTime(date: Date, timeZoneProp: string | undefined): Date {
  const timeZone = usableTimeZone(timeZoneProp);
  if (!timeZone || !isValidDate(date)) return date;
  let format = wallFormats.get(timeZone);
  if (!format) {
    format = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
    });
    wallFormats.set(timeZone, format);
  }
  const parts: Record<string, number> = {};
  for (const part of format.formatToParts(date)) if (part.type !== "literal") parts[part.type] = Number(part.value);
  const wall = new Date(0);
  wall.setFullYear(parts.year ?? 1970, (parts.month ?? 1) - 1, parts.day ?? 1);
  wall.setHours(parts.hour ?? 0, parts.minute ?? 0, parts.second ?? 0, date.getMilliseconds());
  return wall;
}

/**
 * The instant at which a clock in `timeZone` shows the local fields of `wall`:
 * the inverse of toZonedWallTime. A time in a skipped hour (spring forward)
 * lands just after the gap; one in a repeated hour, on one of its two
 * instants. Without a zone, `wall` as is.
 */
export function fromZonedWallTime(wall: Date, timeZoneProp: string | undefined): Date {
  const timeZone = usableTimeZone(timeZoneProp);
  if (!timeZone || !isValidDate(wall)) return wall;
  const fields = utcFields(
    wall.getFullYear(),
    wall.getMonth(),
    wall.getDate(),
    wall.getHours(),
    wall.getMinutes(),
    wall.getSeconds(),
    wall.getMilliseconds(),
  );
  const offsetAt = (instant: number) => {
    const shown = toZonedWallTime(new Date(instant), timeZone);
    return (
      utcFields(
        shown.getFullYear(),
        shown.getMonth(),
        shown.getDate(),
        shown.getHours(),
        shown.getMinutes(),
        shown.getSeconds(),
        shown.getMilliseconds(),
      ) - instant
    );
  };
  const first = fields - offsetAt(fields);
  const second = fields - offsetAt(first);
  // The candidate whose clock shows the asked fields; in a skipped hour neither does, so the later one.
  const exact = [first, second].filter((instant) => instant + offsetAt(instant) === fields);
  return new Date(exact.length > 0 ? Math.min(...exact) : Math.max(first, second));
}

/**
 * The value a date control puts in its hidden form input. At day granularity
 * the local calendar date ("2026-12-15", the day the person picked, whatever
 * their offset from UTC); at minute granularity the ISO instant in UTC.
 */
export function hiddenDateValue(date: Date | null | undefined, granularity: "day" | "minute" = "day"): string {
  if (!date || !isValidDate(date)) return "";
  if (granularity === "minute") return date.toISOString();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${String(date.getFullYear()).padStart(4, "0")}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function formatDateTime(date: Date | number, locale = "en", options?: DateFormatOptions | DateStyle): string {
  if (!isValidDate(date)) return "";
  return new Intl.DateTimeFormat(locale, dateOptions(options, "both")).format(date);
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY_MS = 24 * HOUR;

/** "in 3 days", "yesterday", "hace 2 horas". Picks the largest unit that reads naturally. */
export function formatRelativeTime(
  date: Date | number,
  locale = "en",
  options: { now?: Date | number; numeric?: "auto" | "always"; style?: "long" | "short" | "narrow" } = {},
): string {
  const now = new Date(options.now ?? Date.now()).valueOf();
  const diff = new Date(date).valueOf() - now;
  if (!Number.isFinite(diff)) return "";
  const abs = Math.abs(diff);
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: options.numeric ?? "auto", style: options.style ?? "long" });
  if (abs < 45_000) return rtf.format(Math.round(diff / 1000), "second");
  if (abs < 45 * MINUTE) return rtf.format(Math.round(diff / MINUTE), "minute");
  if (abs < 22 * HOUR) return rtf.format(Math.round(diff / HOUR), "hour");
  if (abs < 7 * DAY_MS) return rtf.format(Math.round(diff / DAY_MS), "day");
  if (abs < 30 * DAY_MS) return rtf.format(Math.round(diff / (7 * DAY_MS)), "week");
  if (abs < 365 * DAY_MS) return rtf.format(Math.round(diff / (30 * DAY_MS)), "month");
  return rtf.format(Math.round(diff / (365 * DAY_MS)), "year");
}

/** When the relative label next changes, in ms: drives RelativeTime's refresh. */
export function relativeTimeRefreshInterval(date: Date | number, now: number = Date.now()): number {
  const abs = Math.abs(new Date(date).valueOf() - now);
  // An invalid date never changes label: refresh rarely.
  if (!Number.isFinite(abs)) return HOUR;
  if (abs < MINUTE) return 1000;
  if (abs < HOUR) return 30_000;
  if (abs < DAY_MS) return 5 * MINUTE;
  return HOUR;
}

/** "Nov 3 – 9, 2026", "3–9 nov 2026": shared parts are written once, via Intl formatRange. */
export function formatDateRange(from: Date | number, to: Date | number, locale = "en", options?: DateFormatOptions | DateStyle): string {
  if (!isValidDate(from) || !isValidDate(to)) return isValidDate(from) ? formatDate(from, locale, options) : isValidDate(to) ? formatDate(to, locale, options) : "";
  const dtf = new Intl.DateTimeFormat(locale, dateOptions(options, "date"));
  // Node and browsers disagree on the spaces around the range dash (plain vs thin vs
  // narrow no-break), which breaks hydration. Normalise to thin spaces everywhere.
  return dtf.formatRange(from, to).replace(/[\s\u2009\u202f]*([–-])[\s\u2009\u202f]*/g, (match, dash: string) => (/\s|\u2009|\u202f/.test(match) ? `\u2009${dash}\u2009` : dash));
}

/** "A, B, and C" (en), "A, B y C" (es), "A、B、C" (ja). */
export function formatList(items: readonly string[], locale = "en", options: { type?: "conjunction" | "disjunction" | "unit"; style?: "long" | "short" | "narrow" } = {}): string {
  return new Intl.ListFormat(locale, { type: options.type ?? "conjunction", style: options.style ?? "long" }).format(items);
}

/** Short time-zone name for display next to a time: "CET", "GMT+1", "PST". */
export function formatTimeZone(date: Date | number, locale = "en", timeZone?: string, style: "short" | "long" | "shortGeneric" | "longGeneric" | "shortOffset" = "short"): string {
  if (!isValidDate(date)) return "";
  const parts = new Intl.DateTimeFormat(locale, { timeZone, timeZoneName: style }).formatToParts(date);
  return parts.find((p) => p.type === "timeZoneName")?.value ?? "";
}

export type DateSegmentType = "year" | "month" | "day" | "hour" | "minute" | "dayPeriod";

/**
 * Order and separators of a date's typed fields in a locale:
 * en-US → month / day / year, es-ES → day / month / year, ja-JP → year / month / day.
 */
export function getDateFieldOrder(
  locale: string,
  granularity: "day" | "minute" | "time" = "day",
  hourCycle?: HourCycle,
): { type: DateSegmentType | "literal"; value: string }[] {
  const opts: Intl.DateTimeFormatOptions =
    granularity === "time"
      ? { hour: "2-digit", minute: "2-digit" }
      : granularity === "minute"
        ? { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }
        : { year: "numeric", month: "2-digit", day: "2-digit" };
  if (hourCycle && granularity !== "day") opts.hourCycle = hourCycle;
  const parts = new Intl.DateTimeFormat(locale, opts).formatToParts(new Date(2026, 10, 23, 13, 5));
  const out: { type: DateSegmentType | "literal"; value: string }[] = [];
  for (const p of parts) {
    if (p.type === "year" || p.type === "month" || p.type === "day" || p.type === "hour" || p.type === "minute" || p.type === "dayPeriod") {
      out.push({ type: p.type, value: p.value });
    } else {
      const text = stripBidi(p.value);
      const prev = out[out.length - 1];
      if (prev?.type === "literal") prev.value += text;
      else out.push({ type: "literal", value: text });
    }
  }
  return out;
}

/** Month names in the locale, January first. */
export function getMonthNames(locale = "en", style: "long" | "short" | "narrow" = "long"): string[] {
  const dtf = new Intl.DateTimeFormat(locale, { month: style, timeZone: "UTC" });
  return Array.from({ length: 12 }, (_, m) => dtf.format(Date.UTC(2026, m, 15)));
}

/** Weekday names in the locale, starting on the locale's first day unless `firstDay` is given. */
export function getWeekdayNames(locale = "en", style: "long" | "short" | "narrow" = "short", firstDay?: DayOfWeek): string[] {
  const start = firstDay ?? getWeekInfo(locale).firstDay;
  const dtf = new Intl.DateTimeFormat(locale, { weekday: style, timeZone: "UTC" });
  // 2026-11-01 is a Sunday.
  return Array.from({ length: 7 }, (_, i) => dtf.format(Date.UTC(2026, 10, 1 + ((start + i) % 7))));
}

/**
 * Week of the year under a locale's rules: ISO 8601 (Monday start, week 1
 * holds Jan 4th) for most of Europe, US style (Sunday start, week 1 holds
 * Jan 1st) for the US. Returns the week-numbering year too.
 */
export function getWeekNumber(date: Date, firstDay: DayOfWeek = 1, minimalDays: 1 | 4 = 4): { week: number; year: number } {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const startOfWeek = (x: Date) => {
    const diff = (x.getDay() - firstDay + 7) % 7;
    return new Date(x.getFullYear(), x.getMonth(), x.getDate() - diff);
  };
  const weekOneStart = (year: number) => {
    // Week 1 is the week containing January `minimalDays`.
    return startOfWeek(new Date(year, 0, minimalDays));
  };
  let year = d.getFullYear();
  if (d < weekOneStart(year)) year -= 1;
  else if (d >= weekOneStart(year + 1)) year += 1;
  const days = Math.round((startOfWeek(d).getTime() - weekOneStart(year).getTime()) / 86_400_000);
  return { week: Math.floor(days / 7) + 1, year };
}

/** The localised name of a date field ("month", "mes", "Monat", "月"), via Intl.DisplayNames. */
export function getFieldName(field: DateSegmentType | "week" | "weekOfYear", locale = "en"): string {
  const key = field === "week" ? "weekOfYear" : field;
  try {
    return new Intl.DisplayNames(locale, { type: "dateTimeField" }).of(key) ?? field;
  } catch {
    return field;
  }
}
