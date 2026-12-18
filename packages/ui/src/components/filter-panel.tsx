"use client";

import * as React from "react";
import { Collapsible as CollapsiblePrimitive } from "radix-ui";
import { cn } from "../lib/cn.ts";
import { announce } from "../lib/announce.ts";
import { formatList, formatNumber, getCurrencyAffix, getDefaultCurrency } from "../lib/format.ts";
import { ChevronDownIcon, CloseIcon, FilterIcon as FilterIconGlyph, SlidersIcon } from "../lib/icons.tsx";
import { Button } from "./button.tsx";
import { Checkbox } from "./checkbox.tsx";
import { collapseMotion } from "./collapsible.tsx";
import { Input } from "./input.tsx";
import { useLocale } from "./locale-provider.tsx";
import { formatPrice, type PriceFormatOptions } from "./price.tsx";
import { Sheet, SheetBody, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger, SheetClose } from "./sheet.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select.tsx";
import { Slider } from "./slider.tsx";
import { SortSelect, type SortOption } from "./sort-select.tsx";
import { Tag } from "./tag.tsx";

/**
 * Every word of the filter parts. FilterBar and FilterPanel pass theirs to the parts inside them
 * (FilterGroup, FilterOption, FilterPriceRange, ActiveFilters, FilterSheet); each part also takes
 * its own `labels`.
 */
export interface FilterBarLabels {
  /** "Showing 12 of 48". */
  showing: (shown: number, total: number, fmt: (n: number) => string) => string;
  /** Title of the toggles group in the sheet. Default "Show only". */
  toggles: string;
  /** "Any" option of selects. */
  any: string;
  reset: string;
  /** Spoken when the result count changes. Default: the showing text. */
  announce?: (shown: number, total: number, fmt: (n: number) => string) => string;
  /** Name of the region and of the sheet trigger and title. */
  filters: string;
  /** Read after a group's active count: "2 selected". */
  selected: string;
  /** Read after an option's count: "12 results". */
  results: string;
  showMore: (hidden: number) => string;
  showFewer: string;
  price: string;
  min: string;
  max: string;
  activeFilters: string;
  /** A chip's accessible name; group is the facet name when there is one. */
  removeFilter: (label: string, group: string | undefined) => string;
  clearAll: string;
  /** Read after the sheet trigger's count: "3 active". */
  active: string;
  sheetDescription: string;
  /** The sheet's close button; count is undefined when unknown. */
  showResults: (count: number | undefined) => string;
  emptyTitle: string;
  /** FilterBarEmpty: receives the facet values already joined as a list. */
  filteredBy: (list: string) => string;
}

export const defaultFilterBarLabels: FilterBarLabels = {
  showing: (s, t, f) => (s === t ? `${f(t)} ${t === 1 ? "result" : "results"}` : `Showing ${f(s)} of ${f(t)}`),
  toggles: "Show only",
  any: "Any",
  reset: "Reset filters",
  filters: "Filters",
  selected: "selected",
  results: "results",
  showMore: (n) => `Show ${n} more`,
  showFewer: "Show fewer",
  price: "Price",
  min: "Min",
  max: "Max",
  activeFilters: "Active filters",
  removeFilter: (label, group) => `Remove filter ${group ? `${group}: ` : ""}${label}`,
  clearAll: "Clear all",
  active: "active",
  sheetDescription: "Narrow the results. Changes apply as you make them.",
  showResults: (n) => (n !== undefined ? `Show ${n} ${n === 1 ? "result" : "results"}` : "Show results"),
  emptyTitle: "Nothing matches these filters",
  filteredBy: (list) => `Filtered by ${list}. Remove one, or start again.`,
};

const FilterLabelsContext = React.createContext<FilterBarLabels>(defaultFilterBarLabels);

/** The labels in effect: the nearest FilterBar or FilterPanel's, then the part's own. */
function useFilterLabels(own?: Partial<FilterBarLabels>): FilterBarLabels {
  const inherited = React.useContext(FilterLabelsContext);
  return React.useMemo(() => (own ? { ...inherited, ...own } : inherited), [inherited, own]);
}

export interface FilterPanelProps extends React.ComponentProps<"div"> {
  /** Accessible name. Default labels.filters ("Filters"). */
  label?: string;
  /** Words for the parts inside, for translation. */
  labels?: Partial<FilterBarLabels>;
}

/** Faceted filters for a catalogue: groups of options, a price range and the chips of what is active. */
export function FilterPanel({ label, labels: labelsProp, className, ...props }: FilterPanelProps) {
  const labels = useFilterLabels(labelsProp);
  return (
    <FilterLabelsContext value={labels}>
      <div data-slot="filter-panel" role="region" aria-label={label ?? labels.filters} className={cn("grid content-start", className)} {...props} />
    </FilterLabelsContext>
  );
}

export interface FilterGroupProps extends Omit<React.ComponentProps<typeof CollapsiblePrimitive.Root>, "title"> {
  title: React.ReactNode;
  /** How many options are active, shown beside the title. */
  activeCount?: number;
  /** Show this many options, then a "Show n more" button. */
  limit?: number;
  labels?: Partial<FilterBarLabels>;
}

/**
 * A facet. Its heading is a disclosure button; the options are a labelled
 * group. Long lists fold after `limit` options rather than scrolling inside
 * the panel.
 */
export function FilterGroup({ title, activeCount = 0, limit, defaultOpen = true, labels: labelsProp, className, children, ...props }: FilterGroupProps) {
  const labels = useFilterLabels(labelsProp);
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
                <span className="sr-only"> {labels.selected}</span>
              </span>
            ) : null}
          </span>
          <ChevronDownIcon aria-hidden="true" className="size-4 text-muted-foreground transition-[rotate] motion-layout group-data-[state=open]/filter:rotate-180" />
        </CollapsiblePrimitive.Trigger>
      </h3>
      <CollapsiblePrimitive.Content className={collapseMotion}>
        <div role="group" aria-labelledby={headingId} className="grid gap-2.5 pt-3">
          {shown}
          {limit !== undefined && items.length > limit ? (
            <button
              type="button"
              aria-expanded={expanded}
              onClick={() => setExpanded((e) => !e)}
              className="focus-ring w-fit rounded-xs text-start text-body-sm text-muted-foreground underline decoration-border underline-offset-4 transition-colors motion-hover hover:text-foreground hover:decoration-foreground"
            >
              {expanded ? labels.showFewer : labels.showMore(items.length - limit)}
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
  labels?: Partial<FilterBarLabels>;
}

/** A checkbox with its label and result count. */
export function FilterOption({ label, count: countProp, swatch, icon, disabled, checked, id, labels: labelsProp, className, ...props }: FilterOptionProps) {
  const labels = useFilterLabels(labelsProp);
  const autoId = React.useId();
  const inputId = id ?? autoId;
  // NaN, Infinity or a negative count is no result count: print none rather than "NaN results".
  const count = knownCount(countProp);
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
            <span className="sr-only"> {labels.results}</span>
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
  labels?: Partial<FilterBarLabels>;
}

/** Whether Intl can format money in this code; "EURO" or "" can't. */
function isCurrencyCode(code: string, locale: string): boolean {
  if (!/^[A-Za-z]{3}$/.test(code.trim())) return false;
  try {
    new Intl.NumberFormat(locale, { style: "currency", currency: code.trim() });
    return true;
  } catch {
    return false;
  }
}

/** A count that is a real number of results (finite, not negative), else undefined so nothing is printed. */
function knownCount(count: number | undefined): number | undefined {
  return typeof count === "number" && Number.isFinite(count) && count >= 0 ? count : undefined;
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
  labels: labelsProp,
  className,
}: FilterPriceRangeProps) {
  const labels = useFilterLabels(labelsProp);
  const locale = useLocale(localeProp).locale;
  const [internal, setInternal] = React.useState<[number, number]>(defaultValue ?? [min, max]);
  const value = valueProp ?? internal;
  const set = (next: [number, number]) => {
    if (valueProp === undefined) setInternal(next);
    onValueChange?.(next);
  };
  const fmt = (n: number) => formatPrice(n, { currency, locale, trimZeros: true });
  // The same fallback formatPrice uses for a code Intl can't read ("EURO"): the locale's own currency, never a RangeError.
  const code = currency ?? "EUR";
  const symbol = getCurrencyAffix(isCurrencyCode(code, locale) ? code.trim() : getDefaultCurrency(locale), locale).symbol;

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
        aria-label={labels.price}
        className="mt-2"
      />
      <div className="grid grid-cols-2 gap-3">
        {input(0, labels.min)}
        {input(1, labels.max)}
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
  labels?: Partial<FilterBarLabels>;
}

/**
 * What is filtering the results right now, each removable on its own, with
 * Clear all. After a chip is removed focus moves to the next chip (or Clear
 * all), so keyboard users keep their place.
 */
export function ActiveFilters({ filters, onRemove, onClearAll, labels: labelsProp, className, ...props }: ActiveFiltersProps) {
  const labels = useFilterLabels(labelsProp);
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
      <ul ref={listRef} aria-label={labels.activeFilters} className="flex flex-wrap items-center gap-1.5">
        {filters.map((f, i) => (
          <li key={f.id}>
            <button
              type="button"
              data-slot="active-filter"
              aria-label={labels.removeFilter(f.label, f.group)}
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
          {labels.clearAll}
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
  labels?: Partial<FilterBarLabels>;
}

/**
 * Filters on small screens: a button that opens the same groups in a bottom
 * sheet, with the result count on the close button so people know what they
 * will see before they leave the panel.
 */
export function FilterSheet({ activeCount = 0, resultCount, onClearAll, children, triggerClassName, icon, labels: labelsProp, ...props }: FilterSheetProps) {
  const labels = useFilterLabels(labelsProp);
  return (
    <Sheet {...props}>
      <SheetTrigger asChild>
        <Button variant="outline" data-slot="filter-sheet-trigger" className={triggerClassName}>
          {icon ?? <SlidersIcon />}
          {labels.filters}
          {activeCount > 0 ? (
            <span className="grid h-5 min-w-5 place-content-center rounded-full bg-foreground px-1.5 text-caption font-semibold text-background tabular-nums">
              {activeCount}
              <span className="sr-only"> {labels.active}</span>
            </span>
          ) : null}
        </Button>
      </SheetTrigger>
      <SheetContent side="bottom" data-slot="filter-sheet" className="gap-0">
        <SheetHeader className="pb-2">
          <SheetTitle>{labels.filters}</SheetTitle>
          <SheetDescription className="sr-only">{labels.sheetDescription}</SheetDescription>
        </SheetHeader>
        <SheetBody className="overflow-y-auto py-4">
          <FilterPanel labels={labelsProp}>{children}</FilterPanel>
        </SheetBody>
        <SheetFooter className="sticky bottom-0 flex-row border-t border-border bg-popover pt-4 sm:justify-between">
          {onClearAll ? (
            <Button variant="ghost" onClick={onClearAll} disabled={activeCount === 0}>
              {labels.clearAll}
            </Button>
          ) : null}
          <SheetClose asChild>
            <Button variant="primary" className="flex-1 sm:flex-none">
              {labels.showResults(resultCount)}
            </Button>
          </SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

/* ------------------------------------------------------------------------ */
/* FilterBar: the same facets inline above a result list                    */
/* ------------------------------------------------------------------------ */

/* Filter state: framework-free helpers for FilterBar (URL, arrays, server-rendered rows). */

export interface FilterOptionDef {
  value: string;
  label: string;
  /** Results this option would show. 0 disables it unless already active. */
  count?: number;
  /** Decorative icon or flag, from any source. */
  icon?: React.ReactNode;
}

export type FilterFacet =
  /** One on/off chip: "Free plan", "Open source". */
  | { key: string; label: string; type: "toggle"; count?: number; icon?: React.ReactNode }
  /** A row of chips. `multiple` (default true) allows several; otherwise one at a time. */
  | { key: string; label: string; type: "chips"; options: readonly FilterOptionDef[]; multiple?: boolean }
  /** A select with an "Any" choice: country, category, team size. */
  | { key: string; label: string; type: "select"; options: readonly FilterOptionDef[]; anyLabel?: string; icon?: React.ReactNode };

export type FilterValue = string | readonly string[] | boolean | undefined;
export type FilterValues = Readonly<Record<string, FilterValue>>;

function isActive(v: FilterValue): boolean {
  if (v === undefined || v === false || v === "") return false;
  if (Array.isArray(v)) return v.length > 0;
  return true;
}

/** Only the facets in use, in facet order. */
export function activeFilterCount(value: FilterValues, facets: readonly FilterFacet[]): number {
  return facets.reduce((n, f) => {
    const v = value[f.key];
    if (!isActive(v)) return n;
    return n + (Array.isArray(v) ? v.length : 1);
  }, 0);
}

/** `{ free: true, country: "DE", tags: ["api", "sso"] }` → `free=1&country=DE&tags=api,sso`. Unknown keys in `base` are kept. */
export function serializeFilters(value: FilterValues, facets: readonly FilterFacet[], base?: URLSearchParams | string, extra?: Record<string, string | undefined>): string {
  const params = new URLSearchParams(base ?? "");
  for (const f of facets) {
    params.delete(f.key);
    const v = value[f.key];
    if (!isActive(v)) continue;
    if (f.type === "toggle") params.set(f.key, "1");
    else if (Array.isArray(v)) params.set(f.key, v.join(","));
    else params.set(f.key, String(v));
  }
  for (const [k, v] of Object.entries(extra ?? {})) {
    if (v === undefined || v === "") params.delete(k);
    else params.set(k, v);
  }
  return params.toString();
}

/** The reverse of serializeFilters. Values that are not options of their facet are dropped. */
export function parseFilters(query: URLSearchParams | string, facets: readonly FilterFacet[]): Record<string, FilterValue> {
  const params = typeof query === "string" ? new URLSearchParams(query.replace(/^[?#]/, "")) : query;
  const out: Record<string, FilterValue> = {};
  for (const f of facets) {
    const raw = params.get(f.key);
    if (raw == null || raw === "") continue;
    if (f.type === "toggle") {
      out[f.key] = raw !== "0" && raw !== "false";
      continue;
    }
    const allowed = new Set(f.options.map((o) => o.value));
    if (f.type === "chips" && f.multiple !== false) {
      const list = raw.split(",").filter((x) => allowed.has(x));
      if (list.length) out[f.key] = list;
    } else if (allowed.has(raw)) {
      out[f.key] = raw;
    }
  }
  return out;
}

/**
 * Does an item's field satisfy one facet's value? Data fields may be a value or
 * a list of values, compared whole ("New York" is one value). Only data
 * attribute strings (`tokens`) are lists separated by spaces or commas.
 */
function matches(field: unknown, v: FilterValue, tokens = false): boolean {
  if (!isActive(v)) return true;
  if (v === true) return Boolean(field) && field !== "false" && field !== "0";
  const fieldValues = Array.isArray(field) ? field.map(String) : field == null ? [] : tokens ? [String(field), ...String(field).split(/[\s,]+/)] : [String(field)];
  const wanted = Array.isArray(v) ? v : [String(v)];
  return wanted.some((w) => fieldValues.includes(w));
}

/**
 * Filters a data array. `get(item, key)` reads the field a facet filters on
 * (default `item[key]`). Within a facet options are OR; across facets AND.
 */
export function filterItems<T>(items: readonly T[], value: FilterValues, facets: readonly FilterFacet[], get: (item: T, key: string) => unknown = (item, key) => (item as Record<string, unknown>)[key]): T[] {
  return items.filter((item) => facets.every((f) => matches(get(item, f.key), value[f.key])));
}

/**
 * Counts per option, the way shoppers expect: each facet is counted against
 * the other facets' filters, so picking one option never zeroes its siblings.
 * Returns facets with `count` filled in.
 */
export function withFacetCounts<T>(items: readonly T[], value: FilterValues, facets: readonly FilterFacet[], get?: (item: T, key: string) => unknown): FilterFacet[] {
  const read = get ?? ((item: T, key: string) => (item as Record<string, unknown>)[key]);
  return facets.map((f) => {
    const others = { ...value, [f.key]: undefined };
    const pool = filterItems(items, others, facets, read);
    if (f.type === "toggle") return { ...f, count: pool.filter((i) => matches(read(i, f.key), true)).length };
    return { ...f, options: f.options.map((o) => ({ ...o, count: pool.filter((i) => matches(read(i, f.key), o.value)).length })) };
  });
}

/**
 * Progressive enhancement for server-rendered rows: hides elements under
 * `root` matching `selector` whose `data-<key>` attributes do not match, and
 * returns how many stay visible. Values in a data attribute are space or
 * comma separated (`data-country="DE"`, `data-tags="api sso"`).
 */
export function filterElements(root: ParentNode, value: FilterValues, facets: readonly FilterFacet[], selector = "[data-filter-item]"): number {
  let shown = 0;
  root.querySelectorAll<HTMLElement>(selector).forEach((el) => {
    const ok = facets.every((f) => matches(el.getAttribute(`data-${f.key}`), value[f.key], true));
    el.hidden = !ok;
    if (ok) shown++;
  });
  return shown;
}

export interface FilterUrlStateOptions {
  /** Where the state lives: the query string (default, shareable and crawlable) or the hash. */
  mode?: "search" | "hash";
  /** The sort parameter name. Default "sort". */
  sortKey?: string;
  defaultSort?: string;
  /** Your router's navigate. Receives the full "?a=1" or "#a=1" string. Default: history.replaceState. */
  navigate?: (url: string) => void;
}

/**
 * Filter and sort state kept in the URL. Reads it after mount (so server and
 * client render the same first frame), follows back/forward, and writes on
 * every change. Pair with FilterBar: `<FilterBar {...state.bind} />`.
 */
export function useFilterUrlState(facets: readonly FilterFacet[], options: FilterUrlStateOptions = {}) {
  const { mode = "search", sortKey = "sort", defaultSort, navigate } = options;
  const [value, setValueState] = React.useState<FilterValues>({});
  const [sort, setSortState] = React.useState<string | undefined>(defaultSort);
  const facetsRef = React.useRef(facets);
  React.useLayoutEffect(() => {
    facetsRef.current = facets;
  });

  React.useEffect(() => {
    const read = () => {
      const raw = mode === "hash" ? window.location.hash : window.location.search;
      const params = new URLSearchParams(raw.replace(/^[?#]/, ""));
      setValueState(parseFilters(params, facetsRef.current));
      setSortState(params.get(sortKey) ?? defaultSort);
    };
    read();
    const event = mode === "hash" ? "hashchange" : "popstate";
    window.addEventListener(event, read);
    return () => window.removeEventListener(event, read);
  }, [mode, sortKey, defaultSort]);

  const write = React.useCallback(
    (nextValue: FilterValues, nextSort: string | undefined) => {
      if (typeof window === "undefined") return;
      const current = (mode === "hash" ? window.location.hash : window.location.search).replace(/^[?#]/, "");
      const qs = serializeFilters(nextValue, facetsRef.current, current, { [sortKey]: nextSort === defaultSort ? undefined : nextSort });
      const url = mode === "hash" ? `${window.location.pathname}${window.location.search}${qs ? `#${qs}` : ""}` : `${window.location.pathname}${qs ? `?${qs}` : ""}${window.location.hash}`;
      if (navigate) navigate(url);
      else window.history.replaceState(window.history.state, "", url);
    },
    [mode, sortKey, defaultSort, navigate],
  );

  const setValue = React.useCallback(
    (next: FilterValues) => {
      setValueState(next);
      write(next, sort);
    },
    [write, sort],
  );
  const setSort = React.useCallback(
    (next: string) => {
      setSortState(next);
      write(value, next);
    },
    [write, value],
  );
  const reset = React.useCallback(() => setValue({}), [setValue]);

  return { value, setValue, sort, setSort, reset, bind: { value, onValueChange: setValue } };
}


export interface FilterBarSort {
  options: readonly SortOption[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Default "Sort by". */
  label?: string;
}

export interface FilterBarProps extends Omit<React.ComponentProps<"div">, "defaultValue" | "onChange"> {
  facets: readonly FilterFacet[];
  value?: FilterValues;
  defaultValue?: FilterValues;
  onValueChange?: (value: FilterValues) => void;
  /** Sorting, shown at the end of the bar with its own label so it reads as the person's chosen view. */
  sort?: FilterBarSort;
  /** Results without filters. With `shown`, prints "Showing x of y" and announces changes. */
  total?: number;
  /** Results with the current filters. */
  shown?: number;
  /** Next to the count: how the list is ordered and whether payment affects it (a RankingDisclosure, a link). */
  disclosure?: React.ReactNode;
  /** Called by Reset. Default: clears every facet. */
  onReset?: () => void;
  labels?: Partial<FilterBarLabels>;
  locale?: string;
}

const anyValue = "__any";

function optionCount(countProp: number | undefined, results: string) {
  const count = knownCount(countProp);
  if (count === undefined) return null;
  return (
    <span data-slot="filter-bar-count" className="tabular-nums opacity-70">
      <span className="sr-only">, </span>
      {count}
      <span className="sr-only"> {results}</span>
    </span>
  );
}

/**
 * Faceted filters inline above a result list: on/off chips and chip groups
 * with counts, selects, the sort, "Showing x of y", the active filters as
 * removable pink chips, and Reset. Below a container width of 36rem the
 * facets move into a bottom sheet behind one Filters button. State is yours
 * (value / onValueChange); keep it in the URL with useFilterUrlState.
 */
export function FilterBar({
  facets,
  value: valueProp,
  defaultValue,
  onValueChange,
  sort,
  total,
  shown,
  disclosure,
  onReset,
  labels: labelsProp,
  locale: localeProp,
  className,
  ...props
}: FilterBarProps) {
  const labels = useFilterLabels(labelsProp);
  const { locale } = useLocale(localeProp);
  const [internal, setInternal] = React.useState<FilterValues>(defaultValue ?? {});
  const value = valueProp ?? internal;
  const fmt = (n: number) => formatNumber(n, locale);
  const set = (next: FilterValues) => {
    if (valueProp === undefined) setInternal(next);
    onValueChange?.(next);
  };
  const update = (key: string, v: FilterValue) => set({ ...value, [key]: v });
  const reset = () => (onReset ? onReset() : set({}));
  const activeCount = activeFilterCount(value, facets);

  // Speak the new count after the person changes something, not on first paint. The wording is
  // read live, so new label objects alone don't speak.
  const wording = React.useRef({ labels, fmt });
  React.useLayoutEffect(() => {
    wording.current = { labels, fmt };
  });
  const first = React.useRef(true);
  React.useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (shown === undefined || total === undefined) return;
    const { labels, fmt } = wording.current;
    announce((labels.announce ?? labels.showing)(shown, total, fmt));
  }, [shown, total]);

  const active: ActiveFilter[] = [];
  for (const f of facets) {
    const v = value[f.key];
    if (f.type === "toggle") {
      if (v === true) active.push({ id: f.key, label: f.label, icon: f.icon });
    } else {
      const list = Array.isArray(v) ? v : typeof v === "string" && v ? [v] : [];
      for (const item of list) {
        const opt = f.options.find((o) => o.value === item);
        if (opt) active.push({ id: `${f.key}\u0000${item}`, group: f.label, label: opt.label, icon: opt.icon });
      }
    }
  }
  const removeActive = (id: string) => {
    const [key, item] = id.split("\u0000") as [string, string | undefined];
    const v = value[key];
    if (item === undefined || !Array.isArray(v)) update(key, undefined);
    else update(key, (v as readonly string[]).filter((x) => x !== item));
  };

  const baseId = React.useId();
  const toggles = facets.filter((f): f is Extract<FilterFacet, { type: "toggle" }> => f.type === "toggle");

  const toggleChip = (f: Extract<FilterFacet, { type: "toggle" }>) => {
    const on = value[f.key] === true;
    return (
      <Tag key={f.key} selected={on} onSelectedChange={(s) => update(f.key, s || undefined)} startIcon={on ? undefined : f.icon} disabled={f.count === 0 && !on}>
        <span className="inline-flex items-center gap-1.5">
          {f.label}
          {optionCount(f.count, labels.results)}
        </span>
      </Tag>
    );
  };

  const chipGroup = (f: Extract<FilterFacet, { type: "chips" }>, showLabel: boolean) => {
    const v = value[f.key];
    const list = Array.isArray(v) ? (v as readonly string[]) : typeof v === "string" && v ? [v] : [];
    return (
      <div key={f.key} role="group" aria-label={f.label} data-slot="filter-bar-chips" className="flex flex-wrap items-center gap-1.5">
        {showLabel ? <span aria-hidden="true" className="me-0.5 text-body-sm text-muted-foreground">{f.label}</span> : null}
        {f.options.map((o) => {
          const on = list.includes(o.value);
          return (
            <Tag
              key={o.value}
              selected={on}
              startIcon={on ? undefined : o.icon}
              disabled={o.count === 0 && !on}
              onSelectedChange={(s) => {
                if (f.multiple === false) update(f.key, s ? o.value : undefined);
                else update(f.key, s ? [...list, o.value] : list.filter((x) => x !== o.value));
              }}
            >
              <span className="inline-flex items-center gap-1.5">
                {o.label}
                {optionCount(o.count, labels.results)}
              </span>
            </Tag>
          );
        })}
      </div>
    );
  };

  const select = (f: Extract<FilterFacet, { type: "select" }>, full: boolean) => {
    const v = typeof value[f.key] === "string" && value[f.key] ? (value[f.key] as string) : anyValue;
    const labelId = `${baseId}-${f.key}-label`;
    const valueId = `${baseId}-${f.key}-value`;
    return (
      <Select key={f.key} value={v} onValueChange={(next) => update(f.key, next === anyValue ? undefined : next)}>
        <SelectTrigger
          data-slot="filter-bar-select"
          data-active={v !== anyValue || undefined}
          aria-labelledby={`${labelId} ${valueId}`}
          startIcon={f.icon}
          className={cn("h-8 gap-1.5 rounded-full ps-3 pe-2 text-body-sm data-active:border-foreground", full ? "w-full" : "w-auto")}
        >
          <span id={labelId} className="text-muted-foreground">{f.label}</span>
          <span id={valueId} className="font-semibold text-foreground">
            <SelectValue />
          </span>
        </SelectTrigger>
        <SelectContent align="start">
          <SelectItem value={anyValue}>{f.anyLabel ?? labels.any}</SelectItem>
          {f.options.map((o) => (
            <SelectItem key={o.value} value={o.value} startIcon={o.icon} disabled={o.count === 0 && o.value !== v} endIcon={knownCount(o.count) !== undefined ? <span className="tabular-nums">{o.count}</span> : undefined}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    );
  };

  const sortControl = sort ? (
    <SortSelect
      options={sort.options}
      value={sort.value}
      defaultValue={sort.defaultValue}
      onValueChange={sort.onValueChange}
      label={sort.label}
      className="shrink-0"
    />
  ) : null;

  const count =
    shown !== undefined && total !== undefined ? (
      <p data-slot="filter-bar-status" className="text-body-sm text-muted-foreground tabular-nums">
        {labels.showing(shown, total, fmt)}
      </p>
    ) : total !== undefined ? (
      <p data-slot="filter-bar-status" className="text-body-sm text-muted-foreground tabular-nums">
        {labels.showing(total, total, fmt)}
      </p>
    ) : null;

  return (
    <FilterLabelsContext value={labels}>
    <div data-slot="filter-bar" role="region" aria-label={labels.filters} className={cn("@container/filters min-w-0", className)} {...props}>
      <div className="grid gap-3">
        {/* wide: every facet inline, grouped by kind */}
        <div data-slot="filter-bar-facets" className="hidden flex-wrap items-center gap-x-4 gap-y-2 @xl/filters:flex">
          {toggles.length ? (
            <div role="group" aria-label={labels.toggles} className="flex flex-wrap items-center gap-1.5">
              {toggles.map(toggleChip)}
            </div>
          ) : null}
          {facets.map((f) => (f.type === "chips" ? chipGroup(f, true) : f.type === "select" ? select(f, false) : null))}
        </div>
        {/* narrow: one Filters button opening a bottom sheet */}
        <div className="@xl/filters:hidden">
          <FilterSheet activeCount={activeCount} resultCount={shown} onClearAll={reset}>
            {toggles.length ? (
              <FilterGroup title={labels.toggles}>
                <div className="flex flex-wrap gap-1.5">{toggles.map(toggleChip)}</div>
              </FilterGroup>
            ) : null}
            {facets.map((f) =>
              f.type === "chips" ? (
                <FilterGroup key={f.key} title={f.label}>
                  {chipGroup(f, false)}
                </FilterGroup>
              ) : f.type === "select" ? (
                <FilterGroup key={f.key} title={f.label}>
                  {select(f, true)}
                </FilterGroup>
              ) : null,
            )}
          </FilterSheet>
        </div>
        {/* the view: how many, in what order (the person's choice), and what is filtering it */}
        {count || disclosure || sortControl ? (
          <div data-slot="filter-bar-summary" className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-border pt-3">
            {count}
            {disclosure ? <div data-slot="filter-bar-disclosure" className="min-w-0 text-body-sm text-pretty text-muted-foreground">{disclosure}</div> : null}
            {sortControl ? <div className="ms-auto -me-2">{sortControl}</div> : null}
          </div>
        ) : null}
        {active.length ? (
          <div data-slot="filter-bar-active" className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <ActiveFilters filters={active} onRemove={removeActive} />
            <button
              type="button"
              data-slot="filter-bar-reset"
              onClick={reset}
              className="focus-ring rounded-xs px-1 text-body-sm text-muted-foreground underline decoration-border underline-offset-4 hover:text-foreground hover:decoration-foreground"
            >
              {labels.reset}
            </button>
          </div>
        ) : null}
      </div>
    </div>
    </FilterLabelsContext>
  );
}

export interface FilterBarEmptyProps extends Omit<React.ComponentProps<"div">, "title"> {
  /** The facets and value of the FilterBar, to name what is filtering. */
  facets: readonly FilterFacet[];
  value: FilterValues;
  onReset: () => void;
  /** Heading. Default labels.emptyTitle ("Nothing matches these filters"). */
  title?: React.ReactNode;
  /** Optional extra step: "Suggest a listing". */
  action?: React.ReactNode;
  locale?: string;
  labels?: Partial<FilterBarLabels>;
}

/**
 * The empty result of a filtered list, made on purpose: it says which
 * filters are narrowing it and offers Reset as the one next step.
 */
export function FilterBarEmpty({ facets, value, onReset, title, action, locale: localeProp, labels: labelsProp, className, ...props }: FilterBarEmptyProps) {
  const labels = useFilterLabels(labelsProp);
  const { locale } = useLocale(localeProp);
  const names: string[] = [];
  for (const f of facets) {
    const v = value[f.key];
    if (f.type === "toggle") {
      if (v === true) names.push(f.label);
    } else {
      const list = Array.isArray(v) ? v : typeof v === "string" && v ? [v] : [];
      for (const item of list) names.push(f.options.find((o) => o.value === item)?.label ?? item);
    }
  }
  return (
    <div
      data-slot="filter-bar-empty"
      className={cn("flex flex-col items-center gap-4 rounded-2xl border-2 border-dashed border-border px-6 py-12 text-center", className)}
      {...props}
    >
      <span aria-hidden="true" className="grid size-12 place-content-center rounded-2xl bg-raised text-foreground animate-snap-in [&_svg]:size-6">
        <FilterIconGlyph />
      </span>
      <div className="grid max-w-md gap-1.5">
        <h3 className="font-display text-heading-3 text-balance">{title ?? labels.emptyTitle}</h3>
        {names.length ? (
          <p className="text-body-sm text-pretty text-muted-foreground">
            {labels.filteredBy(formatList(names, locale))}
          </p>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Button variant="outline" onClick={onReset}>
          {labels.reset}
        </Button>
        {action}
      </div>
    </div>
  );
}
