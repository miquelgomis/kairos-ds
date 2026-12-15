"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { InfoIcon } from "../lib/icons.tsx";
import { Field, FieldError, FieldLabel, useFieldControl } from "./field.tsx";
import { controlClasses } from "./input.tsx";
import { Popover, PopoverContent, PopoverTrigger } from "./popover.tsx";

/* -------------------------------------------------------------------------- */
/* Card rules: brand detection, formatting, Luhn, expiry                       */
/* -------------------------------------------------------------------------- */

export type CardBrand = "visa" | "mastercard" | "amex" | "discover" | "diners" | "jcb" | "unionpay" | "unknown";

interface BrandRule {
  name: string;
  /** Short mark drawn in the field. Text, not a logo. */
  mark: string;
  pattern: RegExp;
  /** Group sizes: 4-4-4-4, or 4-6-5 for Amex. */
  groups: readonly number[];
  lengths: readonly number[];
  cvc: number;
  /** Security code name printed on this brand's cards. */
  cvcName: string;
}

export const cardBrands: Record<CardBrand, BrandRule> = {
  amex: { name: "American Express", mark: "AMEX", pattern: /^3[47]/, groups: [4, 6, 5], lengths: [15], cvc: 4, cvcName: "CID" },
  visa: { name: "Visa", mark: "VISA", pattern: /^4/, groups: [4, 4, 4, 4, 3], lengths: [13, 16, 19], cvc: 3, cvcName: "CVV" },
  mastercard: { name: "Mastercard", mark: "MC", pattern: /^(5[1-5]|2(2[2-9]|[3-6]\d|7[01]|720))/, groups: [4, 4, 4, 4], lengths: [16], cvc: 3, cvcName: "CVC" },
  discover: { name: "Discover", mark: "DISC", pattern: /^(6011|65|64[4-9]|622)/, groups: [4, 4, 4, 4, 3], lengths: [16, 17, 18, 19], cvc: 3, cvcName: "CID" },
  diners: { name: "Diners Club", mark: "DC", pattern: /^3(0[0-5]|[689])/, groups: [4, 6, 4, 5], lengths: [14, 15, 16, 17, 18, 19], cvc: 3, cvcName: "CVV" },
  jcb: { name: "JCB", mark: "JCB", pattern: /^35(2[89]|[3-8])/, groups: [4, 4, 4, 4, 3], lengths: [16, 17, 18, 19], cvc: 3, cvcName: "CAV" },
  unionpay: { name: "UnionPay", mark: "UP", pattern: /^62/, groups: [4, 4, 4, 4, 3], lengths: [16, 17, 18, 19], cvc: 3, cvcName: "CVN" },
  unknown: { name: "Card", mark: "", pattern: /^$/, groups: [4, 4, 4, 4, 3], lengths: [16, 19], cvc: 3, cvcName: "CVC" },
};

const detectionOrder: CardBrand[] = ["amex", "visa", "mastercard", "discover", "diners", "jcb", "unionpay"];

/** Brand from the leading digits (IIN ranges). Spaces are ignored. */
export function detectCardBrand(number: string): CardBrand {
  const digits = number.replace(/\D/g, "");
  if (!digits) return "unknown";
  return detectionOrder.find((brand) => cardBrands[brand].pattern.test(digits)) ?? "unknown";
}

/** Groups digits the way the brand prints them: "4242 4242 4242 4242", "3782 822463 10005". */
export function formatCardNumber(number: string, brand: CardBrand = detectCardBrand(number)): string {
  const rule = cardBrands[brand];
  const digits = number.replace(/\D/g, "").slice(0, Math.max(...rule.lengths));
  const parts: string[] = [];
  let i = 0;
  for (const size of rule.groups) {
    if (i >= digits.length) break;
    parts.push(digits.slice(i, i + size));
    i += size;
  }
  if (i < digits.length) parts.push(digits.slice(i));
  return parts.join(" ");
}

/** Luhn (mod 10) checksum. Catches nearly all single-digit typos and swaps. */
export function luhnCheck(number: string): boolean {
  const digits = number.replace(/\D/g, "");
  if (digits.length < 12) return false;
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let d = Number(digits[digits.length - 1 - i]);
    if (i % 2 === 1) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  return sum % 10 === 0;
}

/** "0427", "04 / 27", "4/2027" → { month: 4, year: 2027 }. Undefined until both parts are there. */
export function parseExpiry(text: string): { month: number; year: number } | undefined {
  const digits = text.replace(/\D/g, "");
  if (digits.length !== 4 && digits.length !== 6) return undefined;
  const month = Number(digits.slice(0, 2));
  const year = digits.length === 4 ? 2000 + Number(digits.slice(2)) : Number(digits.slice(2));
  return { month, year };
}

/** null when valid; otherwise the reason. A card is valid through the last day of its month. */
export function validateExpiry(text: string, now: Date = new Date()): null | "incomplete" | "month" | "past" {
  const parsed = parseExpiry(text);
  if (!parsed) return "incomplete";
  if (parsed.month < 1 || parsed.month > 12) return "month";
  const endOfMonth = new Date(parsed.year, parsed.month, 1);
  return endOfMonth <= now ? "past" : null;
}

/** Turns typed digits into "MM / YY". A first digit above 1 is read as a month: "4" → "04 / ". */
export function formatExpiry(text: string, deleting = false): string {
  let digits = text.replace(/\D/g, "");
  if (digits.length === 6) digits = digits.slice(0, 2) + digits.slice(4);
  digits = digits.slice(0, 4);
  if (digits.length === 1 && Number(digits) > 1) digits = `0${digits}`;
  if (digits.length < 2) return digits;
  if (digits.length === 2) return deleting ? digits : `${digits} / `;
  return `${digits.slice(0, 2)} / ${digits.slice(2)}`;
}

/* -------------------------------------------------------------------------- */
/* State hooks                                                                  */
/* -------------------------------------------------------------------------- */

export interface CardErrors {
  number?: string;
  expiry?: string;
  cvc?: string;
  name?: string;
}

/** What onChange receives. It never contains the card data itself. */
export interface CardChange {
  brand: CardBrand;
  /** Every part has the right number of characters. */
  complete: boolean;
  /** Complete, Luhn-valid and not expired. */
  valid: boolean;
  errors: CardErrors;
}

export interface CardMessages {
  numberIncomplete: string;
  numberInvalid: string;
  expiryIncomplete: string;
  expiryMonth: string;
  expiryPast: string;
  cvcIncomplete: string;
  nameMissing: string;
  /** Name of the brand mark when the brand is not known yet. */
  card: string;
  expiryPlaceholder: string;
  cvcWhere: string;
  /** Where the code is on Amex cards. */
  cvcFront: string;
  /** Where the code is on other cards. */
  cvcBack: string;
  /** Visible group label of CardField; its `label` prop wins. */
  cardDetails: string;
  nameOnCard: string;
  cardNumber: string;
  expiryDate: string;
  securityCode: string;
  /** The expiry input's name in the one-row layout. */
  expiryDateShort: string;
}

export const defaultCardMessages: CardMessages = {
  numberIncomplete: "The card number is incomplete.",
  numberInvalid: "This card number is not valid. Check the digits.",
  expiryIncomplete: "Enter the expiry date as MM / YY.",
  expiryMonth: "The month must be between 01 and 12.",
  expiryPast: "This card has expired.",
  cvcIncomplete: "The security code is incomplete.",
  nameMissing: "Enter the name as it appears on the card.",
  card: "Card",
  expiryPlaceholder: "MM / YY",
  cvcWhere: "Where to find the security code",
  cvcFront: "The 4-digit code printed on the front of the card, above the number.",
  cvcBack: "The 3-digit code on the back of the card, next to the signature strip.",
  cardDetails: "Card details",
  nameOnCard: "Name on card",
  cardNumber: "Card number",
  expiryDate: "Expiry date",
  securityCode: "Security code",
  expiryDateShort: "Expiry date, MM / YY",
};

/** Keep the caret after the same number of digits when the text is reformatted. */
function caretAfterDigits(formatted: string, digitCount: number) {
  if (digitCount === 0) return 0;
  let seen = 0;
  for (let i = 0; i < formatted.length; i++) {
    if (/\d/.test(formatted[i]!)) seen++;
    if (seen === digitCount) return i + 1;
  }
  return formatted.length;
}

function useFormattedInput(format: (raw: string, deleting: boolean) => string) {
  const ref = React.useRef<HTMLInputElement>(null);
  const [text, setText] = React.useState("");
  const caret = React.useRef<number | null>(null);
  React.useLayoutEffect(() => {
    const el = ref.current;
    if (caret.current === null || !el || el !== document.activeElement) return;
    el.setSelectionRange(caret.current, caret.current);
    caret.current = null;
  }, [text]);
  const onChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const el = event.target;
    const deleting = ((event.nativeEvent as InputEvent).inputType ?? "").startsWith("delete");
    const atEnd = (el.selectionStart ?? el.value.length) >= el.value.length;
    const before = el.value.slice(0, el.selectionStart ?? el.value.length).replace(/\D/g, "").length;
    const next = format(el.value, deleting);
    caret.current = atEnd ? next.length : caretAfterDigits(next, before);
    setText(next);
    return next;
  };
  return { ref, text, setText, onChange };
}

export function useCardNumber(messages: CardMessages = defaultCardMessages) {
  const input = useFormattedInput((raw) => formatCardNumber(raw));
  const digits = input.text.replace(/\D/g, "");
  const brand = detectCardBrand(digits);
  const rule = cardBrands[brand];
  const max = Math.max(...rule.lengths);
  const complete = rule.lengths.includes(digits.length);
  const valid = complete && luhnCheck(digits);
  const error = !digits ? undefined : !complete ? messages.numberIncomplete : !valid ? messages.numberInvalid : undefined;
  return { ...input, digits, brand, complete, valid, error, max };
}

/**
 * Whether a number is finished enough to move on: Luhn-valid at the brand's
 * usual length (16 for most, 15 for Amex, 14 for Diners) or at its maximum.
 */
export function cardNumberReadyToAdvance(number: string): boolean {
  const digits = number.replace(/\D/g, "");
  const rule = cardBrands[detectCardBrand(digits)];
  const usual = rule.lengths.includes(16) ? 16 : rule.lengths[0];
  return luhnCheck(digits) && (digits.length === usual || digits.length === Math.max(...rule.lengths));
}

export function useCardExpiry(messages: CardMessages = defaultCardMessages) {
  const input = useFormattedInput(formatExpiry);
  const reason = input.text ? validateExpiry(input.text) : null;
  const complete = Boolean(parseExpiry(input.text));
  const error =
    reason === "incomplete" ? messages.expiryIncomplete : reason === "month" ? messages.expiryMonth : reason === "past" ? messages.expiryPast : undefined;
  return { ...input, complete, valid: complete && reason === null, error };
}

export function useCardCvc(brand: CardBrand, messages: CardMessages = defaultCardMessages) {
  const length = cardBrands[brand].cvc;
  const input = useFormattedInput((raw) => raw.replace(/\D/g, "").slice(0, brand === "unknown" ? 4 : length));
  const complete = input.text.length === length || (brand === "unknown" && input.text.length >= 3);
  return { ...input, length, complete, valid: complete, error: input.text && !complete ? messages.cvcIncomplete : undefined };
}

/* -------------------------------------------------------------------------- */
/* Pieces                                                                       */
/* -------------------------------------------------------------------------- */

/**
 * The brand, as a small typeset mark in a hairline frame. Deliberately not a
 * copy of any network's logo: it is a label, readable at a glance.
 */
export function CardBrandMark({
  brand,
  messages,
  className,
  ...props
}: React.ComponentProps<"svg"> & { brand: CardBrand; /** Strings, for translation (uses `card`). */ messages?: Partial<CardMessages> }) {
  const rule = cardBrands[brand];
  return (
    <svg
      data-slot="card-brand-mark"
      data-brand={brand}
      viewBox="0 0 32 20"
      role="img"
      aria-label={brand === "unknown" ? (messages?.card ?? defaultCardMessages.card) : rule.name}
      className={cn("h-5 w-8 shrink-0 text-foreground", className)}
      {...props}
    >
      <rect x="0.5" y="0.5" width="31" height="19" rx="3" fill="none" stroke="currentColor" strokeOpacity={brand === "unknown" ? 0.35 : 0.6} />
      {brand === "unknown" ? (
        <g stroke="currentColor" strokeOpacity={0.45} strokeLinecap="round">
          <path d="M5 7h22" strokeWidth={2} />
          <path d="M6 13.5h6" />
        </g>
      ) : (
        <text
          x="16"
          y="13.5"
          textAnchor="middle"
          fill="currentColor"
          style={{ font: `600 ${rule.mark.length > 3 ? 7 : 8}px var(--font-mono, ui-monospace)`, letterSpacing: "0.02em" }}
        >
          {rule.mark}
        </text>
      )}
    </svg>
  );
}

const partClasses = "h-full min-w-0 bg-transparent font-mono text-code text-foreground tabular-nums outline-none placeholder:text-muted-foreground";

function framed(invalid: boolean | undefined, className?: string) {
  return cn(
    controlClasses,
    "flex h-10 items-center gap-2 px-3 has-[input:focus-visible]:border-ring has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-ring",
    invalid && "border-destructive",
    className,
  );
}

interface PartProps extends Omit<React.ComponentProps<"input">, "onChange" | "value" | "defaultValue"> {
  /** Receives brand, completeness and errors. Never the digits. */
  onChange?: (change: CardChange) => void;
  messages?: Partial<CardMessages>;
}

function useReport(change: CardChange, onChange?: (c: CardChange) => void) {
  const key = JSON.stringify(change);
  const cb = React.useRef(onChange);
  React.useLayoutEffect(() => {
    cb.current = onChange;
  });
  React.useEffect(() => {
    cb.current?.(JSON.parse(key) as CardChange);
  }, [key]);
}

/** Card number with brand detection, grouping as you type and a Luhn check. Errors show after blur. */
export function CardNumberInput({ onChange, messages, className, onBlur, ...props }: PartProps) {
  const msgs = { ...defaultCardMessages, ...messages };
  const { ref: inputRef, ...n } = useCardNumber(msgs);
  const field = useFieldControl(props);
  const [touched, setTouched] = React.useState(false);
  const shownError = touched || (n.complete && !n.valid) ? n.error : undefined;
  useReport({ brand: n.brand, complete: n.complete, valid: n.valid, errors: { number: n.error } }, onChange);
  return (
    <div data-slot="card-number-input" data-brand={n.brand} className={framed(Boolean(shownError) || field["aria-invalid"] === true, className)}>
      <input
        ref={inputRef}
        type="text"
        inputMode="numeric"
        autoComplete="cc-number"
        autoCorrect="off"
        spellCheck={false}
        placeholder="1234 1234 1234 1234"
        value={n.text}
        onChange={n.onChange}
        onBlur={(e) => {
          setTouched(true);
          onBlur?.(e);
        }}
        className={cn(partClasses, "flex-1")}
        {...props}
        {...field}
        aria-invalid={shownError ? true : field["aria-invalid"]}
      />
      <CardBrandMark brand={n.brand} messages={msgs} />
    </div>
  );
}

/** Expiry as MM / YY. The slash arrives by itself; past dates are rejected. */
export function CardExpiryInput({ onChange, messages, className, onBlur, ...props }: PartProps) {
  const msgs = { ...defaultCardMessages, ...messages };
  const { ref: inputRef, ...e } = useCardExpiry(msgs);
  const field = useFieldControl(props);
  const [touched, setTouched] = React.useState(false);
  const shownError = touched || e.complete ? e.error : undefined;
  useReport({ brand: "unknown", complete: e.complete, valid: e.valid, errors: { expiry: e.error } }, onChange);
  return (
    <input
      ref={inputRef}
      data-slot="card-expiry-input"
      type="text"
      inputMode="numeric"
      autoComplete="cc-exp"
      placeholder={msgs.expiryPlaceholder}
      value={e.text}
      onChange={e.onChange}
      onBlur={(ev) => {
        setTouched(true);
        onBlur?.(ev);
      }}
      className={cn(controlClasses, "h-10 px-3 font-mono text-code tabular-nums", className)}
      {...props}
      {...field}
      aria-invalid={shownError ? true : field["aria-invalid"]}
    />
  );
}

export interface CardCvcHintProps {
  brand?: CardBrand;
  /** Strings, for translation (uses cvcWhere, cvcFront, cvcBack). */
  messages?: Partial<CardMessages>;
}

/** "Where is it?": a popover (works on touch, unlike a hover tooltip) that says where the code is printed. */
export function CardCvcHint({ brand = "unknown", messages }: CardCvcHintProps) {
  const amex = brand === "amex";
  const msgs = { ...defaultCardMessages, ...messages };
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          data-slot="card-cvc-hint"
          aria-label={msgs.cvcWhere}
          className="focus-ring grid size-6 shrink-0 place-content-center rounded-full text-muted-foreground transition-colors motion-hover hover:text-foreground"
        >
          <InfoIcon className="size-4" />
        </button>
      </PopoverTrigger>
      <PopoverContent side="top" className="w-64 text-body-sm">
        <div className="grid grid-cols-[3.5rem_1fr] items-center gap-3">
          <svg viewBox="0 0 56 36" aria-hidden="true" className="w-14 text-foreground">
            <rect x="0.5" y="0.5" width="55" height="35" rx="4" fill="none" stroke="currentColor" strokeOpacity={0.5} />
            {amex ? (
              <rect x="38" y="10" width="13" height="7" rx="1.5" fill="none" stroke="currentColor" strokeWidth={1.5} />
            ) : (
              <>
                <rect x="0.5" y="6" width="55" height="7" fill="currentColor" fillOpacity={0.25} />
                <rect x="36" y="18" width="14" height="7" rx="1.5" fill="none" stroke="currentColor" strokeWidth={1.5} />
              </>
            )}
          </svg>
          <p>
            {amex ? msgs.cvcFront : msgs.cvcBack}
          </p>
        </div>
      </PopoverContent>
    </Popover>
  );
}

export interface CardCvcInputProps extends PartProps {
  /** Sets the length: 4 for Amex, 3 otherwise. */
  brand?: CardBrand;
  /** Show the "where is it?" hint. Default true. */
  hint?: boolean;
}

export function CardCvcInput({ brand = "unknown", hint = true, onChange, messages, className, onBlur, ...props }: CardCvcInputProps) {
  const msgs = { ...defaultCardMessages, ...messages };
  const { ref: inputRef, ...c } = useCardCvc(brand, msgs);
  const field = useFieldControl(props);
  const [touched, setTouched] = React.useState(false);
  const shownError = touched ? c.error : undefined;
  useReport({ brand, complete: c.complete, valid: c.valid, errors: { cvc: c.error } }, onChange);
  return (
    <div data-slot="card-cvc-input" className={framed(Boolean(shownError) || field["aria-invalid"] === true, cn("pr-1.5", className))}>
      <input
        ref={inputRef}
        type="text"
        inputMode="numeric"
        autoComplete="cc-csc"
        placeholder={c.length === 4 ? "1234" : "123"}
        maxLength={4}
        value={c.text}
        onChange={c.onChange}
        onBlur={(ev) => {
          setTouched(true);
          onBlur?.(ev);
        }}
        className={cn(partClasses, "flex-1")}
        {...props}
        {...field}
        aria-invalid={shownError ? true : field["aria-invalid"]}
      />
      {hint ? <CardCvcHint brand={brand} messages={msgs} /> : null}
    </div>
  );
}

/** Name on the card. */
export function CardholderNameInput({ className, ...props }: React.ComponentProps<"input">) {
  const field = useFieldControl(props);
  return (
    <input
      data-slot="cardholder-name-input"
      type="text"
      autoComplete="cc-name"
      autoCapitalize="words"
      autoCorrect="off"
      spellCheck={false}
      className={cn(controlClasses, "h-10 px-3", className)}
      {...props}
      {...field}
    />
  );
}

/* -------------------------------------------------------------------------- */
/* CardField: number, expiry and code together                                 */
/* -------------------------------------------------------------------------- */

export interface CardFieldProps extends Omit<React.ComponentProps<"div">, "onChange"> {
  /**
   * "row": one control holding number, expiry and code (compact checkouts).
   * "stacked": number on its own line, expiry and code below, each labelled.
   * Default "row".
   */
  layout?: "row" | "stacked";
  /** Visible label of the group. Default messages.cardDetails ("Card details"). */
  label?: React.ReactNode;
  /** Also ask for the cardholder name. Default false. */
  withName?: boolean;
  onChange?: (change: CardChange) => void;
  messages?: Partial<CardMessages>;
  disabled?: boolean;
}

/**
 * Card number, expiry and security code as one task. This is the one place in
 * Kairos where focus moves by itself: when the number is complete and valid,
 * the caret goes on to the expiry, then to the code; Backspace in an empty
 * part goes back. People type a card as one long string and expect this; it
 * only ever moves forward on success and never skips a field with an error.
 *
 * Values live only in the inputs' own state: nothing is stored, logged or
 * passed to onChange except brand, completeness and error messages.
 */
export function CardField({
  layout = "row",
  label: labelProp,
  withName = false,
  onChange,
  messages,
  disabled,
  className,
  ...props
}: CardFieldProps) {
  const msgs = { ...defaultCardMessages, ...messages };
  const label = labelProp ?? msgs.cardDetails;
  const number = useCardNumber(msgs);
  const expiry = useCardExpiry(msgs);
  const cvc = useCardCvc(number.brand, msgs);
  const [nameValue, setNameValue] = React.useState("");
  const [touched, setTouched] = React.useState({ number: false, expiry: false, cvc: false, name: false });
  const labelId = React.useId();
  const errorId = React.useId();

  const errors: CardErrors = {
    number: number.error ?? (number.digits ? undefined : msgs.numberIncomplete),
    expiry: expiry.error ?? (expiry.text ? undefined : msgs.expiryIncomplete),
    cvc: cvc.error ?? (cvc.text ? undefined : msgs.cvcIncomplete),
    ...(withName ? { name: nameValue.trim() ? undefined : msgs.nameMissing } : {}),
  };
  const complete = number.complete && expiry.complete && cvc.complete && (!withName || Boolean(nameValue.trim()));
  const valid = complete && number.valid && expiry.valid && cvc.valid;
  const reported = Object.fromEntries(Object.entries(errors).filter(([, v]) => v)) as CardErrors;
  useReport({ brand: number.brand, complete, valid, errors: reported }, onChange);

  const shown = {
    number: touched.number || (number.complete && !number.valid) ? number.error : undefined,
    expiry: touched.expiry || expiry.complete ? expiry.error : undefined,
    cvc: touched.cvc ? cvc.error : undefined,
    name: touched.name ? errors.name : undefined,
  };
  const firstError = shown.number ?? shown.expiry ?? shown.cvc;

  const blur = (part: keyof typeof touched) => () => setTouched((t) => (t[part] ? t : { ...t, [part]: true }));
  const back = (to: React.RefObject<HTMLInputElement | null>) => (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Backspace" && event.currentTarget.value === "" && to.current) {
      event.preventDefault();
      const el = to.current;
      el.focus();
      el.setSelectionRange(el.value.length, el.value.length);
    }
  };

  const numberProps = {
    ref: number.ref,
    type: "text",
    inputMode: "numeric" as const,
    autoComplete: "cc-number",
    autoCorrect: "off",
    spellCheck: false,
    placeholder: "1234 1234 1234 1234",
    value: number.text,
    disabled,
    "aria-invalid": shown.number ? true : undefined,
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      const atEnd = (e.target.selectionStart ?? 0) >= e.target.value.length;
      const next = number.onChange(e);
      if (atEnd && cardNumberReadyToAdvance(next) && !expiry.complete) expiry.ref.current?.focus();
    },
    onBlur: blur("number"),
  };
  const expiryProps = {
    ref: expiry.ref,
    type: "text",
    inputMode: "numeric" as const,
    autoComplete: "cc-exp",
    placeholder: msgs.expiryPlaceholder,
    value: expiry.text,
    disabled,
    "aria-invalid": shown.expiry ? true : undefined,
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      const next = expiry.onChange(e);
      if (validateExpiry(next) === null && !cvc.complete) cvc.ref.current?.focus();
    },
    onKeyDown: back(number.ref),
    onBlur: blur("expiry"),
  };
  const cvcProps = {
    ref: cvc.ref,
    type: "text",
    inputMode: "numeric" as const,
    autoComplete: "cc-csc",
    placeholder: cvc.length === 4 ? "1234" : "123",
    value: cvc.text,
    disabled,
    "aria-invalid": shown.cvc ? true : undefined,
    onChange: cvc.onChange,
    onKeyDown: back(expiry.ref),
    onBlur: blur("cvc"),
  };

  const nameField = withName ? (
    <Field invalid={Boolean(shown.name)}>
      <FieldLabel>{msgs.nameOnCard}</FieldLabel>
      <CardholderNameInput value={nameValue} onChange={(e) => setNameValue(e.target.value)} onBlur={blur("name")} disabled={disabled} />
      <FieldError>{shown.name}</FieldError>
    </Field>
  ) : null;

  if (layout === "stacked") {
    return (
      <div data-slot="card-field" data-layout="stacked" data-brand={number.brand} role="group" aria-labelledby={labelId} className={cn("grid gap-4", className)} {...props}>
        <p id={labelId} className="sr-only">{label}</p>
        <Field invalid={Boolean(shown.number)}>
          <FieldLabel>{msgs.cardNumber}</FieldLabel>
          <div className={framed(Boolean(shown.number))}>
            <FieldInput {...numberProps} className={cn(partClasses, "flex-1")} />
            <CardBrandMark brand={number.brand} messages={msgs} />
          </div>
          <FieldError>{shown.number}</FieldError>
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field invalid={Boolean(shown.expiry)}>
            <FieldLabel>{msgs.expiryDate}</FieldLabel>
            <FieldInput {...expiryProps} className={cn(controlClasses, "h-10 px-3 font-mono text-code tabular-nums")} />
            <FieldError>{shown.expiry}</FieldError>
          </Field>
          <Field invalid={Boolean(shown.cvc)}>
            <FieldLabel>{msgs.securityCode}</FieldLabel>
            <div className={framed(Boolean(shown.cvc), "pr-1.5")}>
              <FieldInput {...cvcProps} className={cn(partClasses, "flex-1")} />
              <CardCvcHint brand={number.brand} messages={msgs} />
            </div>
            <FieldError>{shown.cvc}</FieldError>
          </Field>
        </div>
        {nameField}
      </div>
    );
  }

  return (
    <div data-slot="card-field" data-layout="row" data-brand={number.brand} className={cn("grid gap-4", className)} {...props}>
      <div role="group" aria-labelledby={labelId} aria-describedby={firstError ? errorId : undefined} className="@container grid gap-1.5">
        <p id={labelId} className="text-label text-foreground">{label}</p>
        <div className={framed(Boolean(firstError), "gap-0 pr-1.5")}>
          {/* on narrow rows the brand mark gives its room to the digits */}
          <CardBrandMark brand={number.brand} messages={msgs} className="me-2.5 @max-[22rem]:hidden" />
          <input {...numberProps} aria-label={msgs.cardNumber} className={cn(partClasses, "flex-1")} />
          <input {...expiryProps} aria-label={msgs.expiryDateShort} className={cn(partClasses, "w-[4.75rem] shrink-0 text-center")} />
          <input {...cvcProps} aria-label={msgs.securityCode} className={cn(partClasses, "w-11 shrink-0 text-center")} />
          <CardCvcHint brand={number.brand} messages={msgs} />
        </div>
        {firstError ? (
          <p id={errorId} data-slot="card-field-error" className="flex items-center gap-1.5 text-body-sm font-medium text-destructive animate-enter-content before:size-1.5 before:shrink-0 before:rounded-full before:bg-destructive before:content-['']">{firstError}</p>
        ) : null}
      </div>
      {nameField}
    </div>
  );
}

/** An input wired to the surrounding Field's label and error. */
function FieldInput({ ref, ...props }: React.ComponentProps<"input">) {
  const field = useFieldControl(props);
  return <input ref={ref} {...props} {...field} aria-invalid={props["aria-invalid"] ?? field["aria-invalid"]} />;
}

/* -------------------------------------------------------------------------- */
/* Hosted fields                                                                */
/* -------------------------------------------------------------------------- */

/**
 * Stripe Elements Appearance, expressed in Kairos tokens. Hosted fields run in
 * an iframe that cannot read your CSS variables, so pass it through
 * `resolveStripeAppearance()` in the browser to get concrete values:
 *
 *   const appearance = resolveStripeAppearance();
 *   <Elements stripe={stripe} options={{ appearance }}>…
 */
export const stripeAppearance = {
  theme: "flat",
  labels: "above",
  variables: {
    colorPrimary: "var(--primary)",
    colorBackground: "var(--background)",
    colorText: "var(--foreground)",
    colorTextSecondary: "var(--muted-foreground)",
    colorTextPlaceholder: "var(--muted-foreground)",
    colorDanger: "var(--destructive)",
    colorSuccess: "var(--success)",
    colorWarning: "var(--warning)",
    colorIcon: "var(--muted-foreground)",
    fontFamily: "Funnel Sans, ui-sans-serif, system-ui, sans-serif",
    fontSizeBase: "14px",
    spacingUnit: "4px",
    borderRadius: "var(--radius-lg)",
    focusBoxShadow: "none",
    focusOutline: "2px solid var(--ring)",
  },
  rules: {
    ".Input": { backgroundColor: "var(--card)", border: "1px solid var(--input)", boxShadow: "none", padding: "10px 12px" },
    ".Input:focus": { border: "1px solid var(--ring)", outline: "2px solid var(--ring)" },
    ".Input--invalid": { border: "1px solid var(--destructive)", color: "var(--foreground)" },
    ".Label": { fontWeight: "500", color: "var(--foreground)", marginBottom: "6px" },
    ".Error": { color: "var(--destructive)", fontSize: "14px" },
    ".Tab": { border: "1px solid var(--border)", boxShadow: "none", backgroundColor: "transparent" },
    ".Tab--selected": { border: "1px solid var(--primary)", backgroundColor: "var(--raised)", color: "var(--foreground)" },
    ".Tab:focus": { outline: "2px solid var(--ring)", boxShadow: "none" },
  },
} as const;

type DeepStrings<T> = { -readonly [K in keyof T]: T[K] extends string ? string : DeepStrings<T[K]> };
export type ResolvedStripeAppearance = DeepStrings<typeof stripeAppearance>;

/** Converts any CSS colour the browser understands (oklch included) to rgb(), which Stripe accepts. */
function toRgb(color: string, ctx: CanvasRenderingContext2D | null): string {
  if (!ctx) return color;
  ctx.clearRect(0, 0, 1, 1);
  ctx.fillStyle = "#000";
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
  return a === 255 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${((a ?? 0) / 255).toFixed(3)})`;
}

/**
 * Reads the live Kairos tokens (theme, dark mode, brand seed) from `root` and
 * returns `stripeAppearance` with concrete values. Call it in the browser, and
 * again when the theme changes.
 */
export function resolveStripeAppearance(root: Element = document.documentElement): ResolvedStripeAppearance {
  const style = getComputedStyle(root);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const resolve = (value: string): string =>
    value.replace(/var\((--[\w-]+)\)/g, (_, name: string) => {
      const raw = style.getPropertyValue(name).trim();
      if (!raw) return "";
      return /^(oklch|oklab|lab|lch|color|hsl|rgb|#)/.test(raw) ? toRgb(raw, ctx) : raw;
    });
  const walk = (node: unknown): unknown =>
    typeof node === "string"
      ? resolve(node)
      : Object.fromEntries(Object.entries(node as Record<string, unknown>).map(([k, v]) => [k, walk(v)]));
  return walk(stripeAppearance) as ResolvedStripeAppearance;
}
