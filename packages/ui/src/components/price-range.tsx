"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { formatNumber } from "../lib/format.ts";
import { useLocale } from "./locale-provider.tsx";
import { RangeSlider, type RangeSliderProps } from "./range-slider.tsx";

export interface PriceRangeProps extends Omit<RangeSliderProps, "formatOptions"> {
  /** ISO 4217 code. Default: the provider's currency (en-US → USD, es-ES → EUR). */
  currency?: string;
  /** Show cents (or the currency's minor units). Default false: whole amounts. */
  showMinorUnits?: boolean;
  /** How many items the current range matches: "128 results". */
  resultCount?: number;
  /** Text for the count. Default "results". */
  resultLabel?: (count: number) => string;
}

/**
 * A price filter: a range slider with currency formatting from the locale,
 * typed min/max inputs, an optional price histogram and a result count.
 */
export function PriceRange({
  currency: currencyProp,
  showMinorUnits = false,
  resultCount,
  resultLabel = (n) => (n === 1 ? "result" : "results"),
  locale: localeProp,
  className,
  lowLabel = "Minimum price",
  highLabel = "Maximum price",
  ...props
}: PriceRangeProps) {
  const ctx = useLocale(localeProp);
  const currency = currencyProp ?? ctx.currency;
  const formatOptions = React.useMemo<Intl.NumberFormatOptions>(
    () => ({ style: "currency", currency, ...(showMinorUnits ? {} : { maximumFractionDigits: 0, minimumFractionDigits: 0 }) }),
    [currency, showMinorUnits],
  );
  return (
    <div data-slot="price-range" className={cn("grid gap-2", className)}>
      <RangeSlider locale={ctx.locale} formatOptions={formatOptions} lowLabel={lowLabel} highLabel={highLabel} {...props} />
      {resultCount !== undefined && (
        <p data-slot="price-range-count" role="status" className="text-caption text-muted-foreground tabular-nums">
          <span className="font-semibold text-foreground">
          {formatNumber(resultCount, ctx.locale)}</span> {resultLabel(resultCount)}
        </p>
      )}
    </div>
  );
}
