"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { formatCurrency, formatPercent } from "../lib/format.ts";
import { CurrencyInput } from "./currency-input.tsx";
import { Field, FieldDescription, FieldLabel } from "./field.tsx";
import { useLocale } from "./locale-provider.tsx";
import { NumberField } from "./number-field.tsx";
import { PercentInput } from "./percent-input.tsx";
import { SegmentedControl, SegmentedControlItem } from "./segmented-control.tsx";
import { Switch } from "./switch.tsx";

export interface PricingRules {
  basePrice: number | null;
  /** Friday and Saturday nights (the locale's weekend nights). null = same as base. */
  weekendPrice?: number | null;
  /** Ratio: 0.1 = 10% off stays of 7 nights or more. */
  weeklyDiscount?: number | null;
  /** Ratio, stays of 28 nights or more. */
  monthlyDiscount?: number | null;
  /** Booked at least `months` ahead. */
  earlyBird?: { months: number; discount: number } | null;
  /** Booked within `days` of check-in. */
  lastMinute?: { days: number; discount: number } | null;
  cleaningFee?: number | null;
  /** Per guest per night above `extraGuestAfter` guests. */
  extraGuestFee?: number | null;
  /** Default 2. */
  extraGuestAfter?: number;
}

/** Guests included in the price when `extraGuestAfter` is not set: the field shows it and the preview charges from it. */
const DEFAULT_EXTRA_GUEST_AFTER = 2;

export interface PricingPreviewStay {
  id: string;
  label: string;
  nights: number;
  weekendNights: number;
  guests: number;
}

/** Names of the default preview stays. */
export type DefaultPreviewStay = "weeknight" | "weekend" | "week" | "month";

const previewStayShapes: Omit<PricingPreviewStay, "label">[] = [
  { id: "weeknight", nights: 1, weekendNights: 0, guests: 2 },
  { id: "weekend", nights: 2, weekendNights: 2, guests: 2 },
  { id: "week", nights: 7, weekendNights: 2, guests: 2 },
  { id: "month", nights: 28, weekendNights: 8, guests: 2 },
];

const previewStaysFrom = (words: Record<DefaultPreviewStay, string>): PricingPreviewStay[] =>
  previewStayShapes.map((stay) => ({ ...stay, label: words[stay.id as DefaultPreviewStay] }));

/** What a guest pays and what the host earns for a stay under these rules. */
export function previewPricing(rules: PricingRules, stay: PricingPreviewStay, fees: { guestFeeRate: number; hostFeeRate: number }) {
  const base = rules.basePrice ?? 0;
  const weekend = rules.weekendPrice ?? base;
  const nightsTotal = base * (stay.nights - stay.weekendNights) + weekend * stay.weekendNights;
  const discountRate = stay.nights >= 28 && rules.monthlyDiscount ? rules.monthlyDiscount : stay.nights >= 7 && rules.weeklyDiscount ? rules.weeklyDiscount : 0;
  const discount = nightsTotal * discountRate;
  const extraGuests = Math.max(0, stay.guests - (rules.extraGuestAfter ?? DEFAULT_EXTRA_GUEST_AFTER));
  const extra = (rules.extraGuestFee ?? 0) * extraGuests * stay.nights;
  const cleaning = rules.cleaningFee ?? 0;
  const subtotal = nightsTotal - discount + extra + cleaning;
  const guestFee = subtotal * fees.guestFeeRate;
  const hostFee = subtotal * fees.hostFeeRate;
  return { nightsTotal, discount, discountRate, extra, cleaning, guestFee, hostFee, guestPays: subtotal + guestFee, hostEarns: subtotal - hostFee };
}

export interface PricingRulesEditorLabels {
  base: string;
  baseHint: string;
  weekend: string;
  weekendHint: string;
  discounts: string;
  weekly: string;
  weeklyHint: string;
  monthly: string;
  monthlyHint: string;
  earlyBird: string;
  earlyBirdHint: (months: number) => string;
  lastMinute: string;
  lastMinuteHint: (days: number) => string;
  monthsAhead: string;
  daysBefore: string;
  discount: string;
  fees: string;
  cleaning: string;
  extraGuest: string;
  extraGuestAfter: string;
  preview: string;
  previewStay: string;
  nights: (n: number, price: string) => string;
  discountLine: (pct: string) => string;
  extraGuestLine: string;
  cleaningLine: string;
  guestFee: string;
  guestPays: string;
  hostFee: string;
  youEarn: string;
  /** Names of the default preview stays (ignored when `previewStays` is given). */
  stays: Record<DefaultPreviewStay, string>;
}

export const defaultPricingLabels: PricingRulesEditorLabels = {
  base: "Base price",
  baseHint: "Per night, before fees and discounts.",
  weekend: "Weekend price",
  weekendHint: "Friday and Saturday nights. Leave empty to use the base price.",
  discounts: "Discounts",
  weekly: "Weekly discount",
  weeklyHint: "For stays of 7 nights or more.",
  monthly: "Monthly discount",
  monthlyHint: "For stays of 28 nights or more.",
  earlyBird: "Early bird",
  earlyBirdHint: (m) => `Booked ${m} ${m === 1 ? "month" : "months"} or more ahead.`,
  lastMinute: "Last minute",
  lastMinuteHint: (d) => `Booked ${d} ${d === 1 ? "day" : "days"} or less before arrival.`,
  monthsAhead: "Months ahead",
  daysBefore: "Days before",
  discount: "Discount",
  fees: "Fees",
  cleaning: "Cleaning fee",
  extraGuest: "Extra guest fee",
  extraGuestAfter: "After this many guests",
  preview: "Price preview",
  previewStay: "Sample stay",
  nights: (n, p) => `${n} ${n === 1 ? "night" : "nights"} · ${p}`,
  discountLine: (pct) => `Discount (${pct})`,
  extraGuestLine: "Extra guests",
  cleaningLine: "Cleaning fee",
  guestFee: "Guest service fee",
  guestPays: "Guest pays",
  hostFee: "Host service fee",
  youEarn: "You earn",
  stays: { weeknight: "1 weeknight", weekend: "Weekend", week: "1 week", month: "1 month" },
};

export const defaultPreviewStays: PricingPreviewStay[] = previewStaysFrom(defaultPricingLabels.stays);

export interface PricingRulesEditorProps extends Omit<React.ComponentProps<"div">, "onChange" | "defaultValue"> {
  value: PricingRules;
  onValueChange: (value: PricingRules) => void;
  currency?: string;
  locale?: string;
  /** Platform fee charged to the guest, as a ratio. Default 0.14. */
  guestFeeRate?: number;
  /** Platform fee taken from the host, as a ratio. Default 0.03. */
  hostFeeRate?: number;
  previewStays?: readonly PricingPreviewStay[];
  labels?: Partial<PricingRulesEditorLabels>;
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset data-slot="pricing-rules-section" className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5">
      <legend className="float-left mb-1 w-full font-display text-heading-4">{title}</legend>
      {children}
    </fieldset>
  );
}

/**
 * A host's pricing: base and weekend price, length-of-stay, early-bird and
 * last-minute discounts, cleaning and extra-guest fees, with a live preview
 * of what a guest pays and what the host earns for a sample stay.
 */
export function PricingRulesEditor({
  value,
  onValueChange,
  currency: currencyProp,
  locale,
  guestFeeRate = 0.14,
  hostFeeRate = 0.03,
  previewStays: previewStaysProp,
  labels: labelsProp,
  className,
  ...props
}: PricingRulesEditorProps) {
  const labels = { ...defaultPricingLabels, ...labelsProp };
  const previewStays = previewStaysProp ?? (labelsProp?.stays ? previewStaysFrom({ ...defaultPricingLabels.stays, ...labelsProp.stays }) : defaultPreviewStays);
  const ctx = useLocale(locale);
  const currency = currencyProp ?? ctx.currency;
  const money = (n: number) => formatCurrency(n, currency, ctx.locale);
  const set = (patch: Partial<PricingRules>) => onValueChange({ ...value, ...patch });
  const [stayId, setStayId] = React.useState(previewStays[1]?.id ?? previewStays[0]?.id ?? "");
  const stay = previewStays.find((s) => s.id === stayId) ?? previewStays[0]!;
  const p = previewPricing(value, stay, { guestFeeRate, hostFeeRate });

  return (
    <div data-slot="pricing-rules-editor" className={cn("@container grid gap-6 @4xl:grid-cols-[minmax(0,1fr)_20rem] @4xl:items-start", className)} {...props}>
      <div className="flex min-w-0 flex-col gap-5">
        <Section title={labels.base}>
          <div className="grid gap-4 @xl:grid-cols-2">
            <Field>
              <FieldLabel>{labels.base}</FieldLabel>
              <CurrencyInput value={value.basePrice} onValueChange={(n) => set({ basePrice: n })} currency={currency} locale={locale} size="lg" min={0} />
              <FieldDescription>{labels.baseHint}</FieldDescription>
            </Field>
            <Field>
              <FieldLabel>{labels.weekend}</FieldLabel>
              <CurrencyInput value={value.weekendPrice ?? null} onValueChange={(n) => set({ weekendPrice: n })} currency={currency} locale={locale} size="lg" min={0} />
              <FieldDescription>{labels.weekendHint}</FieldDescription>
            </Field>
          </div>
        </Section>

        <Section title={labels.discounts}>
          <div className="grid gap-4 @xl:grid-cols-2">
            <Field>
              <FieldLabel>{labels.weekly}</FieldLabel>
              <PercentInput value={value.weeklyDiscount ?? null} onValueChange={(n) => set({ weeklyDiscount: n })} locale={locale} max={0.9} step={0.01} />
              <FieldDescription>{labels.weeklyHint}</FieldDescription>
            </Field>
            <Field>
              <FieldLabel>{labels.monthly}</FieldLabel>
              <PercentInput value={value.monthlyDiscount ?? null} onValueChange={(n) => set({ monthlyDiscount: n })} locale={locale} max={0.9} step={0.01} />
              <FieldDescription>{labels.monthlyHint}</FieldDescription>
            </Field>
          </div>
          <RuleToggle
            title={labels.earlyBird}
            hint={value.earlyBird ? labels.earlyBirdHint(value.earlyBird.months) : labels.earlyBirdHint(3)}
            on={!!value.earlyBird}
            onChange={(on) => set({ earlyBird: on ? { months: 3, discount: 0.05 } : null })}
          >
            {value.earlyBird ? (
              <div className="grid grid-cols-2 gap-3">
                <Field>
                  <FieldLabel>{labels.monthsAhead}</FieldLabel>
                  <NumberField value={value.earlyBird.months} min={1} max={24} onValueChange={(n) => set({ earlyBird: { ...value.earlyBird!, months: n ?? 1 } })} locale={locale} />
                </Field>
                <Field>
                  <FieldLabel>{labels.discount}</FieldLabel>
                  <PercentInput value={value.earlyBird.discount} max={0.9} step={0.01} onValueChange={(n) => set({ earlyBird: { ...value.earlyBird!, discount: n ?? 0 } })} locale={locale} />
                </Field>
              </div>
            ) : null}
          </RuleToggle>
          <RuleToggle
            title={labels.lastMinute}
            hint={value.lastMinute ? labels.lastMinuteHint(value.lastMinute.days) : labels.lastMinuteHint(7)}
            on={!!value.lastMinute}
            onChange={(on) => set({ lastMinute: on ? { days: 7, discount: 0.1 } : null })}
          >
            {value.lastMinute ? (
              <div className="grid grid-cols-2 gap-3">
                <Field>
                  <FieldLabel>{labels.daysBefore}</FieldLabel>
                  <NumberField value={value.lastMinute.days} min={1} max={28} onValueChange={(n) => set({ lastMinute: { ...value.lastMinute!, days: n ?? 1 } })} locale={locale} />
                </Field>
                <Field>
                  <FieldLabel>{labels.discount}</FieldLabel>
                  <PercentInput value={value.lastMinute.discount} max={0.9} step={0.01} onValueChange={(n) => set({ lastMinute: { ...value.lastMinute!, discount: n ?? 0 } })} locale={locale} />
                </Field>
              </div>
            ) : null}
          </RuleToggle>
        </Section>

        <Section title={labels.fees}>
          <div className="grid gap-4 @xl:grid-cols-3">
            <Field>
              <FieldLabel>{labels.cleaning}</FieldLabel>
              <CurrencyInput value={value.cleaningFee ?? null} onValueChange={(n) => set({ cleaningFee: n })} currency={currency} locale={locale} min={0} />
            </Field>
            <Field>
              <FieldLabel>{labels.extraGuest}</FieldLabel>
              <CurrencyInput value={value.extraGuestFee ?? null} onValueChange={(n) => set({ extraGuestFee: n })} currency={currency} locale={locale} min={0} />
            </Field>
            <Field>
              <FieldLabel>{labels.extraGuestAfter}</FieldLabel>
              <NumberField value={value.extraGuestAfter ?? DEFAULT_EXTRA_GUEST_AFTER} min={1} max={16} onValueChange={(n) => set({ extraGuestAfter: n ?? 1 })} locale={locale} />
            </Field>
          </div>
        </Section>
      </div>

      <aside data-slot="pricing-rules-preview" aria-label={labels.preview} className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 @4xl:sticky @4xl:top-6">
        <h3 className="font-display text-heading-4">{labels.preview}</h3>
        <SegmentedControl aria-label={labels.previewStay} value={stayId} onValueChange={setStayId} size="sm" fullWidth className="flex-wrap">
          {previewStays.map((s) => (
            <SegmentedControlItem key={s.id} value={s.id}>
              {s.label}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
        <dl aria-live="polite" className="flex flex-col gap-2 text-body-sm">
          <Line label={labels.nights(stay.nights, money(p.nightsTotal / Math.max(1, stay.nights)))} value={money(p.nightsTotal)} />
          {p.discount ? <Line label={labels.discountLine(formatPercent(p.discountRate, ctx.locale))} value={`−${money(p.discount)}`} /> : null}
          {p.extra ? <Line label={labels.extraGuestLine} value={money(p.extra)} /> : null}
          {p.cleaning ? <Line label={labels.cleaningLine} value={money(p.cleaning)} /> : null}
          <Line label={labels.guestFee} value={money(p.guestFee)} muted />
          <div className="mt-1 flex items-baseline justify-between gap-3 border-t border-border pt-3">
            <dt className="text-label">{labels.guestPays}</dt>
            <dd className="font-display text-heading-4 tabular-nums">{money(p.guestPays)}</dd>
          </div>
          <Line label={labels.hostFee} value={`−${money(p.hostFee)}`} muted />
          <div className="flex items-baseline justify-between gap-3 rounded-xl bg-raised px-3 py-2.5">
            <dt className="text-label">{labels.youEarn}</dt>
            <dd className="font-display text-heading-3 tabular-nums">{money(p.hostEarns)}</dd>
          </div>
        </dl>
      </aside>
    </div>
  );
}

function Line({ label, value, muted }: { label: React.ReactNode; value: React.ReactNode; muted?: boolean }) {
  return (
    <div className={cn("flex justify-between gap-3", muted && "text-muted-foreground")}>
      <dt>{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
}

function RuleToggle({ title, hint, on, onChange, children }: { title: string; hint: string; on: boolean; onChange: (on: boolean) => void; children?: React.ReactNode }) {
  const id = React.useId();
  return (
    <div data-slot="pricing-rules-toggle" data-state={on ? "on" : "off"} className="flex flex-col gap-3 border-t border-border pt-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <label htmlFor={id} className="text-label">
            {title}
          </label>
          <p className="text-caption text-muted-foreground">{hint}</p>
        </div>
        <Switch id={id} checked={on} onCheckedChange={onChange} />
      </div>
      {children}
    </div>
  );
}
