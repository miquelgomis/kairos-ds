"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { CheckIcon, SearchIcon } from "../lib/icons.tsx";
import { Button } from "./button.tsx";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "./dialog.tsx";

export interface Amenity {
  id: string;
  label: string;
  /** Any icon element: lucide, heroicons, an <img>, a Material Symbols span. */
  icon?: React.ReactNode;
  /** "Bathroom", "Kitchen and dining", "Safety". */
  group?: string;
  /** false: listed but not offered ("Carbon monoxide alarm"); struck through. Default true. */
  available?: boolean;
  /** "Fast wifi · 340 Mbps", "Shared, in the building". */
  description?: React.ReactNode;
}

export interface AmenitiesListLabels {
  showAll: (n: number) => string;
  title: string;
  unavailable: string;
  notIncluded: string;
}

export const defaultAmenitiesLabels: AmenitiesListLabels = {
  showAll: (n) => `Show all ${n} amenities`,
  title: "What this place offers",
  unavailable: "Not available",
  notIncluded: "Not included",
};

function AmenityRow({ amenity, labels, size = "md" }: { amenity: Amenity; labels: AmenitiesListLabels; size?: "md" | "lg" }) {
  const off = amenity.available === false;
  return (
    <li
      data-slot="amenity"
      data-state={off ? "unavailable" : "available"}
      className={cn(
        "flex min-w-0 items-start gap-3.5",
        size === "lg" ? "py-4" : "py-2",
        "[&_[data-slot=amenity-icon]_svg]:pointer-events-none [&_[data-slot=amenity-icon]_svg:not([class*='size-'])]:size-5 [&_[data-slot=amenity-icon]_[data-icon]]:size-5",
      )}
    >
      <span data-slot="amenity-icon" aria-hidden="true" className={cn("relative mt-0.5 grid size-6 shrink-0 place-content-center", off && "text-muted-foreground")}>
        {amenity.icon ?? <CheckIcon className="size-4" />}
        {/* A diagonal strike over the icon: shape, not colour, says "not here". */}
        {off ? <span className="absolute inset-x-0 top-1/2 h-0.5 -rotate-45 rounded-full bg-current" /> : null}
      </span>
      <span className="min-w-0">
        <span className={cn("block text-body", off && "text-muted-foreground line-through decoration-foreground/40")}>
          {amenity.label}
          {off ? <span className="sr-only">, {labels.unavailable}</span> : null}
        </span>
        {amenity.description ? <span className="block text-caption text-muted-foreground">{amenity.description}</span> : null}
      </span>
    </li>
  );
}

export interface AmenitiesListProps extends React.ComponentProps<"div"> {
  amenities: readonly Amenity[];
  /** How many show before "Show all". Default 10. Unavailable ones come last. */
  limit?: number;
  /** Columns on wide screens. Default 2. */
  columns?: 1 | 2;
  /** Hide the "Show all" button and dialog. */
  hideShowAll?: boolean;
  labels?: Partial<AmenitiesListLabels>;
}

/**
 * What a place offers, with icons: the first ten, then everything in a
 * dialog grouped by room. Missing essentials stay listed, struck through,
 * so guests see what is not there.
 */
export function AmenitiesList({ amenities, limit = 10, columns = 2, hideShowAll, labels: labelsProp, className, ...props }: AmenitiesListProps) {
  const labels = { ...defaultAmenitiesLabels, ...labelsProp };
  const ordered = [...amenities.filter((a) => a.available !== false), ...amenities.filter((a) => a.available === false)];
  const shown = ordered.slice(0, limit);
  const notIncluded = labelsProp?.notIncluded ?? defaultAmenitiesLabels.notIncluded;
  const groups = React.useMemo(() => {
    const map = new Map<string, Amenity[]>();
    for (const a of amenities) {
      const key = a.available === false ? notIncluded : (a.group ?? "");
      map.set(key, [...(map.get(key) ?? []), a]);
    }
    // "Not included" last.
    return [...map.entries()].sort(([a], [b]) => (a === notIncluded ? 1 : b === notIncluded ? -1 : 0));
  }, [amenities, notIncluded]);

  return (
    <div data-slot="amenities-list" className={cn("flex flex-col gap-5", className)} {...props}>
      <ul className={cn("grid gap-x-8", columns === 2 && "sm:grid-cols-2")}>
        {shown.map((a) => (
          <AmenityRow key={a.id} amenity={a} labels={labels} />
        ))}
      </ul>
      {!hideShowAll && amenities.length > limit ? (
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="outline" size="lg" className="self-start">
              {labels.showAll(amenities.length)}
            </Button>
          </DialogTrigger>
          <DialogContent className="max-h-[85dvh] max-w-xl overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="font-display text-heading-3">{labels.title}</DialogTitle>
              <DialogDescription className="sr-only">{labels.showAll(amenities.length)}</DialogDescription>
            </DialogHeader>
            <div className="flex flex-col gap-6">
              {groups.map(([group, items]) => (
                <section key={group || "other"} data-slot="amenities-group">
                  {group ? <h3 className="font-display text-heading-4">{group}</h3> : null}
                  <ul className="divide-y divide-border">
                    {items.map((a) => (
                      <AmenityRow key={a.id} amenity={a} labels={labels} size="lg" />
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          </DialogContent>
        </Dialog>
      ) : null}
    </div>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Picker (host editor)
 * -----------------------------------------------------------------------------------------------*/

export interface AmenitiesPickerProps extends Omit<React.ComponentProps<"div">, "onChange" | "defaultValue"> {
  amenities: readonly Amenity[];
  value?: readonly string[];
  defaultValue?: readonly string[];
  onValueChange?: (ids: string[]) => void;
  /** Show a search box. Default true when there are more than 12 amenities. */
  searchable?: boolean;
  labels?: { search?: string; noResults?: string; selected?: (n: number) => string };
}

/** Grouped tiles with icons that toggle on and off, with search. For the host's listing editor. */
export function AmenitiesPicker({ amenities, value: valueProp, defaultValue = [], onValueChange, searchable, labels, className, ...props }: AmenitiesPickerProps) {
  const l = { search: "Search amenities", noResults: "No amenities match.", selected: (n: number) => `${n} selected`, ...labels };
  const [internal, setInternal] = React.useState<readonly string[]>(defaultValue);
  const value = valueProp ?? internal;
  const [query, setQuery] = React.useState("");
  const showSearch = searchable ?? amenities.length > 12;
  const q = query.trim().toLowerCase();
  const filtered = q ? amenities.filter((a) => a.label.toLowerCase().includes(q)) : amenities;
  const groups = new Map<string, Amenity[]>();
  for (const a of filtered) groups.set(a.group ?? "", [...(groups.get(a.group ?? "") ?? []), a]);
  const toggle = (id: string) => {
    const next = value.includes(id) ? value.filter((v) => v !== id) : [...value, id];
    if (valueProp === undefined) setInternal(next);
    onValueChange?.(next);
  };
  return (
    <div data-slot="amenities-picker" className={cn("flex flex-col gap-5", className)} {...props}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        {showSearch ? (
          <label className="flex h-10 w-full max-w-xs items-center gap-2 rounded-lg border border-input bg-card px-3 shadow-xs has-focus-visible:outline-2 has-focus-visible:outline-solid has-focus-visible:outline-offset-2 has-focus-visible:outline-ring">
            <SearchIcon className="size-4 text-muted-foreground" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={l.search}
              aria-label={l.search}
              className="min-w-0 flex-1 bg-transparent text-body-sm outline-none placeholder:text-muted-foreground"
            />
          </label>
        ) : null}
        <p className="text-caption text-muted-foreground tabular-nums" aria-live="polite">
          {l.selected(value.length)}
        </p>
      </div>
      {filtered.length === 0 ? <p className="text-body-sm text-muted-foreground">{l.noResults}</p> : null}
      {[...groups.entries()].map(([group, items]) => (
        <fieldset key={group || "other"} className="flex flex-col gap-3">
          {group ? <legend className="mb-3 font-display text-heading-4">{group}</legend> : null}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {items.map((a) => {
              const on = value.includes(a.id);
              return (
                <button
                  key={a.id}
                  type="button"
                  role="checkbox"
                  aria-checked={on}
                  data-state={on ? "checked" : "unchecked"}
                  onClick={() => toggle(a.id)}
                  className={cn(
                    "pressable focus-ring flex min-h-24 flex-col items-start justify-between gap-3 rounded-xl border p-4 text-start transition-[border-color,background-color,box-shadow] motion-hover",
                    "[&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-6 [&_[data-icon]]:size-6",
                    on ? "border-2 border-foreground bg-raised p-[calc(1rem-1px)] shadow-sm" : "border-input hover:border-foreground",
                  )}
                >
                  <span aria-hidden="true">{a.icon ?? <CheckIcon />}</span>
                  <span className="text-label">{a.label}</span>
                </button>
              );
            })}
          </div>
        </fieldset>
      ))}
    </div>
  );
}
