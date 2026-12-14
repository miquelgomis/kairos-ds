"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select.tsx";

export interface SortOption {
  value: string;
  label: string;
}

/** The orders most catalogues offer. Pass your own `options` to change or translate them. */
export const defaultSortOptions: readonly SortOption[] = [
  { value: "featured", label: "Featured" },
  { value: "newest", label: "Newest" },
  { value: "price-asc", label: "Price, low to high" },
  { value: "price-desc", label: "Price, high to low" },
  { value: "rating", label: "Top rated" },
];

export interface SortSelectProps extends Omit<React.ComponentProps<typeof Select>, "children"> {
  options?: readonly SortOption[];
  /** Visible prefix inside the trigger and the accessible name. Default "Sort by". */
  label?: string;
  className?: string;
  /** A decorative icon before the label, from any source (lucide, inline SVG, a [data-icon] span, an <img>). */
  icon?: React.ReactNode;
}

/**
 * How results are ordered. A compact select whose trigger reads as a sentence,
 * "Sort by Price, low to high", and whose name is the same words.
 */
export function SortSelect({ options = defaultSortOptions, label = "Sort by", defaultValue, icon, className, ...props }: SortSelectProps) {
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
