"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select.tsx";

export interface SortOption {
  value: string;
  label: string;
}

export type DefaultSortValue = "featured" | "newest" | "price-asc" | "price-desc" | "rating";

export interface SortSelectLabels {
  /** The prefix; the `label` prop wins. */
  sortBy: string;
  /** Names of the default orders (used when `options` is not passed). */
  options: Record<DefaultSortValue, string>;
}

export const defaultSortSelectLabels: SortSelectLabels = {
  sortBy: "Sort by",
  options: {
    featured: "Featured",
    newest: "Newest",
    "price-asc": "Price, low to high",
    "price-desc": "Price, high to low",
    rating: "Top rated",
  },
};

const sortValues: readonly DefaultSortValue[] = ["featured", "newest", "price-asc", "price-desc", "rating"];
const sortOptionsFrom = (names: Record<DefaultSortValue, string>): SortOption[] => sortValues.map((value) => ({ value, label: names[value] }));

/** The orders most catalogues offer. Pass your own `options`, or `labels.options`, to change or translate them. */
export const defaultSortOptions: readonly SortOption[] = sortOptionsFrom(defaultSortSelectLabels.options);

export interface SortSelectProps extends Omit<React.ComponentProps<typeof Select>, "children"> {
  options?: readonly SortOption[];
  /** Visible prefix inside the trigger and the accessible name. Default labels.sortBy ("Sort by"). */
  label?: string;
  /** Every string, for translation: the prefix and the default orders' names. Defaults in defaultSortSelectLabels. */
  labels?: Partial<Omit<SortSelectLabels, "options">> & { options?: Partial<SortSelectLabels["options"]> };
  className?: string;
  /** A decorative icon before the label, from any source (lucide, inline SVG, a [data-icon] span, an <img>). */
  icon?: React.ReactNode;
}

/**
 * How results are ordered. A compact select whose trigger reads as a sentence,
 * "Sort by Price, low to high", and whose name is the same words.
 */
export function SortSelect({ options: optionsProp, label: labelProp, labels, defaultValue, icon, className, ...props }: SortSelectProps) {
  const label = labelProp ?? labels?.sortBy ?? defaultSortSelectLabels.sortBy;
  const options = optionsProp ?? (labels?.options ? sortOptionsFrom({ ...defaultSortSelectLabels.options, ...labels.options }) : defaultSortOptions);
  const labelId = React.useId();
  const valueId = React.useId();
  return (
    <Select defaultValue={defaultValue ?? (props.value === undefined ? options[0]?.value : undefined)} {...props}>
      <SelectTrigger
        data-slot="sort-select"
        aria-labelledby={`${labelId} ${valueId}`}
        className={cn(
          "h-9 w-auto gap-1.5 border-transparent bg-transparent ps-3 pe-2 shadow-none hover:border-input",
          "[&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-4 [&_[data-icon]]:text-[1rem] [&_[data-icon]]:leading-none [&_img]:size-4",
          className,
        )}
      >
        {icon ? <span aria-hidden="true" className="inline-flex text-muted-foreground [&_svg:not([class*='size-'])]:size-4">{icon}</span> : null}
        <span id={labelId} className="text-muted-foreground">{label}</span>
        <span id={valueId} className="font-semibold text-foreground">
          <SelectValue />
        </span>
      </SelectTrigger>
      <SelectContent align="end">
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
