"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { useFormReset } from "../lib/form-reset.ts";
import { formatNumberInput, getCurrencyAffix, getCurrencyDigits, getSeparators, parseNumberInput, toLatinDigits } from "../lib/format.ts";
import { InputGroup, InputGroupAddon, InputGroupText } from "./input-group.tsx";
import { useFieldControl } from "./field.tsx";
import { useLocale } from "./locale-provider.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select.tsx";

const stripMarks = (s: string) => s.replace(/[‎‏؜‪-‮⁦-⁩]/g, "");

export interface LiveNumber {
  /** Text to show: grouped, with the locale's separators and digits. */
  text: string;
  value: number | null;
  /** Caret position in `text` matching the caret in the raw input. */
  caret: number;
}

/**
 * Re-formats a number while it is typed, keeping the caret on the same
 * digit: "1234567" → "1,234,567" (en-US), "1.234.567" (de-DE). Pure.
 */
export function formatNumberAsTyped(raw: string, caret: number, locale: string, fractionDigits: number, allowNegative = true): LiveNumber {
  const sep = getSeparators(locale);
  const latin = toLatinDigits(stripMarks(raw));
  const isMeaningful = (ch: string, i: number, s: string) => /\d/.test(ch) || (ch === sep.decimal && fractionDigits > 0 && s.indexOf(sep.decimal) === i) || (i === s.search(/[-−]/) && allowNegative);
  let before = 0;
  for (let i = 0; i < Math.min(caret, latin.length); i++) if (isMeaningful(latin[i]!, i, latin)) before++;

  const negative = allowNegative && /^\s*[-−]/.test(latin);
  const decIndex = fractionDigits > 0 ? latin.indexOf(sep.decimal) : -1;
  const intDigits = (decIndex >= 0 ? latin.slice(0, decIndex) : latin).replace(/\D/g, "").replace(/^0+(?=\d)/, "");
  const fracDigits = decIndex >= 0 ? latin.slice(decIndex + 1).replace(/\D/g, "").slice(0, fractionDigits) : "";
  const local = (digits: string) => digits.replace(/\d/g, (d) => sep.digits[Number(d)] ?? d);
  const grouped = intDigits
    ? stripMarks(new Intl.NumberFormat(locale, { maximumFractionDigits: 0, useGrouping: true }).format(BigInt(intDigits)))
    : decIndex >= 0
      ? (sep.digits[0] ?? "0")
      : "";
  const text = (negative ? "-" : "") + grouped + (decIndex >= 0 ? sep.decimal + local(fracDigits) : "");
  const value = intDigits || fracDigits ? (negative ? -1 : 1) * Number(`${intDigits || "0"}.${fracDigits || "0"}`) : null;

  // Put the caret after the same count of meaningful characters.
  const textLatin = toLatinDigits(text);
  let seen = 0;
  let pos = 0;
  while (pos < text.length && seen < before) {
    if (isMeaningful(textLatin[pos]!, pos, textLatin)) seen++;
    pos++;
  }
  return { text, value, caret: pos };
}

function formatFull(value: number | null, locale: string, digits: number) {
  if (value === null || !Number.isFinite(value)) return "";
  return stripMarks(new Intl.NumberFormat(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value)).replace(/−/g, "-");
}

export interface CurrencyInputProps
  extends Omit<React.ComponentProps<"input">, "value" | "defaultValue" | "onChange" | "size" | "type" | "min" | "max"> {
  value?: number | null;
  defaultValue?: number | null;
  onValueChange?: (value: number | null) => void;
  /** ISO 4217 code. Default: the provider's currency. */
  currency?: string;
  /** Offer a currency selector with these codes. */
  currencies?: readonly string[];
  onCurrencyChange?: (currency: string) => void;
  min?: number;
  max?: number;
  /** Default: the nearest LocaleProvider. */
  locale?: string;
  currencyDisplay?: "symbol" | "narrowSymbol" | "code";
  size?: "sm" | "md" | "lg";
  /** Class for the outer group. */
  groupClassName?: string;
  /** Every string, for translation: the currency selector's name. Defaults in defaultCurrencyInputLabels. */
  labels?: Partial<CurrencyInputLabels>;
}

export interface CurrencyInputLabels {
  /** Name of the currency selector (with `currencies`). */
  currency: string;
}

export const defaultCurrencyInputLabels: CurrencyInputLabels = {
  currency: "Currency",
};

/**
 * Money, formatted as you type: the locale's grouping and decimal
 * separator, the currency's minor units (JPY 0, EUR 2, KWD 3), the sign on
 * the side the locale puts it. The caret never jumps.
 */
export function CurrencyInput({
  value: valueProp,
  defaultValue = null,
  onValueChange,
  currency: currencyProp,
  currencies,
  onCurrencyChange,
  min,
  max,
  locale: localeProp,
  currencyDisplay = "narrowSymbol",
  size = "md",
  className,
  groupClassName,
  labels,
  onFocus,
  onBlur,
  onKeyDown,
  disabled,
  readOnly,
  onPaste,
  name,
  ...props
}: CurrencyInputProps) {
  const ctx = useLocale(localeProp);
  const locale = ctx.locale;
  const field = useFieldControl(props);
  // Picked in the selector; until then the provider's currency, which follows the locale.
  const [currencyState, setCurrencyState] = React.useState<string | undefined>(undefined);
  const currency = currencyProp ?? currencyState ?? ctx.currency;
  const digits = getCurrencyDigits(currency);
  const affix = getCurrencyAffix(currency, locale, currencyDisplay);
  const sep = getSeparators(locale);
  const allowNegative = min === undefined || min < 0;

  const [internal, setInternal] = React.useState<number | null>(defaultValue);
  // NaN or Infinity is no amount to show or submit: the field reads as empty.
  const rawValue = valueProp !== undefined ? valueProp : internal;
  const value = typeof rawValue === "number" && Number.isFinite(rawValue) ? rawValue : null;
  const [text, setText] = React.useState(() => formatFull(value, locale, digits));
  const focused = React.useRef(false);
  const inputRef = React.useRef<HTMLInputElement>(null);
  // A form reset brings an uncontrolled field back to defaultValue and the provider's currency, with
  // or without a name: the group is always there to find the form by.
  const resetRef = useFormReset(() => {
    if (valueProp === undefined) {
      setInternal(defaultValue);
      setText(formatFull(defaultValue, locale, digits));
    }
    setCurrencyState(undefined);
  });
  const caret = React.useRef<number | null>(null);
  const currencyId = React.useId();
  const currencyName = React.useMemo(() => {
    try {
      return new Intl.DisplayNames(locale, { type: "currency" }).of(currency) ?? currency;
    } catch {
      return currency;
    }
  }, [locale, currency]);

  // Re-format when the value, locale or currency change from outside.
  React.useEffect(() => {
    if (!focused.current) setText(formatFull(value, locale, digits));
  }, [value, locale, digits]);

  React.useLayoutEffect(() => {
    if (caret.current !== null && inputRef.current && document.activeElement === inputRef.current) {
      inputRef.current.setSelectionRange(caret.current, caret.current);
      caret.current = null;
    }
  });

  const emit = (next: number | null) => {
    if (valueProp === undefined) setInternal(next);
    if (next !== value) onValueChange?.(next);
  };

  const apply = (raw: string, rawCaret: number) => {
    const live = formatNumberAsTyped(raw, rawCaret, locale, digits, allowNegative);
    setText(live.text);
    caret.current = live.caret;
    emit(live.value);
  };

  const symbol = currencies && currencies.length > 0 ? (
    <Select
      value={currency}
      onValueChange={(c) => {
        setCurrencyState(c);
        onCurrencyChange?.(c);
      }}
      disabled={disabled || readOnly}
    >
      <SelectTrigger
        aria-label={labels?.currency ?? defaultCurrencyInputLabels.currency}
        data-slot="currency-input-currency"
        className="h-7 w-auto gap-1 rounded-full border-0 bg-transparent px-2.5 text-label font-semibold shadow-none read-only:bg-transparent hover:bg-accent focus-visible:outline-offset-0"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {currencies.map((c) => (
          <SelectItem key={c} value={c}>
            {c} · {getCurrencyAffix(c, locale, "narrowSymbol").symbol}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  ) : (
    <InputGroupText data-slot="currency-input-symbol" title={currency}>
      {affix.symbol}
    </InputGroupText>
  );

  return (
    <InputGroup ref={resetRef} data-slot="currency-input" size={size} className={groupClassName} dir={ctx.dir}>
      {(affix.position === "prefix" || currencies) && (
        <InputGroupAddon align="inline-start" className={currencies ? "ps-1" : undefined}>
          {symbol}
        </InputGroupAddon>
      )}
      <input
        ref={inputRef}
        data-slot="input-group-control"
        type="text"
        inputMode="decimal"
        autoComplete="off"
        spellCheck={false}
        value={text}
        disabled={disabled}
        readOnly={readOnly}
        onChange={(event) => apply(event.target.value, event.target.selectionStart ?? event.target.value.length)}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.defaultPrevented || readOnly) return;
          // A "." or "," that is not the locale's decimal separator still means decimal (numpads).
          if ((event.key === "." || event.key === ",") && event.key !== sep.decimal && digits > 0) {
            event.preventDefault();
            const el = event.currentTarget;
            const start = el.selectionStart ?? text.length;
            const end = el.selectionEnd ?? start;
            if (text.includes(sep.decimal)) {
              const at = text.indexOf(sep.decimal) + 1;
              caret.current = at;
              el.setSelectionRange(at, at);
              return;
            }
            apply(text.slice(0, start) + sep.decimal + text.slice(end), start + 1);
          }
        }}
        onPaste={(event) => {
          onPaste?.(event);
          if (event.defaultPrevented || readOnly) return;
          // Pasted text may come from another locale ("1,234.56" into es-ES): read it with
          // parseNumberInput's rule and insert it in this locale's form, so it keeps its size.
          const pasted = event.clipboardData?.getData("text/plain") ?? "";
          const n = parseNumberInput(pasted, locale);
          if (n === null) return;
          event.preventDefault();
          const el = event.currentTarget;
          const start = el.selectionStart ?? text.length;
          const end = el.selectionEnd ?? start;
          const local = formatNumberInput(Math.abs(n), locale).replace(/[‎‏؜‪-‮⁦-⁩]/g, "");
          const insert = (n < 0 && start === 0 ? "-" : "") + local;
          apply(text.slice(0, start) + insert + text.slice(end), start + insert.length);
        }}
        onFocus={(event) => {
          focused.current = true;
          onFocus?.(event);
        }}
        onBlur={(event) => {
          focused.current = false;
          let next = value;
          if (next !== null) {
            if (min !== undefined) next = Math.max(min, next);
            if (max !== undefined) next = Math.min(max, next);
            next = Number(next.toFixed(digits));
          }
          emit(next);
          setText(formatFull(next, locale, digits));
          onBlur?.(event);
        }}
        className={cn(
          "h-full w-full min-w-0 flex-1 bg-transparent px-3 font-medium text-foreground tabular-nums outline-none",
          "placeholder:text-muted-foreground disabled:cursor-not-allowed",
          "group-has-[>[data-align=inline-start]]/input-group:ps-0 group-has-[>[data-align=inline-end]]/input-group:pe-0",
          className,
        )}
        {...props}
        {...field}
        aria-describedby={[field["aria-describedby"], currencyId].filter(Boolean).join(" ")}
      />
      <span id={currencyId} className="sr-only">
        {currencyName}
      </span>
      {affix.position === "suffix" && !currencies && <InputGroupAddon align="inline-end">{symbol}</InputGroupAddon>}
      {name && (
        <>
          <input type="hidden" name={name} value={value ?? ""} disabled={disabled} />
          <input type="hidden" name={`${name}.currency`} value={currency} disabled={disabled} data-kairos-aux="" />
        </>
      )}
    </InputGroup>
  );
}
