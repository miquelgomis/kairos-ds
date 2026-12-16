"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { formatDateRange } from "../lib/format.ts";
import { SearchIcon } from "../lib/icons.tsx";
import { Button } from "./button.tsx";
import { Calendar, type DateRange } from "./calendar.tsx";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "./command.tsx";
import { GuestPicker, emptyGuests, formatGuestSummary, type GuestCounts, type GuestPickerProps } from "./guest-picker.tsx";
import { useLocale } from "./locale-provider.tsx";
import { Popover, PopoverContent, PopoverTrigger } from "./popover.tsx";
import { useHydratedNow } from "./relative-time.tsx";
import { Sheet, SheetBody, SheetContent, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from "./sheet.tsx";

export interface BookingSearchValue {
  destination?: string;
  dates?: DateRange;
  /** Flexible dates: ± this many days. 0 = exact. */
  flexibility?: number;
  guests: GuestCounts;
}

export interface DestinationOption {
  id: string;
  label: string;
  description?: React.ReactNode;
  /** Any icon element: lucide, an <img>, a Material Symbols span. */
  icon?: React.ReactNode;
  /** Groups the list. Default "suggested". */
  group?: "recent" | "suggested";
}

export type BookingSearchSegment = "where" | "when" | "who";

export interface SearchBarBookingLabels {
  search: string;
  searchRegion: string;
  where: string;
  when: string;
  who: string;
  wherePlaceholder: string;
  whenPlaceholder: string;
  whoPlaceholder: string;
  anywhere: string;
  anyWeek: string;
  destinationSearch: string;
  recent: string;
  suggested: string;
  noResults: string;
  exactDates: string;
  flexible: (days: number) => string;
  mobileTitle: string;
  mobileHint: string;
  clearAll: string;
  next: string;
}

export const defaultSearchBarBookingLabels: SearchBarBookingLabels = {
  search: "Search",
  searchRegion: "Search stays",
  where: "Where",
  when: "When",
  who: "Who",
  wherePlaceholder: "Search destinations",
  whenPlaceholder: "Add dates",
  whoPlaceholder: "Add guests",
  anywhere: "Anywhere",
  anyWeek: "Any week",
  destinationSearch: "City, region or address",
  recent: "Recent searches",
  suggested: "Suggested destinations",
  noResults: "No places match. Try a city or region.",
  exactDates: "Exact dates",
  flexible: (d) => `± ${d} ${d === 1 ? "day" : "days"}`,
  mobileTitle: "Search stays",
  mobileHint: "Where to?",
  clearAll: "Clear all",
  next: "Next",
};

export interface SearchBarBookingProps extends Omit<React.ComponentProps<"div">, "defaultValue" | "onChange"> {
  value?: BookingSearchValue;
  defaultValue?: BookingSearchValue;
  onValueChange?: (value: BookingSearchValue) => void;
  onSearch?: (value: BookingSearchValue) => void;
  /** Recent and suggested places. Filtered by the typed text unless you filter them yourself (see `onDestinationQueryChange`). */
  destinations?: readonly DestinationOption[];
  /** Fetch places as the person types; pass the results back as `destinations`. Turns off local filtering. */
  onDestinationQueryChange?: (query: string) => void;
  /** Desktop: show the small summary pill (after scrolling). Clicking a segment expands it. */
  collapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  /** Ranges for flexible dates, in days. Default [0, 1, 2, 3, 7]. */
  flexibilityOptions?: readonly number[];
  /** Passed to the guest panel: maxGuests, maxPets, categories… */
  guestPickerProps?: Omit<GuestPickerProps, "value" | "onValueChange" | "defaultValue">;
  /** Icon on the search button. Default a magnifier. */
  searchIcon?: React.ReactNode;
  labels?: Partial<SearchBarBookingLabels>;
  locale?: string;
}

const defaultValueEmpty: BookingSearchValue = { guests: emptyGuests };

/**
 * The "Where · When · Who" search for stays, tables and tickets. On wide
 * screens a pill whose segments open their panels: a destination
 * combobox with recent and suggested places, a two-month date range with
 * flexible dates, and the guest counters. It collapses to a summary pill,
 * and on phones it is a single pill that opens a full-screen sheet.
 */
export function SearchBarBooking({
  value: valueProp,
  defaultValue = defaultValueEmpty,
  onValueChange,
  onSearch,
  destinations = [],
  onDestinationQueryChange,
  collapsed: collapsedProp,
  onCollapsedChange,
  flexibilityOptions = [0, 1, 2, 3, 7],
  guestPickerProps,
  searchIcon,
  labels: labelsProp,
  locale: localeProp,
  className,
  ...props
}: SearchBarBookingProps) {
  const labels = { ...defaultSearchBarBookingLabels, ...labelsProp };
  const ctx = useLocale(localeProp);
  const [internal, setInternal] = React.useState<BookingSearchValue>(defaultValue);
  const value = valueProp ?? internal;
  const [open, setOpen] = React.useState<BookingSearchSegment | null>(null);
  const [collapsedInternal, setCollapsedInternal] = React.useState(false);
  const collapsed = collapsedProp ?? collapsedInternal;
  const [sheetOpen, setSheetOpen] = React.useState(false);
  const [mobileStep, setMobileStep] = React.useState<BookingSearchSegment>("where");

  const update = (patch: Partial<BookingSearchValue>) => {
    const next = { ...value, ...patch };
    if (valueProp === undefined) setInternal(next);
    onValueChange?.(next);
  };
  const setCollapsed = (c: boolean) => {
    if (collapsedProp === undefined) setCollapsedInternal(c);
    onCollapsedChange?.(c);
  };
  const submit = () => {
    setOpen(null);
    setSheetOpen(false);
    onSearch?.(value);
  };

  const flex = value.flexibility ? ` ${labels.flexible(value.flexibility).replace(/ days?$/, "")}` : "";
  const datesText =
    value.dates?.from && value.dates.to
      ? `${formatDateRange(value.dates.from, value.dates.to, ctx.locale, { day: "numeric", month: "short", timeZone: ctx.timeZone }).replace(/\s/g, " ")}${flex}`
      : value.dates?.from
        ? new Intl.DateTimeFormat(ctx.locale, { day: "numeric", month: "short", timeZone: ctx.timeZone }).format(value.dates.from)
        : undefined;
  const guestTotal = value.guests.adults + value.guests.children + value.guests.infants + value.guests.pets;
  const guestsText = guestTotal ? formatGuestSummary(value.guests, ctx.locale) : undefined;

  const panels = {
    where: (
      <DestinationPanel
        destinations={destinations}
        labels={labels}
        onQueryChange={onDestinationQueryChange}
        onPick={(d) => {
          update({ destination: d.label });
          setOpen("when");
          setMobileStep("when");
        }}
      />
    ),
    when: (
      <DatesPanel
        value={value}
        labels={labels}
        options={flexibilityOptions}
        locale={localeProp}
        onDates={(dates) => update({ dates })}
        onFlexibility={(flexibility) => update({ flexibility })}
      />
    ),
    who: <GuestPicker value={value.guests} onValueChange={(guests) => update({ guests })} locale={localeProp} {...guestPickerProps} />,
  } satisfies Record<BookingSearchSegment, React.ReactNode>;

  const segments: { id: BookingSearchSegment; label: string; text?: string; placeholder: string }[] = [
    { id: "where", label: labels.where, text: value.destination, placeholder: labels.wherePlaceholder },
    { id: "when", label: labels.when, text: datesText, placeholder: labels.whenPlaceholder },
    { id: "who", label: labels.who, text: guestsText, placeholder: labels.whoPlaceholder },
  ];

  return (
    <div data-slot="search-bar-booking" data-state={collapsed ? "collapsed" : "expanded"} className={cn("w-full", className)} {...props}>
      {/* Wide screens: the segmented pill. */}
      <div role="search" aria-label={labels.searchRegion} className="hidden md:block">
        {collapsed ? (
          <div
            data-slot="search-bar-booking-summary"
            className="mx-auto flex h-12 w-fit items-center rounded-full border border-border bg-card ps-2 pe-1.5 shadow-sm"
          >
            {segments.map((s, i) => (
              <React.Fragment key={s.id}>
                {i > 0 ? <span aria-hidden="true" className="h-5 w-px bg-border" /> : null}
                <button
                  type="button"
                  className="h-9 rounded-full px-4 text-label whitespace-nowrap transition-colors motion-hover hover:bg-accent focus-ring"
                  onClick={() => {
                    setCollapsed(false);
                    setOpen(s.id);
                  }}
                  aria-label={`${s.label}: ${s.text ?? s.placeholder}`}
                >
                  {s.text ?? (s.id === "where" ? labels.anywhere : s.id === "when" ? labels.anyWeek : labels.whoPlaceholder)}
                </button>
              </React.Fragment>
            ))}
            <Button size="icon" className="ms-1 size-9" aria-label={labels.search} onClick={submit}>
              {searchIcon ?? <SearchIcon />}
            </Button>
          </div>
        ) : (
          <div
            data-slot="search-bar-booking-bar"
            data-active={open ?? undefined}
            className={cn(
              "flex h-16 items-center rounded-full border border-border bg-card p-1.5 shadow-sm transition-colors motion-hover",
              open && "bg-raised",
            )}
          >
            {segments.map((s, i) => (
              <React.Fragment key={s.id}>
                {i > 0 ? (
                  <span aria-hidden="true" className={cn("h-8 w-px bg-border transition-opacity motion-hover", (open === s.id || open === segments[i - 1]!.id) && "opacity-0")} />
                ) : null}
                <Popover open={open === s.id} onOpenChange={(o) => setOpen(o ? s.id : open === s.id ? null : open)}>
                  <PopoverTrigger asChild>
                    <button
                      type="button"
                      data-slot="search-bar-booking-segment"
                      data-segment={s.id}
                      className={cn(
                        "flex h-full min-w-0 flex-1 flex-col justify-center rounded-full px-6 text-start outline-none",
                        "transition-[background-color,box-shadow] motion-hover hover:bg-accent focus-ring",
                        "data-[state=open]:bg-card data-[state=open]:shadow-sm",
                        s.id === "where" && "flex-[1.3]",
                      )}
                    >
                      <span className="text-caption font-semibold">{s.label}</span>
                      <span className={cn("truncate text-body-sm", s.text ? "text-foreground" : "text-muted-foreground")}>{s.text ?? s.placeholder}</span>
                    </button>
                  </PopoverTrigger>
                  <PopoverContent
                    align={s.id === "where" ? "start" : s.id === "when" ? "center" : "end"}
                    sideOffset={12}
                    className={cn(
                      "rounded-2xl p-0",
                      s.id === "where" && "w-[22rem]",
                      s.id === "when" && "w-auto p-4",
                      s.id === "who" && "w-[24rem] p-6",
                    )}
                  >
                    {panels[s.id]}
                  </PopoverContent>
                </Popover>
              </React.Fragment>
            ))}
            <Button size="lg" className="ms-1.5 h-12 gap-2 px-5" onClick={submit}>
              {searchIcon ?? <SearchIcon className="size-5" />}
              {labels.search}
            </Button>
          </div>
        )}
      </div>

      {/* Phones: one pill that opens a full-screen sheet. */}
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetTrigger asChild>
          <button
            type="button"
            data-slot="search-bar-booking-pill"
            className="flex h-14 w-full items-center gap-3 rounded-full border border-border bg-card px-5 text-start shadow-sm transition-shadow motion-hover hover:shadow-md focus-ring md:hidden"
          >
            <span aria-hidden="true" className="[&_svg]:size-5">
              {searchIcon ?? <SearchIcon />}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-label">{value.destination ?? labels.mobileHint}</span>
              <span className="block truncate text-caption text-muted-foreground">
                {[datesText ?? labels.anyWeek, guestsText ?? labels.whoPlaceholder].join(" · ")}
              </span>
            </span>
          </button>
        </SheetTrigger>
        <SheetContent side="bottom" swipeToClose={false} className="h-dvh max-h-dvh rounded-none bg-background">
          <SheetHeader>
            <SheetTitle className="font-display text-heading-3">{labels.mobileTitle}</SheetTitle>
          </SheetHeader>
          <SheetBody className="flex flex-col gap-3">
            {segments.map((s) => {
              const expanded = mobileStep === s.id;
              return (
                <section
                  key={s.id}
                  data-slot="search-bar-booking-section"
                  data-state={expanded ? "open" : "closed"}
                  className={cn("rounded-2xl border border-border bg-card", expanded ? "p-4 shadow-sm" : "")}
                >
                  {expanded ? (
                    <>
                      <h3 className="mb-3 font-display text-heading-3">{s.label}</h3>
                      <div className={cn(s.id === "where" && "-mx-4 -mb-4 overflow-hidden rounded-b-2xl border-t border-border")}>{panels[s.id]}</div>
                    </>
                  ) : (
                    <button
                      type="button"
                      aria-expanded={false}
                      onClick={() => setMobileStep(s.id)}
                      className="flex h-14 w-full items-center justify-between gap-3 rounded-2xl px-4 text-start focus-ring"
                    >
                      <span className="text-body-sm text-muted-foreground">{s.label}</span>
                      <span className="truncate text-label">{s.text ?? (s.id === "where" ? labels.anywhere : s.id === "when" ? labels.anyWeek : labels.whoPlaceholder)}</span>
                    </button>
                  )}
                </section>
              );
            })}
          </SheetBody>
          <SheetFooter className="flex-row items-center justify-between">
            <Button variant="link" onClick={() => update({ destination: undefined, dates: undefined, flexibility: 0, guests: emptyGuests })}>
              {labels.clearAll}
            </Button>
            <Button size="lg" className="gap-2" onClick={submit}>
              {searchIcon ?? <SearchIcon className="size-5" />}
              {labels.search}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  );
}

function DestinationPanel({
  destinations,
  labels,
  onQueryChange,
  onPick,
}: {
  destinations: readonly DestinationOption[];
  labels: SearchBarBookingLabels;
  onQueryChange?: (q: string) => void;
  onPick: (d: DestinationOption) => void;
}) {
  const recent = destinations.filter((d) => d.group === "recent");
  const suggested = destinations.filter((d) => d.group !== "recent");
  const item = (d: DestinationOption) => (
    <CommandItem key={d.id} value={`${d.label} ${d.id}`} onSelect={() => onPick(d)} className="gap-3 py-2">
      <span
        aria-hidden="true"
        className="grid size-10 shrink-0 place-content-center rounded-lg bg-raised [&_svg]:size-5 [&_[data-icon]]:size-5 [&_img]:size-10 [&_img]:rounded-lg [&_img]:object-cover"
      >
        {d.icon}
      </span>
      <span className="min-w-0">
        <span className="block truncate text-body-sm font-medium">{d.label}</span>
        {d.description ? <span className="block truncate text-caption text-muted-foreground">{d.description}</span> : null}
      </span>
    </CommandItem>
  );
  return (
    <Command shouldFilter={!onQueryChange} className="rounded-none bg-transparent shadow-none" label={labels.where}>
      <CommandInput placeholder={labels.destinationSearch} onValueChange={onQueryChange} aria-label={labels.wherePlaceholder} />
      <CommandList className="max-h-80">
        <CommandEmpty>{labels.noResults}</CommandEmpty>
        {recent.length ? <CommandGroup heading={labels.recent}>{recent.map(item)}</CommandGroup> : null}
        {suggested.length ? <CommandGroup heading={labels.suggested}>{suggested.map(item)}</CommandGroup> : null}
      </CommandList>
    </Command>
  );
}

function DatesPanel({
  value,
  labels,
  options,
  locale,
  onDates,
  onFlexibility,
}: {
  value: BookingSearchValue;
  labels: SearchBarBookingLabels;
  options: readonly number[];
  locale?: string;
  onDates: (d: DateRange | undefined) => void;
  onFlexibility: (n: number) => void;
}) {
  // Today is read after hydration, so server and client agree.
  const now = useHydratedNow();
  const today = React.useMemo(() => {
    if (now === null) return undefined;
    const d = new Date(now);
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }, [now]);
  return (
    <div data-slot="search-bar-booking-dates" className="flex flex-col items-center gap-3">
      <Calendar
        mode="range"
        numberOfMonths={2}
        selected={value.dates}
        onSelect={onDates}
        disabled={today ? { before: today } : undefined}
        locale={locale}
        className="p-0"
      />
      <div role="group" aria-label={labels.when} className="flex flex-wrap justify-center gap-2">
        {options.map((n) => {
          const on = (value.flexibility ?? 0) === n;
          return (
            <button
              key={n}
              type="button"
              aria-pressed={on}
              onClick={() => onFlexibility(n)}
              className={cn(
                "pressable h-8 rounded-full border px-3 text-body-sm font-medium transition-colors motion-hover focus-ring",
                on ? "border-transparent bg-highlight text-highlight-foreground" : "border-input hover:border-foreground",
              )}
            >
              {n === 0 ? labels.exactDates : labels.flexible(n)}
            </button>
          );
        })}
      </div>
    </div>
  );
}
