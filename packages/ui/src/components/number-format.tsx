"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { formatCompact, formatCurrency, formatNumber, formatPercent, formatUnit } from "../lib/format.ts";
import { useLocale } from "./locale-provider.tsx";

export interface NumberFormatProps extends Omit<React.ComponentProps<"data">, "value" | "children"> {
  value: number;
  /** How to read the number. Default "decimal". */
  format?: "decimal" | "currency" | "percent" | "unit" | "compact";
  /** ISO 4217 code for format="currency". Default: the provider's currency. */
  currency?: string;
  /** Intl unit for format="unit": "kilometer", "megabyte", "millisecond"… */
  unit?: string;
  unitDisplay?: "short" | "long" | "narrow";
  /** Currency: negatives in parentheses. */
  accounting?: boolean;
  /** Currency: short form ("$1.2K"). */
  compact?: boolean;
  /** Show + for positive values (deltas). */
  signDisplay?: Intl.NumberFormatOptions["signDisplay"];
  /** Extra Intl options (digits, grouping…). */
  options?: Intl.NumberFormatOptions;
  /** Colour by sign: positive success, negative destructive. For deltas. */
  tone?: "none" | "sign";
  /** Monospace, tabular digits: for tables and machine values. Default true. */
  mono?: boolean;
  /** Default: the nearest LocaleProvider. */
  locale?: string;
}

const warned = new Set<string>();
function warnOnce(what: string) {
  if (warned.has(what)) return;
  warned.add(what);
  console.warn(`NumberFormat: ${what} isn't valid for Intl.NumberFormat; printing without it.`);
}

/**
 * A number printed for the locale: currency with its own minor units,
 * percent, units, compact. Renders <data value> so the raw number stays
 * machine-readable for agents and scrapers.
 */
export function NumberFormat({
  value,
  format = "decimal",
  currency,
  unit,
  unitDisplay = "short",
  accounting,
  compact,
  signDisplay,
  options,
  tone = "none",
  mono = true,
  locale: localeProp,
  className,
  ...props
}: NumberFormatProps) {
  const ctx = useLocale(localeProp);
  const extra = { ...(signDisplay ? { signDisplay } : {}), ...options };
  const print = (cur: string, u: string) =>
    format === "currency"
      ? formatCurrency(value, cur, ctx.locale, { accounting, compact, ...extra })
      : format === "percent"
        ? formatPercent(value, ctx.locale, extra)
        : format === "unit"
          ? formatUnit(value, u, ctx.locale, { display: unitDisplay, ...extra })
          : format === "compact"
            ? formatCompact(value, ctx.locale, extra)
            : formatNumber(value, ctx.locale, extra);
  // A currency or unit Intl doesn't know ("EURO", "banana") must not take the page down: the
  // provider's currency, or the plain number, is printed instead, with a warning, as LocaleProvider does.
  let text: string;
  try {
    text = print(currency ?? ctx.currency, unit ?? "unit");
  } catch {
    warnOnce(format === "currency" ? `currency "${String(currency)}"` : `unit "${String(unit)}"`);
    try {
      text = format === "currency" ? print(ctx.currency, "") : formatNumber(value, ctx.locale);
    } catch {
      text = String(value);
    }
  }
  return (
    <data
      data-slot="number-format"
      data-format={format}
      data-sign={value > 0 ? "positive" : value < 0 ? "negative" : "zero"}
      value={String(value)}
      className={cn(
        mono && "font-mono tabular-nums",
        tone === "sign" && "data-[sign=negative]:text-destructive data-[sign=positive]:text-success",
        className,
      )}
      {...props}
    >
      {text}
    </data>
  );
}
