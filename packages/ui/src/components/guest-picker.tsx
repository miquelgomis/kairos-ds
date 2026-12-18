"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { formatNumber } from "../lib/format.ts";
import { MinusIcon, PlusIcon } from "../lib/icons.tsx";
import { useLocale } from "./locale-provider.tsx";

export interface GuestCounts {
  adults: number;
  children: number;
  infants: number;
  pets: number;
}

export type GuestCategory = keyof GuestCounts;

export interface GuestPickerLabels {
  title: Record<GuestCategory, string>;
  description: Record<GuestCategory, React.ReactNode>;
  decrease: (category: string) => string;
  increase: (category: string) => string;
  /** "2 guests", "1 infant", "1 pet". Used by the summary. */
  count: Record<"guests" | "infants" | "pets", (n: number, formatted: string) => string>;
  addGuests: string;
  maxGuests: (n: number) => string;
  petsNotAllowed: string;
  childAge: (i: number) => string;
  childAgePlaceholder: string;
  years: (n: number) => string;
  adultRequired: string;
}

const plural = (one: string, other: string) => (n: number, f: string) => `${f} ${n === 1 ? one : other}`;

export const defaultGuestPickerLabels: GuestPickerLabels = {
  title: { adults: "Adults", children: "Children", infants: "Infants", pets: "Pets" },
  description: { adults: "Ages 13 or above", children: "Ages 2–12", infants: "Under 2", pets: "Bringing a service animal? They don't count" },
  decrease: (c) => `Remove one from ${c.toLowerCase()}`,
  increase: (c) => `Add one to ${c.toLowerCase()}`,
  count: { guests: plural("guest", "guests"), infants: plural("infant", "infants"), pets: plural("pet", "pets") },
  addGuests: "Add guests",
  maxGuests: (n) => `This place has a maximum of ${n} ${n === 1 ? "guest" : "guests"}, not including infants.`,
  petsNotAllowed: "This place doesn't allow pets.",
  childAge: (i) => `Age of child ${i}`,
  childAgePlaceholder: "Age",
  years: (n) => (n === 0 ? "Under 1" : n === 1 ? "1 year" : `${n} years`),
  adultRequired: "An adult was added: children travel with an adult.",
};

export const emptyGuests: GuestCounts = { adults: 0, children: 0, infants: 0, pets: 0 };

/** A head count that is a real number of people: NaN, Infinity or a negative count reads as 0, fractions round down. */
function headCount(n: number): number {
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}

/** Counts with every category a real number of people, so nothing prints "NaN", "-1" or "∞". */
function toGuestCounts(counts: GuestCounts): GuestCounts {
  const next = { adults: headCount(counts.adults), children: headCount(counts.children), infants: headCount(counts.infants), pets: headCount(counts.pets) };
  return next.adults === counts.adults && next.children === counts.children && next.infants === counts.infants && next.pets === counts.pets ? counts : next;
}

/**
 * "2 guests · 1 infant · 1 pet", or "Add guests" when empty. Adults and
 * children count as guests; infants and pets are listed apart, as hosts
 * count them apart.
 */
export function formatGuestSummary(countsProp: GuestCounts, locale = "en-US", labels: Partial<GuestPickerLabels> = {}): string {
  const l = { ...defaultGuestPickerLabels, ...labels };
  const counts = toGuestCounts(countsProp);
  const guests = counts.adults + counts.children;
  const parts: string[] = [];
  if (guests) parts.push(l.count.guests(guests, formatNumber(guests, locale)));
  if (counts.infants) parts.push(l.count.infants(counts.infants, formatNumber(counts.infants, locale)));
  if (counts.pets) parts.push(l.count.pets(counts.pets, formatNumber(counts.pets, locale)));
  return parts.length ? parts.join(" · ") : l.addGuests;
}

/* -------------------------------------------------------------------------------------------------
 * Stepper
 * -----------------------------------------------------------------------------------------------*/

export interface GuestStepperProps extends Omit<React.ComponentProps<"div">, "onChange"> {
  value: number;
  onValueChange: (value: number) => void;
  min?: number;
  max?: number;
  /** Names the number in button labels: "Adults". */
  label: string;
  disabled?: boolean;
  decrementLabel?: string;
  incrementLabel?: string;
  decrementIcon?: React.ReactNode;
  incrementIcon?: React.ReactNode;
  locale?: string;
}

const stepButton = cn(
  "pressable focus-ring grid size-9 place-content-center rounded-full border border-input text-foreground",
  "transition-colors motion-hover hover:border-foreground hover:bg-accent",
  "disabled:pointer-events-none disabled:opacity-35",
  "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_[data-icon]]:shrink-0",
);

/** Round − and + buttons around a count. Both buttons are tab stops; the count is announced as it changes. */
export function GuestStepper({
  value: valueProp,
  onValueChange,
  min = 0,
  max,
  label,
  disabled,
  decrementLabel,
  incrementLabel,
  decrementIcon,
  incrementIcon,
  locale,
  className,
  ...props
}: GuestStepperProps) {
  const loc = useLocale(locale).locale;
  // NaN, Infinity or a count under min is never shown or stepped from: it reads as min.
  const value = Number.isFinite(valueProp) ? Math.max(min, valueProp) : min;
  const atMin = value <= min;
  const atMax = max !== undefined && value >= max;
  return (
    <div
      data-slot="guest-stepper"
      data-state={atMax ? "max" : atMin ? "min" : "between"}
      role="group"
      aria-label={label}
      className={cn("inline-flex items-center gap-3", className)}
      {...props}
    >
      <button
        type="button"
        data-slot="guest-stepper-decrement"
        className={stepButton}
        disabled={disabled || atMin}
        aria-label={decrementLabel ?? defaultGuestPickerLabels.decrease(label)}
        onClick={() => onValueChange(Math.max(min, value - 1))}
      >
        {decrementIcon ?? <MinusIcon />}
      </button>
      <output aria-live="polite" data-slot="guest-stepper-value" className="min-w-5 text-center text-body font-semibold tabular-nums">
        {formatNumber(value, loc)}
      </output>
      <button
        type="button"
        data-slot="guest-stepper-increment"
        className={stepButton}
        disabled={disabled || atMax}
        aria-label={incrementLabel ?? defaultGuestPickerLabels.increase(label)}
        onClick={() => onValueChange(max === undefined ? value + 1 : Math.min(max, value + 1))}
      >
        {incrementIcon ?? <PlusIcon />}
      </button>
    </div>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Picker
 * -----------------------------------------------------------------------------------------------*/

export interface GuestPickerProps extends Omit<React.ComponentProps<"div">, "defaultValue" | "onChange"> {
  value?: GuestCounts;
  defaultValue?: GuestCounts;
  onValueChange?: (value: GuestCounts) => void;
  /** Adults plus children. Infants and pets do not count, as on most stay platforms. Default 16. */
  maxGuests?: number;
  /** Default 5. */
  maxInfants?: number;
  /** 0 says the place doesn't allow pets. Default 5. */
  maxPets?: number;
  /** Which rows to show. Default all four. Restaurants show only adults and children. */
  categories?: readonly GuestCategory[];
  /** Ask each child's age (hotels price by age). Controlled with `childAges`. */
  childAges?: (number | undefined)[];
  onChildAgesChange?: (ages: (number | undefined)[]) => void;
  /** Icons per row, from any icon set. */
  icons?: Partial<Record<GuestCategory, React.ReactNode>>;
  labels?: Partial<GuestPickerLabels>;
  locale?: string;
}

/**
 * Counters for adults, children, infants and pets with the rules hosts use:
 * a maximum of guests (infants and pets apart), no children without an adult,
 * pets only where allowed, and optional ages for each child.
 */
export function GuestPicker({
  value: valueProp,
  defaultValue,
  onValueChange,
  maxGuests = 16,
  maxInfants = 5,
  maxPets = 5,
  categories = ["adults", "children", "infants", "pets"],
  childAges,
  onChildAgesChange,
  icons,
  labels: labelsProp,
  locale,
  className,
  ...props
}: GuestPickerProps) {
  const labels = {
    ...defaultGuestPickerLabels,
    ...labelsProp,
    title: { ...defaultGuestPickerLabels.title, ...labelsProp?.title },
    description: { ...defaultGuestPickerLabels.description, ...labelsProp?.description },
  };
  const [internal, setInternal] = React.useState<GuestCounts>(defaultValue ?? { ...emptyGuests, adults: 1 });
  // Corrupt counts from data (NaN, -1, Infinity) read as 0: never printed, never used for the limits.
  const value = toGuestCounts(valueProp ?? internal);
  const guests = value.adults + value.children;
  const others = value.children + value.infants + value.pets;

  const set = (category: GuestCategory, n: number) => {
    let next = { ...value, [category]: n };
    // Children, infants and pets travel with an adult.
    // The adult counts towards maxGuests: when there is no room for both, the adult comes first.
    if (category !== "adults" && n > value[category] && next.adults === 0) {
      next = { ...next, adults: 1, children: Math.min(next.children, Math.max(0, maxGuests - 1)) };
      announce(labels.adultRequired);
    }
    if (category === "adults" || category === "children") {
      const total = next.adults + next.children;
      if (total >= maxGuests && total > value.adults + value.children) announce(labels.maxGuests(maxGuests));
    }
    if (valueProp === undefined) setInternal(next);
    onValueChange?.(next);
    if (category === "children" && childAges && onChildAgesChange) {
      onChildAgesChange(Array.from({ length: next.children }, (_, i) => childAges[i]));
    }
  };

  const limits: Record<GuestCategory, { min: number; max: number }> = {
    adults: { min: others > 0 ? 1 : 0, max: maxGuests - value.children },
    children: { min: 0, max: maxGuests - value.adults },
    infants: { min: 0, max: maxInfants },
    pets: { min: 0, max: maxPets },
  };

  return (
    <div data-slot="guest-picker" className={cn("flex flex-col", className)} {...props}>
      {categories.map((category) => {
        const disabled = category === "pets" && maxPets === 0;
        return (
          <div
            key={category}
            data-slot="guest-picker-row"
            data-category={category}
            className="flex flex-col gap-3 border-b border-border py-4 first:pt-0 last:border-b-0 last:pb-0"
          >
            <div className="flex items-center justify-between gap-4">
              <div className="flex min-w-0 items-center gap-3">
                {icons?.[category] ? (
                  <span aria-hidden="true" className="grid size-9 shrink-0 place-content-center rounded-full bg-raised [&_svg]:size-4.5 [&_[data-icon]]:size-4.5">
                    {icons[category]}
                  </span>
                ) : null}
                <div className="min-w-0">
                  <p className="text-label">{labels.title[category]}</p>
                  <p className="text-caption text-muted-foreground">{disabled ? labels.petsNotAllowed : labels.description[category]}</p>
                </div>
              </div>
              <GuestStepper
                label={labels.title[category]}
                value={value[category]}
                min={limits[category].min}
                max={limits[category].max}
                disabled={disabled}
                locale={locale}
                decrementLabel={labels.decrease(labels.title[category])}
                incrementLabel={labels.increase(labels.title[category])}
                onValueChange={(n) => set(category, n)}
              />
            </div>
            {category === "children" && childAges && value.children > 0 ? (
              <div data-slot="guest-picker-ages" className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {Array.from({ length: value.children }, (_, i) => (
                  <label key={i} className="flex flex-col gap-1 text-caption text-muted-foreground">
                    {labels.childAge(i + 1)}
                    <select
                      value={childAges[i] ?? ""}
                      onChange={(e) => {
                        const ages = Array.from({ length: value.children }, (_, j) => childAges[j]);
                        ages[i] = e.target.value === "" ? undefined : Number(e.target.value);
                        onChildAgesChange?.(ages);
                      }}
                      aria-invalid={childAges[i] === undefined || undefined}
                      className="h-9 rounded-lg border border-input bg-card px-2 text-body-sm text-foreground shadow-xs focus-ring aria-invalid:border-destructive"
                    >
                      <option value="">{labels.childAgePlaceholder}</option>
                      {Array.from({ length: 18 }, (_, n) => (
                        <option key={n} value={n}>
                          {labels.years(n)}
                        </option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>
            ) : null}
          </div>
        );
      })}
      {guests >= maxGuests ? (
        <p data-slot="guest-picker-limit" className="pt-3 text-caption text-muted-foreground">
          {labels.maxGuests(maxGuests)}
        </p>
      ) : null}
    </div>
  );
}
