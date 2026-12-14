"use client";

import * as React from "react";
import { Collapsible as CollapsiblePrimitive } from "radix-ui";
import { cn } from "../lib/cn.ts";
import { ChevronDownIcon, CloseIcon, SlidersIcon } from "../lib/icons.tsx";
import { Button } from "./button.tsx";
import { Checkbox } from "./checkbox.tsx";
import { CollapseKeyframes, collapseMotion } from "./collapsible.tsx";
import { Input } from "./input.tsx";
import { useLocale } from "./locale-provider.tsx";
import { formatPrice, type PriceFormatOptions } from "./price.tsx";
import { Sheet, SheetBody, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger, SheetClose } from "./sheet.tsx";
import { Slider } from "./slider.tsx";

export interface FilterPanelProps extends React.ComponentProps<"div"> {
  /** Accessible name. Default "Filters". */
  label?: string;
}

/** Faceted filters for a catalogue: groups of options, a price range and the chips of what is active. */
export function FilterPanel({ label = "Filters", className, ...props }: FilterPanelProps) {
  return <div data-slot="filter-panel" role="region" aria-label={label} className={cn("grid content-start", className)} {...props} />;
}

export interface FilterGroupProps extends Omit<React.ComponentProps<typeof CollapsiblePrimitive.Root>, "title"> {
  title: React.ReactNode;
  /** How many options are active, shown beside the title. */
  activeCount?: number;
  /** Show this many options, then a "Show n more" button. */
  limit?: number;
}

/**
 * A facet. Its heading is a disclosure button; the options are a labelled
 * group. Long lists fold after `limit` options rather than scrolling inside
 * the panel.
 */
export function FilterGroup({ title, activeCount = 0, limit, defaultOpen = true, className, children, ...props }: FilterGroupProps) {
  const headingId = React.useId();
  const [expanded, setExpanded] = React.useState(false);
  const items = React.Children.toArray(children);
  const hidden = limit !== undefined && !expanded ? Math.max(0, items.length - limit) : 0;
  const shown = hidden > 0 ? items.slice(0, limit) : items;
  return (
    <CollapsiblePrimitive.Root
      data-slot="filter-group"
      defaultOpen={defaultOpen}
      className={cn("group/filter border-b border-border py-4 first:pt-0", className)}
      {...props}
    >
      <h3 className="font-display text-heading-4">
        <CollapsiblePrimitive.Trigger
          id={headingId}
          className="focus-ring flex w-full items-center justify-between gap-2 rounded-md text-start"
        >
          <span className="flex items-baseline gap-2">
            {title}
            {activeCount > 0 ? (
              <span className="grid h-5 min-w-5 place-content-center self-center rounded-full bg-foreground px-1.5 font-sans text-caption font-semibold text-background tabular-nums">
                {activeCount}
                <span className="sr-only"> selected</span>
              </span>
            ) : null}
          </span>
          <ChevronDownIcon aria-hidden="true" className="size-4 text-muted-foreground transition-[rotate] motion-layout group-data-[state=open]/filter:rotate-180" />
        </CollapsiblePrimitive.Trigger>
      </h3>
      <CollapsiblePrimitive.Content className={collapseMotion}>
        <CollapseKeyframes />
        <div role="group" aria-labelledby={headingId} className="grid gap-2.5 pt-3">
          {shown}
          {limit !== undefined && items.length > limit ? (
            <button
              type="button"
              aria-expanded={expanded}
              onClick={() => setExpanded((e) => !e)}
              className="focus-ring w-fit rounded-xs text-start text-body-sm text-muted-foreground underline decoration-border underline-offset-4 transition-colors motion-hover hover:text-foreground hover:decoration-foreground"
            >
              {expanded ? "Show fewer" : `Show ${items.length - limit} more`}
            </button>
          ) : null}
        </div>
      </CollapsiblePrimitive.Content>
    </CollapsiblePrimitive.Root>
  );
}

export interface FilterOptionProps extends Omit<React.ComponentProps<typeof Checkbox>, "children"> {
  label: React.ReactNode;
  /** Results this option would show. 0 disables it unless already checked. */
  count?: number;
  /** A colour dot before the label (CSS colour, product data). */
  swatch?: string;
  /** An icon before the label, from any source (lucide, inline SVG, a [data-icon] span, an <img>). Decorative. */
  icon?: React.ReactNode;
}

/** A checkbox with its label and result count. */
export function FilterOption({ label, count, swatch, icon, disabled, checked, id, className, ...props }: FilterOptionProps) {
  const autoId = React.useId();
  const inputId = id ?? autoId;
  const empty = count === 0 && !checked;
  return (
    <div data-slot="filter-option" data-empty={empty || undefined} className={cn("flex items-center gap-2.5", className)}>
      <Checkbox id={inputId} checked={checked} disabled={disabled || empty} {...props} />
      <label
        htmlFor={inputId}
        className={cn("flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-body-sm", (disabled || empty) && "cursor-not-allowed opacity-50")}
      >
        {swatch ? <span aria-hidden="true" className="size-3.5 shrink-0 rounded-full ring-1 ring-foreground/25 ring-inset" style={{ background: swatch }} /> : null}
        {icon ? (
          <span
            aria-hidden="true"
            className="inline-flex shrink-0 text-muted-foreground [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-4 [&_[data-icon]]:text-[1rem] [&_[data-icon]]:leading-none [&_img]:size-4"
          >
            {icon}
          </span>
        ) : null}
        <span className="truncate">{label}</span>
        {count !== undefined ? (
          <span className="ms-auto text-caption text-muted-foreground tabular-nums">
            <span className="sr-only">, </span>
            {count}
            <span className="sr-only"> results</span>
          </span>
        ) : null}
      </label>
    </div>
  );
}

export interface FilterPriceRangeProps extends PriceFormatOptions {
  min: number;
  max: number;
  value?: [number, number];
  defaultValue?: [number, number];
  /** Fires while dragging or typing. Debounce your fetch on this, or use onValueCommit. */
  onValueChange?: (value: [number, number]) => void;
  onValueCommit?: (value: [number, number]) => void;
  step?: number;
  className?: string;
}

/** A price range: a two-thumb slider on a ruler plus two exact inputs that stay in sync. */
export function FilterPriceRange({
  min,
  max,
  value: valueProp,
  defaultValue,
  onValueChange,
  onValueCommit,
  step = 1,
  currency,
  locale: localeProp,
  className,
}: FilterPriceRangeProps) {
  const locale = useLocale(localeProp).locale;
  const [internal, setInternal] = React.useState<[number, number]>(defaultValue ?? [min, max]);
  const value = valueProp ?? internal;
  const set = (next: [number, number]) => {
    if (valueProp === undefined) setInternal(next);
    onValueChange?.(next);
  };
  const fmt = (n: number) => formatPrice(n, { currency, locale, trimZeros: true });
  const parts = new Intl.NumberFormat(locale, { style: "currency", currency: currency ?? "EUR" }).formatToParts(0);
  const symbol = parts.find((p) => p.type === "currency")?.value ?? "";

  const input = (index: 0 | 1, label: string) => (
    <label className="grid gap-1 text-caption text-muted-foreground">
      {label}
      <span className="relative">
        <span aria-hidden="true" className="pointer-events-none absolute top-1/2 start-2.5 -translate-y-1/2 text-body-sm text-muted-foreground">{symbol}</span>
        <Input
          type="text"
          inputMode="numeric"
          value={String(value[index])}
          onChange={(event) => {
            const n = Number(event.target.value.replace(/[^\d]/g, ""));
            const next: [number, number] = [...value];
            next[index] = n;
            set(next);
          }}
          onBlur={() => {
            const lo = Math.max(min, Math.min(value[0], value[1]));
            const hi = Math.min(max, Math.max(value[0], value[1]));
            set([lo, hi]);
            onValueCommit?.([lo, hi]);
          }}
          className="h-9 ps-6 tabular-nums"
        />
      </span>
    </label>
  );

  return (
    <div data-slot="filter-price-range" className={cn("grid gap-4 pt-1", className)}>
      <Slider
        min={min}
        max={max}
        step={step}
        value={value}
        onValueChange={(v) => set([v[0]!, v[1]!])}
        onValueCommit={(v) => onValueCommit?.([v[0]!, v[1]!])}
        formatValue={fmt}
        aria-label="Price"
        className="mt-2"
      />
      <div className="grid grid-cols-2 gap-3">
        {input(0, "Min")}
        {input(1, "Max")}
      </div>
    </div>
  );
}

export interface ActiveFilter {
  id: string;
  /** "Brass", "Under €100". */
  label: string;
  /** Facet name, read before the label: "Material: Brass". */
  group?: string;
  /** A decorative icon before the label, from any source. */
  icon?: React.ReactNode;
}

export interface ActiveFiltersProps extends Omit<React.ComponentProps<"div">, "onChange"> {
  filters: readonly ActiveFilter[];
  onRemove: (id: string) => void;
  onClearAll?: () => void;
}

/**
 * What is filtering the results right now, each removable on its own, with
 * Clear all. After a chip is removed focus moves to the next chip (or Clear
 * all), so keyboard users keep their place.
 */
export function ActiveFilters({ filters, onRemove, onClearAll, className, ...props }: ActiveFiltersProps) {
  const listRef = React.useRef<HTMLUListElement>(null);
  const pendingFocus = React.useRef<number | null>(null);
  React.useLayoutEffect(() => {
    if (pendingFocus.current === null) return;
    const buttons = listRef.current?.querySelectorAll<HTMLButtonElement>("button");
    const target = buttons?.[Math.min(pendingFocus.current, (buttons?.length ?? 1) - 1)];
    target?.focus();
    pendingFocus.current = null;
  }, [filters]);
  if (filters.length === 0) return null;
  return (
    <div data-slot="active-filters" className={cn("flex flex-wrap items-center gap-2", className)} {...props}>
      <ul ref={listRef} aria-label="Active filters" className="flex flex-wrap items-center gap-1.5">
        {filters.map((f, i) => (
          <li key={f.id}>
            <button
              type="button"
              data-slot="active-filter"
              aria-label={`Remove filter ${f.group ? `${f.group}: ` : ""}${f.label}`}
              onClick={() => {
                pendingFocus.current = i;
                onRemove(f.id);
              }}
              className={cn(
                // an active filter is a selected chip: the pink pill
                "pressable focus-ring inline-flex h-8 items-center gap-1.5 rounded-full bg-highlight ps-3 pe-2 text-body-sm font-medium text-highlight-foreground",
                "transition-colors motion-hover hover:bg-highlight/85",
                "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5 [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-3.5 [&_[data-icon]]:text-[0.875rem] [&_[data-icon]]:leading-none [&_img]:size-3.5",
              )}
            >
              {f.icon ? <span aria-hidden="true" className="inline-flex">{f.icon}</span> : null}
              {f.label}
              <CloseIcon className="opacity-70" />
            </button>
          </li>
        ))}
      </ul>
      {onClearAll && filters.length > 1 ? (
        <button
          type="button"
          onClick={onClearAll}
          className="focus-ring rounded-xs px-1 text-body-sm text-muted-foreground underline decoration-border underline-offset-4 hover:text-foreground hover:decoration-foreground"
        >
          Clear all
        </button>
      ) : null}
    </div>
  );
}

export interface FilterSheetProps extends Omit<React.ComponentProps<typeof Sheet>, "children"> {
  /** Number of active filters, shown on the trigger. */
  activeCount?: number;
  /** Results with the current filters: "Show 24 results". */
  resultCount?: number;
  onClearAll?: () => void;
  /** The FilterGroups. */
  children: React.ReactNode;
  triggerClassName?: string;
  /** Replace the sliders glyph on the trigger with any icon. */
  icon?: React.ReactNode;
}

/**
 * Filters on small screens: a button that opens the same groups in a bottom
 * sheet, with the result count on the close button so people know what they
 * will see before they leave the panel.
 */
export function FilterSheet({ activeCount = 0, resultCount, onClearAll, children, triggerClassName, icon, ...props }: FilterSheetProps) {
  return (
    <Sheet {...props}>
      <SheetTrigger asChild>
        <Button variant="outline" data-slot="filter-sheet-trigger" className={triggerClassName}>
          {icon ?? <SlidersIcon />}
          Filters
          {activeCount > 0 ? (
            <span className="grid h-5 min-w-5 place-content-center rounded-full bg-foreground px-1.5 text-caption font-semibold text-background tabular-nums">
              {activeCount}
              <span className="sr-only"> active</span>
            </span>
          ) : null}
        </Button>
      </SheetTrigger>
      <SheetContent side="bottom" data-slot="filter-sheet" className="gap-0">
        <SheetHeader className="pb-2">
          <SheetTitle>Filters</SheetTitle>
          <SheetDescription className="sr-only">Narrow the results. Changes apply as you make them.</SheetDescription>
        </SheetHeader>
        <SheetBody className="overflow-y-auto py-4">
          <FilterPanel>{children}</FilterPanel>
        </SheetBody>
        <SheetFooter className="sticky bottom-0 flex-row border-t border-border bg-popover pt-4 sm:justify-between">
          {onClearAll ? (
            <Button variant="ghost" onClick={onClearAll} disabled={activeCount === 0}>
              Clear all
            </Button>
          ) : null}
          <SheetClose asChild>
            <Button variant="primary" className="flex-1 sm:flex-none">
              {resultCount !== undefined ? `Show ${resultCount} ${resultCount === 1 ? "result" : "results"}` : "Show results"}
            </Button>
          </SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
