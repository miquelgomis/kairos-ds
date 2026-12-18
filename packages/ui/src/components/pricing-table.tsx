"use client";

import * as React from "react";
import { RadioGroup as RadioGroupPrimitive } from "radix-ui";
import { cn } from "../lib/cn.ts";
import { revealPastStickyStart } from "../lib/sticky-focus.ts";
import { formatCurrency, formatNumber } from "../lib/format.ts";
import { CheckIcon, MinusIcon } from "../lib/icons.tsx";
import { useLocale, useProvidedCurrency } from "./locale-provider.tsx";

export type BillingPeriod = "monthly" | "yearly";

interface PricingContextValue {
  period: BillingPeriod;
  setPeriod: (period: BillingPeriod) => void;
  currency: string;
  locale: string | undefined;
  labels: PricingTableLabels;
}

export interface PricingTableLabels {
  monthly: string;
  yearly: string;
  billingPeriod: string;
  recommended: string;
  /** After a price. */
  perMonth: string;
  /** Under a yearly price: the yearly total, formatted in the currency and locale. */
  billedYearly: (amount: string) => string;
  freeForever: string;
  billedMonthly: string;
  /** Under a one-time price. */
  oneTime: string;
  /** After a feature that is not included, for screen readers. */
  notIncludedFeature: string;
  /** Comparison cells, for screen readers. */
  included: string;
  notIncluded: string;
  compare: string;
  planToCompare: string;
}

export const defaultPricingTableLabels: PricingTableLabels = {
  monthly: "Monthly",
  yearly: "Yearly",
  billingPeriod: "Billing period",
  recommended: "Recommended",
  perMonth: "/ month",
  billedYearly: (amount) => `Billed yearly at ${amount}`,
  freeForever: "Free forever",
  billedMonthly: "Billed monthly",
  oneTime: "One-time payment",
  notIncludedFeature: " (not included)",
  included: "Included",
  notIncluded: "Not included",
  compare: "Compare plans",
  planToCompare: "Plan to compare",
};

const PricingContext = React.createContext<PricingContextValue | null>(null);

/** The words of the nearest PricingTable, or the defaults outside one. */
function usePricingLabels() {
  return React.use(PricingContext)?.labels ?? defaultPricingTableLabels;
}

export function usePricing() {
  const context = React.use(PricingContext);
  if (!context) throw new Error("Pricing parts must be used within <PricingTable>");
  return context;
}

/** Percentage saved by paying yearly instead of twelve monthly payments, rounded down. */
export function pricingSavings(monthly: number, yearly: number): number {
  if (monthly <= 0) return 0;
  const savings = Math.floor((1 - yearly / (monthly * 12)) * 100 + 1e-9);
  return Number.isFinite(savings) ? Math.max(0, savings) : 0;
}

function formatMoney(value: number, currency: string, locale: string | undefined) {
  // a missing, broken or negative amount never prints as a price ("NaN €", "-20 €")
  if (!Number.isFinite(value) || value < 0) return "—";
  // whole prices drop their minor units: €20, not €20.00
  const digits = Number.isInteger(value) ? { minimumFractionDigits: 0, maximumFractionDigits: 0 } : {};
  try {
    return formatCurrency(value, currency, locale, digits);
  } catch {
    // a code Intl refuses ("EURO") throws a RangeError: show the number and the code as given instead
    return `${formatNumber(value, locale, { maximumFractionDigits: 2, ...digits })} ${currency}`.trim();
  }
}

export interface PricingTableProps extends React.ComponentProps<"section"> {
  period?: BillingPeriod;
  defaultPeriod?: BillingPeriod;
  onPeriodChange?: (period: BillingPeriod) => void;
  /** ISO 4217 code. Default: the nearest LocaleProvider's currency, else "EUR". */
  currency?: string;
  /** BCP 47 locale for number formatting. Defaults to the LocaleProvider's. */
  locale?: string;
  contained?: boolean;
  /** No section padding: for a table inside another section (a column, a card, a dialog). */
  bare?: boolean;
  /** Every string of the parts inside, for translation. Defaults in defaultPricingTableLabels. */
  labels?: Partial<PricingTableLabels>;
}

/** Plans side by side, a billing-period switch, and an optional comparison table. */
export function PricingTable({
  period: periodProp,
  defaultPeriod = "monthly",
  onPeriodChange,
  currency: currencyProp,
  locale,
  contained = true,
  bare = false,
  labels: labelsProp,
  className,
  children,
  ...props
}: PricingTableProps) {
  const labels = React.useMemo(() => ({ ...defaultPricingTableLabels, ...labelsProp }), [labelsProp]);
  // useLocale validates the override: a tag Intl can't read falls back instead of throwing a RangeError.
  const { locale: resolvedLocale } = useLocale(locale);
  const providedCurrency = useProvidedCurrency();
  const currency = currencyProp ?? providedCurrency ?? "EUR";
  const [uncontrolled, setUncontrolled] = React.useState<BillingPeriod>(defaultPeriod);
  const period = periodProp ?? uncontrolled;
  const setPeriod = React.useCallback(
    (next: BillingPeriod) => {
      if (periodProp === undefined) setUncontrolled(next);
      onPeriodChange?.(next);
    },
    [periodProp, onPeriodChange],
  );
  const context = React.useMemo(
    () => ({ period, setPeriod, currency, locale: resolvedLocale, labels }),
    [period, setPeriod, currency, resolvedLocale, labels],
  );
  return (
    <PricingContext value={context}>
      <section
        data-slot="pricing-table"
        data-period={period}
        data-bare={bare ? "" : undefined}
        className={cn("@container/pricing w-full text-foreground", !bare && "py-16 @3xl/pricing:py-24", className)}
        {...props}
      >
        <div className={cn("grid gap-10 @3xl/pricing:gap-14", !bare && "px-5 @3xl/pricing:px-8", contained && "mx-auto max-w-7xl")}>{children}</div>
      </section>
    </PricingContext>
  );
}

export function PricingHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="pricing-header"
      className={cn("mx-auto grid max-w-2xl justify-items-center gap-4 text-center", className)}
      {...props}
    />
  );
}

export function PricingTitle({ className, ...props }: React.ComponentProps<"h2">) {
  return <h2 data-slot="pricing-title" className={cn("font-display text-heading-2 tracking-[-0.04em] text-balance @3xl/pricing:text-[3rem] @3xl/pricing:leading-[0.98]", className)} {...props} />;
}

export function PricingDescription({ className, ...props }: React.ComponentProps<"p">) {
  return <p data-slot="pricing-description" className={cn("max-w-[56ch] text-pretty text-body-lg text-muted-foreground", className)} {...props} />;
}

export interface PricingPeriodToggleProps extends Omit<React.ComponentProps<typeof RadioGroupPrimitive.Root>, "value" | "onValueChange" | "defaultValue"> {
  monthlyLabel?: React.ReactNode;
  yearlyLabel?: React.ReactNode;
  /** Shown beside the yearly option, e.g. "Save 20%" (use pricingSavings). */
  savings?: React.ReactNode;
}

/** A two-option segmented switch. A radio group: arrow keys move between periods. */
export function PricingPeriodToggle({
  monthlyLabel,
  yearlyLabel,
  savings,
  className,
  "aria-label": ariaLabelProp,
  ...props
}: PricingPeriodToggleProps) {
  const { period, setPeriod, labels } = usePricing();
  const ariaLabel = ariaLabelProp ?? labels.billingPeriod;
  const item = cn(
    "pressable focus-ring relative inline-flex h-9 items-center gap-2 rounded-full px-4 text-label text-muted-foreground",
    "hover:text-foreground data-[state=checked]:bg-foreground data-[state=checked]:text-background",
  );
  return (
    <RadioGroupPrimitive.Root
      data-slot="pricing-period-toggle"
      aria-label={ariaLabel}
      orientation="horizontal"
      value={period}
      onValueChange={(value) => setPeriod(value as BillingPeriod)}
      className={cn("inline-flex items-center gap-1 rounded-full border border-input p-1", className)}
      {...props}
    >
      <RadioGroupPrimitive.Item value="monthly" className={item}>
        {monthlyLabel ?? labels.monthly}
      </RadioGroupPrimitive.Item>
      <RadioGroupPrimitive.Item value="yearly" className={item}>
        {yearlyLabel ?? labels.yearly}
        {savings ? (
          <span data-slot="pricing-savings" className="rounded-full bg-highlight px-2 py-0.5 text-caption font-semibold text-highlight-foreground tabular-nums">
            {savings}
          </span>
        ) : null}
      </RadioGroupPrimitive.Item>
    </RadioGroupPrimitive.Root>
  );
}

export interface PricingPlansProps extends React.ComponentProps<"ul"> {
  /**
   * grid: one column on phones, then as many as fit.
   * carousel: one row that scrolls sideways with snap points, for a narrow column. Room is kept above for the Recommended sticker.
   */
  layout?: "grid" | "carousel";
}

/** The plan cards. */
export function PricingPlans({ layout = "grid", className, ...props }: PricingPlansProps) {
  return (
    <ul
      data-slot="pricing-plans"
      data-layout={layout}
      className={cn(
        layout === "carousel"
          ? [
              // pt-4 keeps the sticker (-top-3.5) inside the scroller, which clips both axes; pb-2 the card shadow.
              "flex snap-x snap-mandatory scroll-px-1 items-stretch gap-4 overflow-x-auto overscroll-x-contain px-1 pt-4 pb-2",
              "[&>li]:w-[min(18rem,85%)] [&>li]:shrink-0 [&>li]:snap-start",
            ]
          : "grid items-stretch gap-4 @2xl/pricing:grid-cols-[repeat(auto-fit,minmax(14rem,1fr))]",
        className,
      )}
      {...props}
    />
  );
}

export interface PricingPlanProps extends React.ComponentProps<"li"> {
  /** The recommended plan: a 2px ink outline, a lifted shadow and a pink sticker. */
  highlighted?: boolean;
  /** Label shown on the highlighted plan. Default "Recommended". */
  highlightLabel?: React.ReactNode;
}

export function PricingPlan({ highlighted = false, highlightLabel, className, children, ...props }: PricingPlanProps) {
  const labels = usePricingLabels();
  const labelId = React.useId();
  return (
    <li
      data-slot="pricing-plan"
      data-highlighted={highlighted ? "" : undefined}
      aria-describedby={highlighted ? labelId : undefined}
      className={cn(
        "relative flex flex-col gap-6 rounded-2xl border border-border bg-card p-6 text-card-foreground",
        highlighted && "border-2 border-foreground p-[calc(--spacing(6)-1px)] shadow-sm",
        className,
      )}
      {...props}
    >
      {highlighted ? (
        <span
          id={labelId}
          data-slot="pricing-plan-badge"
          className="absolute -top-3.5 right-5 rotate-2 rounded-full bg-highlight px-3 py-1 text-caption font-semibold text-highlight-foreground shadow-xs"
        >
          {highlightLabel ?? labels.recommended}
        </span>
      ) : null}
      {children}
    </li>
  );
}

export function PricingPlanHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="pricing-plan-header" className={cn("grid gap-1.5", className)} {...props} />;
}

export function PricingPlanName({ className, ...props }: React.ComponentProps<"h3">) {
  return <h3 data-slot="pricing-plan-name" className={cn("font-display text-heading-3", className)} {...props} />;
}

export function PricingPlanDescription({ className, ...props }: React.ComponentProps<"p">) {
  return <p data-slot="pricing-plan-description" className={cn("text-body-sm text-muted-foreground", className)} {...props} />;
}

export interface PricingPriceProps extends React.ComponentProps<"div"> {
  /** Price per month when billed monthly. */
  monthly?: number;
  /** A one-time price: no period, "One-time payment" beneath. Wins over monthly and yearly. */
  once?: number;
  /** Price per year when billed yearly. Omit when the plan has one price. */
  yearly?: number;
  /** Unit after the price. Default "/ month". */
  unit?: React.ReactNode;
  /** Replaces the number, e.g. "Custom" for an enterprise plan. */
  custom?: React.ReactNode;
  /** Replaces the line under the price ("Billed yearly at €192"). */
  note?: React.ReactNode;
}

/**
 * The price for the selected period. Yearly prices are shown per month, with
 * the yearly total beneath, so plans compare like for like.
 */
export function PricingPrice({ monthly, once, yearly, unit, custom, note, className, ...props }: PricingPriceProps) {
  const { period, currency, locale, labels } = usePricing();
  const oneTime = custom === undefined && once !== undefined;
  const yearlyBilling = !oneTime && period === "yearly" && yearly !== undefined;
  const amount = oneTime ? once : yearlyBilling ? yearly / 12 : (monthly ?? NaN);
  const valid = Number.isFinite(amount) && amount >= 0 && (!yearlyBilling || (Number.isFinite(yearly) && yearly >= 0));
  // A one-time price has no unit unless one is passed ("/ seat").
  const unitText = custom ? null : oneTime ? unit : (unit ?? labels.perMonth);
  return (
    <div data-slot="pricing-price" data-period={oneTime ? "once" : period} className={cn("grid gap-1", className)} {...props}>
      <p className="flex items-baseline gap-1.5">
        <span className="font-display text-figure tracking-[-0.04em] tabular-nums @3xl/pricing:text-[3rem]">
          {custom ?? formatMoney(amount, currency, locale)}
        </span>
        {unitText != null && unitText !== false && valid ? <span className="text-body-sm text-muted-foreground">{unitText}</span> : null}
      </p>
      <p className="min-h-[1lh] text-caption text-muted-foreground">
        {note !== undefined
          ? note
          : custom || !valid
          ? null
          : oneTime
            ? labels.oneTime
            : yearlyBilling
            ? labels.billedYearly(formatMoney(yearly, currency, locale))
            : monthly === 0
              ? labels.freeForever
              : labels.billedMonthly}
      </p>
    </div>
  );
}

/** One full-width call to action at the foot of the plan. Primary only on the highlighted plan. */
export function PricingPlanAction({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="pricing-plan-action" className={cn("grid [&_[data-slot=button]]:w-full", className)} {...props} />;
}

export function PricingPlanFeatures({ className, ...props }: React.ComponentProps<"ul">) {
  return (
    <ul
      data-slot="pricing-plan-features"
      className={cn("grid gap-2.5 border-t border-border pt-5 text-body-sm [&_svg]:shrink-0", className)}
      {...props}
    />
  );
}

export interface PricingPlanFeatureProps extends React.ComponentProps<"li"> {
  /** False draws a dash and says "Not included" to assistive technology. Default true. */
  included?: boolean;
}

export function PricingPlanFeature({ included = true, className, children, ...props }: PricingPlanFeatureProps) {
  const labels = usePricingLabels();
  return (
    <li
      data-slot="pricing-plan-feature"
      data-included={included}
      className={cn("flex items-start gap-2.5", !included && "text-muted-foreground", className)}
      {...props}
    >
      {included ? (
        <span aria-hidden="true" className="mt-[0.1em] grid size-5 shrink-0 place-content-center rounded-full bg-foreground text-background">
          <CheckIcon className="size-3.5" />
        </span>
      ) : (
        <span aria-hidden="true" className="mt-[0.1em] grid size-5 shrink-0 place-content-center rounded-full bg-foreground/15 text-muted-foreground">
          <MinusIcon className="size-3.5" />
        </span>
      )}
      <span>
        {children}
        {included ? null : <span className="sr-only">{labels.notIncludedFeature}</span>}
      </span>
    </li>
  );
}

export type PricingComparisonValue = boolean | React.ReactNode;

export interface PricingComparisonRow {
  label: React.ReactNode;
  /** One value per plan: true, false, or text such as "10 GB". */
  values: readonly PricingComparisonValue[];
}

export interface PricingComparisonSection {
  title?: React.ReactNode;
  rows: readonly PricingComparisonRow[];
}

export interface PricingComparisonProps extends Omit<React.ComponentProps<"div">, "title"> {
  plans: readonly React.ReactNode[];
  sections: readonly PricingComparisonSection[];
  /** Column index of the highlighted plan. */
  highlight?: number;
  /** Table caption. Visually hidden unless showCaption. */
  caption?: React.ReactNode;
  showCaption?: boolean;
}

function ComparisonCell({ value }: { value: PricingComparisonValue }) {
  const labels = usePricingLabels();
  if (value === true) {
    return (
      <>
        <CheckIcon className="mx-auto size-4 text-foreground" />
        <span className="sr-only">{labels.included}</span>
      </>
    );
  }
  if (value === false || value === null || value === undefined) {
    return (
      <>
        <MinusIcon className="mx-auto size-4 text-muted-foreground" />
        <span className="sr-only">{labels.notIncluded}</span>
      </>
    );
  }
  return <span className="text-body-sm tabular-nums">{value}</span>;
}

/**
 * Every feature against every plan. A real table on wide containers; on a
 * phone-width container it becomes one plan at a time, picked with a
 * segmented switch, so nothing scrolls sideways.
 */
export function PricingComparison({
  plans,
  sections,
  highlight,
  caption: captionProp,
  showCaption = false,
  className,
  ...props
}: PricingComparisonProps) {
  const labels = usePricingLabels();
  const caption = captionProp ?? labels.compare;
  const [mobilePlan, setMobilePlan] = React.useState(String(highlight ?? 0));
  const planIndex = Number(mobilePlan);
  const name = typeof caption === "string" ? caption : labels.compare;
  return (
    <div data-slot="pricing-comparison" className={cn("@container/compare min-w-0 [--pricing-surface:var(--background)]", className)} {...props}>
    {/* phone widths: one plan at a time */}
    <div data-slot="pricing-comparison-stacked" className="grid gap-4 @xl/compare:hidden">
      <p className={cn("font-display text-heading-3", !showCaption && "sr-only")}>{caption}</p>
      <RadioGroupPrimitive.Root
        aria-label={labels.planToCompare}
        orientation="horizontal"
        value={mobilePlan}
        onValueChange={setMobilePlan}
        className="flex w-full items-center gap-1 rounded-full border border-input p-1"
      >
        {plans.map((plan, i) => (
          <RadioGroupPrimitive.Item
            key={i}
            value={String(i)}
            className="pressable focus-ring inline-flex h-9 min-w-0 flex-1 items-center justify-center truncate rounded-full px-3 text-label text-muted-foreground hover:text-foreground data-[state=checked]:bg-foreground data-[state=checked]:text-background"
          >
            {plan}
          </RadioGroupPrimitive.Item>
        ))}
      </RadioGroupPrimitive.Root>
      {sections.map((section, s) => (
        <section key={s} className="grid" aria-label={typeof section.title === "string" ? section.title : undefined}>
          {section.title ? <h4 className="pt-3 pb-1 font-display text-heading-4">{section.title}</h4> : null}
          <dl className="grid">
            {section.rows.map((row, r) => (
              <div key={r} className="flex items-center justify-between gap-4 border-b border-border py-3 text-body-sm">
                <dt>{row.label}</dt>
                <dd className="shrink-0 text-right">
                  <ComparisonCell value={row.values[planIndex]} />
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
    <div
      data-slot="pricing-comparison-table"
      role="region"
      aria-label={name}
      tabIndex={0}
      onFocus={revealPastStickyStart}
      className="focus-ring hidden overflow-x-auto rounded-lg @xl/compare:block"
    >
      <table className="w-full min-w-[36rem] border-collapse text-body-sm">
        <caption className={cn("pb-4 text-start font-display text-heading-3", !showCaption && "sr-only")}>{caption}</caption>
        <thead>
          <tr className="border-b border-border">
            <td className="sticky start-0 z-10 bg-(--pricing-surface)" />
            {plans.map((plan, i) => (
              <th
                key={i}
                scope="col"
                data-highlighted={i === highlight ? "" : undefined}
                className="px-3 py-3 text-center text-label data-highlighted:rounded-t-xl data-highlighted:bg-foreground/5"
              >
                {plan}
              </th>
            ))}
          </tr>
        </thead>
        {sections.map((section, s) => (
          <tbody key={s}>
            {section.title ? (
              <tr>
                <th
                  scope="colgroup"
                  colSpan={plans.length + 1}
                  className="sticky start-0 bg-(--pricing-surface) pt-7 pb-2 text-start font-display text-heading-4"
                >
                  {section.title}
                </th>
              </tr>
            ) : null}
            {section.rows.map((row, r) => (
              <tr key={r} className="border-b border-border">
                <th scope="row" className="sticky start-0 z-10 bg-(--pricing-surface) py-3 pe-4 text-start font-normal">
                  {row.label}
                </th>
                {plans.map((_, i) => (
                  <td
                    key={i}
                    data-highlighted={i === highlight ? "" : undefined}
                    className="px-3 py-3 text-center data-highlighted:bg-foreground/5"
                  >
                    <ComparisonCell value={row.values[i]} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        ))}
      </table>
    </div>
    </div>
  );
}
