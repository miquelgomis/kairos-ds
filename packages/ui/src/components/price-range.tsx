"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { formatNumber } from "../lib/format.ts";
import { useLocale } from "./locale-provider.tsx";
import { RangeSlider, type RangeSliderProps } from "./range-slider.tsx";

export interface PriceRangeLabels {
  low: string;
  high: string;
  /** Text after the formatted count: "results". */
  results: (count: number) => string;
}

export const defaultPriceRangeLabels: PriceRangeLabels = {
  low: "Minimum price",
  high: "Maximum price",
  results: (n) => (n === 1 ? "result" : "results"),
};

export interface PriceRangeProps extends Omit<RangeSliderProps, "formatOptions"> {
  /** ISO 4217 code. Default: the provider's currency (en-US → USD, es-ES → EUR). */
  currency?: string;
  /** Show cents (or the currency's minor units). Default false: whole amounts. */
  showMinorUnits?: boolean;
  /** How many items the current range matches: "128 results". */
  resultCount?: number;
  /** Text for the count. Default labels.results ("results"). */
  resultLabel?: (count: number) => string;
  /** Every string, for translation. lowLabel, highLabel and resultLabel win when given. */
  labels?: Partial<PriceRangeLabels>;
}

const warnedCurrencies = new Set<string>();

/** The code when Intl can format money in it; otherwise the fallback, with one console warning per code. */
function usableCurrency(code: string, fallback: string, locale: string): string {
  if (/^[A-Za-z]{3}$/.test(String(code).trim())) {
    try {
      new Intl.NumberFormat(locale, { style: "currency", currency: String(code).trim() });
      return String(code).trim();
    } catch {
      // falls through to the warning
    }
  }
  if (!warnedCurrencies.has(String(code))) {
    warnedCurrencies.add(String(code));
    console.warn(`PriceRange: "${String(code)}" isn't an ISO 4217 currency code; using ${fallback}.`);
  }
  return fallback;
}

/**
 * A price filter: a range slider with currency formatting from the locale,
 * typed min/max inputs, an optional price histogram and a result count.
 */
export function PriceRange({
  currency: currencyProp,
  showMinorUnits = false,
  resultCount: resultCountProp,
  resultLabel,
  labels: labelsProp,
  locale: localeProp,
  className,
  lowLabel,
  highLabel,
  min: minProp = 0,
  max: maxProp = 100,
  ...props
}: PriceRangeProps) {
  const labels = { ...defaultPriceRangeLabels, ...labelsProp };
  const ctx = useLocale(localeProp);
  // A code Intl can't read ("EURO") falls back to the provider's currency instead of a RangeError that takes the panel down.
  const currency = currencyProp === undefined ? ctx.currency : usableCurrency(currencyProp, ctx.currency, ctx.locale);
  // NaN or Infinity bounds would be announced as aria-valuemin="NaN" and "$NaN": use the default 0–100 instead.
  const min = Number.isFinite(minProp) ? minProp : 0;
  const max = Number.isFinite(maxProp) ? maxProp : Math.max(min, 100);
  // A result count that isn't a real number of results prints nothing, not "NaN results".
  const resultCount = typeof resultCountProp === "number" && Number.isFinite(resultCountProp) && resultCountProp >= 0 ? resultCountProp : undefined;
  const formatOptions = React.useMemo<Intl.NumberFormatOptions>(
    () => ({ style: "currency", currency, ...(showMinorUnits ? {} : { maximumFractionDigits: 0, minimumFractionDigits: 0 }) }),
    [currency, showMinorUnits],
  );
  return (
    <div data-slot="price-range" className={cn("grid gap-2", className)}>
      <RangeSlider locale={ctx.locale} formatOptions={formatOptions} lowLabel={lowLabel ?? labels.low} highLabel={highLabel ?? labels.high} min={min} max={max} {...props} />
      {resultCount !== undefined && (
        <p data-slot="price-range-count" role="status" className="text-caption text-muted-foreground tabular-nums">
          <span className="font-semibold text-foreground">
          {formatNumber(resultCount, ctx.locale)}</span> {(resultLabel ?? labels.results)(resultCount)}
        </p>
      )}
    </div>
  );
}
