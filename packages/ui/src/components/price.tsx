"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { getDefaultCurrency } from "../lib/format.ts";
import { useLocale, useProvidedCurrency } from "./locale-provider.tsx";

export interface PriceFormatOptions {
  /** ISO 4217 code. Default "EUR". */
  currency?: string;
  /**
   * BCP 47 locale. `<Price>` defaults to the nearest LocaleProvider (en-US without one);
   * `formatPrice()` defaults to "en-US". Never the runtime locale, so server and client render the same text.
   */
  locale?: string;
  /** "symbol" (€), "narrowSymbol" ($ not US$), "code" (EUR) or "name". Default "symbol". */
  currencyDisplay?: Intl.NumberFormatOptions["currencyDisplay"];
  /** Drop ".00" on whole amounts: €120 instead of €120.00. Default false. */
  trimZeros?: boolean;
}

const formatters = new Map<string, Intl.NumberFormat>();

/** The same default LocaleProvider uses: a fixed tag keeps server and client output identical. */
const DEFAULT_LOCALE = "en-US";

const warnedPriceOptions = new Set<string>();

function warnOnce(message: string) {
  if (warnedPriceOptions.has(message)) return;
  warnedPriceOptions.add(message);
  console.warn(message);
}

/** Whether Intl can format money in this currency code (three letters, ISO 4217). */
function isUsableCurrency(code: unknown): code is string {
  if (typeof code !== "string" || !/^[A-Za-z]{3}$/.test(code.trim())) return false;
  try {
    new Intl.NumberFormat(DEFAULT_LOCALE, { style: "currency", currency: code.trim() });
    return true;
  } catch {
    return false;
  }
}

function usableLocale(locale: string): string {
  try {
    Intl.NumberFormat.supportedLocalesOf(locale);
    return locale;
  } catch {
    warnOnce(`formatPrice: "${String(locale)}" isn't a BCP 47 locale; using ${DEFAULT_LOCALE}.`);
    return DEFAULT_LOCALE;
  }
}

/**
 * Formats an amount of money with Intl.NumberFormat. Formatters are cached per option set.
 * Never throws: a currency that isn't ISO 4217 ("EURO") falls back to the locale's own, as
 * LocaleProvider does, with a warning; a malformed locale falls back to en-US; an amount that
 * isn't a finite number (NaN, Infinity) renders as "—" rather than an invented price.
 */
export function formatPrice(amount: number, options: PriceFormatOptions = {}): string {
  if (typeof amount !== "number" || !Number.isFinite(amount)) return "\u2014";
  const { currency: currencyOption = "EUR", locale: localeOption = DEFAULT_LOCALE, currencyDisplay = "symbol", trimZeros = false } = options;
  const locale = usableLocale(localeOption);
  let currency = currencyOption;
  if (!isUsableCurrency(currency)) {
    currency = getDefaultCurrency(locale);
    warnOnce(`formatPrice: "${String(currencyOption)}" isn't an ISO 4217 currency code; using ${currency}.`);
  }
  const whole = trimZeros && Number.isInteger(amount);
  const key = [locale, currency, currencyDisplay, whole].join("|");
  let formatter = formatters.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      currencyDisplay,
      ...(whole ? { minimumFractionDigits: 0, maximumFractionDigits: 0 } : {}),
    });
    formatters.set(key, formatter);
  }
  return formatter.format(amount);
}

/** The percentage saved, rounded down so it never overstates: 120 → 96 is 20. */
export function discountPercent(original: number, current: number): number {
  if (!(original > 0) || current >= original) return 0;
  return Math.floor(((original - current) / original) * 100);
}

export interface PriceLabels {
  /** Read before the original price. Default "Was". */
  was: string;
  /** Read before the current price on sale. Default "Now". */
  now: string;
  /** Prefix for ranges shown as "From €40". Default "From". */
  from: string;
  /** Joins a range for screen readers. Default "to". */
  to: string;
  /** Shown instead of a zero amount when `freeLabel` is on. Default "Free". */
  free: string;
  /** Read before the unit price. Default "Unit price". */
  unit: string;
  /** Read before the discount. Default "Save". */
  save: string;
  /** Read between the unit price and its unit, spaces included. Default " per ". */
  per: string;
}

export const defaultPriceLabels: PriceLabels = { was: "Was", now: "Now", from: "From", to: "to", free: "Free", unit: "Unit price", save: "Save", per: " per " };
const defaultLabels = defaultPriceLabels;

export interface PriceProps extends Omit<React.ComponentProps<"span">, "children">, PriceFormatOptions {
  /** The amount to pay. For ranges, the lowest. */
  amount: number;
  /** The price before a reduction. Shown struck through and read as "Was …". */
  compareAt?: number;
  /** The highest amount of a range (sizes or variants that cost differently). */
  maxAmount?: number;
  /** How a range reads: "€40 – €120" or "From €40". Default "range". */
  rangeDisplay?: "range" | "from";
  /** Unit price, e.g. `{ amount: 2.4, per: "100 g" }` → "€2.40 / 100 g". Required by law in many markets. */
  unit?: { amount: number; per: string };
  /** Show the percentage saved next to a sale price. Default false. */
  showDiscount?: boolean;
  /** Render 0 as the word "Free". Default false. */
  freeLabel?: boolean;
  /** Type size. Default "md". */
  size?: "sm" | "md" | "lg" | "xl";
  /** Translate the words read to screen readers and shown in ranges. */
  labels?: Partial<PriceLabels>;
}

const sizeClasses = {
  sm: "text-body-sm",
  md: "text-body",
  lg: "text-heading-4",
  xl: "text-heading-2",
} as const;

/**
 * A price, formatted for the shopper's locale and currency. A reduction is
 * shown as the new price beside the old one struck through; because most
 * screen readers do not announce strikethrough, both carry spoken words:
 * "Now €96.00, was €120.00". Without a currency prop it uses the nearest
 * LocaleProvider's currency, else EUR.
 */
export function Price({
  amount,
  compareAt,
  maxAmount,
  rangeDisplay = "range",
  unit,
  showDiscount = false,
  freeLabel = false,
  size = "md",
  currency: currencyProp,
  locale,
  currencyDisplay,
  trimZeros,
  labels: labelsProp,
  className,
  ...props
}: PriceProps) {
  const labels = { ...defaultLabels, ...labelsProp };
  const resolvedLocale = useLocale(locale).locale;
  // The prop, else the nearest LocaleProvider's currency, else formatPrice's EUR.
  const providedCurrency = useProvidedCurrency();
  // A currency prop Intl can't read ("EURO") gives way to the provider's, then to formatPrice's fallback.
  const currency = currencyProp !== undefined && isUsableCurrency(currencyProp) ? currencyProp : (providedCurrency ?? currencyProp);
  const fmt = (n: number) => (freeLabel && n === 0 ? labels.free : formatPrice(n, { currency, locale: resolvedLocale, currencyDisplay, trimZeros }));
  const onSale = compareAt !== undefined && compareAt > amount;
  const isRange = maxAmount !== undefined && maxAmount > amount;
  const percent = onSale ? discountPercent(compareAt, amount) : 0;
  const state = onSale ? "sale" : isRange ? "range" : freeLabel && amount === 0 ? "free" : "regular";

  return (
    <span
      data-slot="price"
      data-state={state}
      data-size={size}
      className={cn("inline-flex flex-wrap items-baseline gap-x-2 gap-y-0.5 tabular-nums", sizeClasses[size], className)}
      {...props}
    >
      <span data-slot="price-current" className={cn("font-display text-foreground", size === "sm" || size === "md" ? "font-semibold" : "font-bold")}>
        {onSale ? <span className="sr-only">{`${labels.now} `}</span> : null}
        {isRange ? (
          rangeDisplay === "from" ? (
            <>
              <span className="font-sans font-normal text-muted-foreground">{`${labels.from} `}</span>
              {fmt(amount)}
            </>
          ) : (
            <>
              {fmt(amount)}
              <span aria-hidden="true"> – </span>
              <span className="sr-only">{` ${labels.to} `}</span>
              {fmt(maxAmount)}
            </>
          )
        ) : (
          fmt(amount)
        )}
      </span>
      {onSale ? (
        <s data-slot="price-original" className="text-[0.875em] text-muted-foreground decoration-muted-foreground/70">
          <span className="sr-only">{`${labels.was} `}</span>
          {fmt(compareAt)}
        </s>
      ) : null}
      {onSale && showDiscount && percent > 0 ? (
        <span data-slot="price-discount" className="inline-flex h-5 items-center self-center rounded-full bg-foreground px-2 text-caption font-semibold text-background">
          <span className="sr-only">{`${labels.save} `}</span>
          <span aria-hidden="true">−</span>
          {`${percent}%`}
        </span>
      ) : null}
      {unit ? (
        <span data-slot="price-unit" className="basis-full text-caption font-normal text-muted-foreground">
          <span className="sr-only">{`${labels.unit} `}</span>
          {fmt(unit.amount)}
          <span aria-hidden="true"> / </span>
          <span className="sr-only">{labels.per}</span>
          {unit.per}
        </span>
      ) : null}
    </span>
  );
}
