"use client";

import * as React from "react";
import type { Matcher } from "react-day-picker";
import { cn } from "../lib/cn.ts";
import { useFormReset } from "../lib/form-reset.ts";
import { formatDate, formatRelativeTime, fromZonedWallTime, hiddenDateValue, toValidDate, toZonedWallTime, type HourCycle } from "../lib/format.ts";
import { resolvePreset, type DatePreset } from "../lib/date-helpers.ts";
import { CalendarIcon } from "../lib/icons.tsx";
import { Calendar } from "./calendar.tsx";
import { DateField } from "./date-field.tsx";
import { useFieldControl } from "./field.tsx";
import { controlClasses } from "./input.tsx";
import { useLocale } from "./locale-provider.tsx";
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from "./popover.tsx";
import { useHydrated, useHydratedNow } from "./relative-time.tsx";

/** The runtime's own zone, the one local-midnight Dates (and wall-clock Dates) are drawn in. */
const deviceTimeZone = (locale: string) => new Intl.DateTimeFormat(locale).resolvedOptions().timeZone;

/** Icon hosts: SVGs and non-SVG icons wrapped in [data-icon] get a 16px box. */
const iconHost =
  "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_[data-icon]]:pointer-events-none [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-4";

// Presets and resolvePreset live in lib/date-helpers.ts (server-safe) and are re-exported here.
export { datePresets, resolvePreset, type DatePreset, type RelativeDate, type RelativeDateRange } from "../lib/date-helpers.ts";

export interface DatePickerLabels {
  /** Button variant: text while empty; the `placeholder` prop wins. */
  placeholder: string;
  /** The calendar button at the end of the typed field. */
  chooseFromCalendar: string;
  /** Name of the popover. */
  chooseDate: string;
  /** Name of the presets group. */
  presets: string;
  /** Calendar footer while empty. */
  noDate: string;
}

export const defaultDatePickerLabels: DatePickerLabels = {
  placeholder: "Pick a date",
  chooseFromCalendar: "Choose from calendar",
  chooseDate: "Choose a date",
  presets: "Presets",
  noDate: "No date picked",
};

const DAY = 86_400_000;

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function isSameDay(a: Date | null | undefined, b: Date | null | undefined) {
  return !!a && !!b && startOfDay(a).getTime() === startOfDay(b).getTime();
}

function daysBetween(from: Date, to: Date) {
  return Math.round((startOfDay(to).getTime() - startOfDay(from).getTime()) / DAY);
}

/** The calendar button that sits at the end of a DateField. */
export function DatePickerButton({ className, children, labels, ...props }: React.ComponentProps<"button"> & { labels?: Partial<DatePickerLabels> }) {
  return (
    <button
      type="button"
      data-slot="date-picker-button"
      aria-label={labels?.chooseFromCalendar ?? defaultDatePickerLabels.chooseFromCalendar}
      className={cn(
        "-me-1.5 grid size-7 shrink-0 place-content-center rounded-full text-muted-foreground",
        "pressable hover:bg-accent hover:text-accent-foreground",
        "focus-ring disabled:pointer-events-none",
        iconHost,
        className,
      )}
      {...props}
    >
      {children ?? <CalendarIcon aria-hidden />}
    </button>
  );
}

/** A button trigger showing the formatted value: the compact alternative to a typed field. */
export function DatePickerTrigger({
  className,
  label,
  empty,
  icon,
  ...props
}: React.ComponentProps<"button"> & { label: React.ReactNode; empty: boolean; icon?: React.ReactNode }) {
  const field = useFieldControl(props);
  return (
    <button
      type="button"
      data-slot="date-picker-trigger"
      data-placeholder={empty || undefined}
      className={cn(
        controlClasses,
        "flex h-9 items-center gap-2 px-3 text-start whitespace-nowrap read-only:bg-card read-only:shadow-xs",
        "data-placeholder:text-muted-foreground",
        iconHost,
        className,
      )}
      {...props}
      {...field}
    >
      <span data-slot="date-picker-trigger-icon" aria-hidden className="flex shrink-0 text-muted-foreground">
        {icon ?? <CalendarIcon />}
      </span>
      <span className="truncate tabular-nums">{label}</span>
    </button>
  );
}

export function DatePickerPresets<T>({
  presets,
  isActive,
  onPick,
  labels,
  kind = "date",
}: {
  presets: readonly DatePreset<T>[];
  isActive: (value: T) => boolean;
  onPick: (value: T) => void;
  labels?: Partial<DatePickerLabels>;
  /** What a named relative preset ({ relative: "today" }) resolves to. Default "date". */
  kind?: "date" | "range";
}) {
  return (
    <div
      data-slot="date-picker-presets"
      role="group"
      aria-label={labels?.presets ?? defaultDatePickerLabels.presets}
      className="flex gap-1 overflow-x-auto border-b border-border p-2 sm:w-40 sm:flex-col sm:border-e sm:border-b-0"
    >
      {presets.map((preset) => {
        const value = resolvePreset<T>(preset.value, kind);
        const active = isActive(value);
        return (
          <button
            key={preset.label}
            type="button"
            data-slot="date-picker-preset"
            aria-pressed={active}
            onClick={() => onPick(value)}
            className={cn(
              "flex h-8 shrink-0 items-center rounded-full px-3 text-start text-body-sm whitespace-nowrap outline-none",
              "pressable hover:bg-accent hover:text-accent-foreground",
              "focus-ring",
              "aria-pressed:bg-highlight aria-pressed:font-semibold aria-pressed:text-highlight-foreground",
            )}
          >
            {preset.label}
          </button>
        );
      })}
    </div>
  );
}

export interface DatePickerProps extends Omit<React.ComponentProps<"div">, "defaultValue" | "onChange"> {
  value?: Date | null;
  defaultValue?: Date | null;
  onValueChange?: (value: Date | null) => void;
  presets?: readonly DatePreset<Date>[];
  /**
   * "field" (default): a typed DateField with a calendar button, segments in
   * the locale's order. "button": a single button showing the formatted date.
   */
  variant?: "field" | "button";
  /** Button variant: text while empty. */
  placeholder?: string;
  /** Default: the nearest LocaleProvider. */
  locale?: string;
  /** Button variant: how the date is printed. Default: Intl medium date. */
  formatDate?: (date: Date) => string;
  /** Days that cannot be picked: any react-day-picker matcher. */
  disabledDays?: Matcher | Matcher[];
  /** Typed-field bounds; also disable days outside them in the calendar. */
  minValue?: Date;
  maxValue?: Date;
  /** "minute" adds a time to the typed field. */
  granularity?: "day" | "minute";
  hourCycle?: HourCycle;
  /**
   * Hidden input for native forms: the local calendar date "2026-12-15" at day
   * granularity, the ISO instant (UTC) at minute granularity. Not sent when disabled.
   */
  name?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  align?: "start" | "center" | "end";
  size?: "sm" | "md" | "lg";
  disabled?: boolean;
  /** Footer under the calendar. Default: weekday and relative day ("Tuesday · tomorrow"). */
  footer?: React.ReactNode;
  /** Replace the calendar glyph (any source: svg, icon font in a data-icon span, img). */
  icon?: React.ReactNode;
  /** Every string, for translation: placeholder, calendar button, popover and presets names, empty footer. placeholder wins. Defaults in defaultDatePickerLabels. */
  labels?: Partial<DatePickerLabels>;
}

/**
 * A single date: type it in segments ordered for the locale, or pick it from
 * a calendar that starts the week on the locale's first day.
 */
export function DatePicker({
  value: valueProp,
  defaultValue: defaultProp,
  onValueChange,
  presets,
  variant = "field",
  placeholder: placeholderProp,
  labels,
  locale: localeProp,
  formatDate: formatProp,
  disabledDays,
  minValue: minProp,
  maxValue: maxProp,
  granularity = "day",
  hourCycle,
  name,
  open: openProp,
  onOpenChange,
  align = "start",
  size,
  disabled,
  footer,
  icon,
  className,
  ...props
}: DatePickerProps) {
  const t: DatePickerLabels = { ...defaultDatePickerLabels, ...labels };
  const placeholder = placeholderProp ?? t.placeholder;
  const ctx = useLocale(localeProp);
  // An invalid Date (or NaN) is read as no date: the picker renders empty instead of throwing.
  const value = toValidDate(valueProp);
  const defaultValue = toValidDate(defaultProp);
  const minValue = toValidDate(minProp) ?? undefined;
  const maxValue = toValidDate(maxProp) ?? undefined;
  const [internal, setInternal] = React.useState<Date | null>(defaultValue ?? null);
  const date = value !== undefined ? value : internal;
  // A form reset brings an uncontrolled picker back to defaultValue, as native inputs do.
  const resetRef = useFormReset(() => {
    if (value === undefined) setInternal(defaultValue ?? null);
  });
  const setDate = (raw: Date | null) => {
    const next = toValidDate(raw) ?? null;
    if (value === undefined) setInternal(next);
    onValueChange?.(next);
  };
  const [openState, setOpenState] = React.useState(false);
  // Disabled while open (a form that starts sending): close, so nothing can still be picked.
  if (disabled && openState) setOpenState(false);
  const open = !disabled && (openProp ?? openState);
  const setOpen = (next: boolean) => {
    setOpenState(next);
    onOpenChange?.(next);
  };
  const format = formatProp ?? ((d: Date) => formatDate(d, ctx.locale, "medium"));
  // A Date's day and hour depend on the runtime's zone, which may differ between server and browser: shown after hydration.
  const hydrated = useHydrated();
  // With a time of day, the field edits it in the provider's zone; the calendar works on that wall clock too.
  const zone = granularity === "minute" ? ctx.timeZone : undefined;
  const wall = date ? toZonedWallTime(date, zone) : null;
  const pick = (next: Date | null | undefined) => {
    if (!next) return;
    // Keep the time of day when the field also carries one.
    const merged =
      wall && granularity === "minute"
        ? fromZonedWallTime(new Date(next.getFullYear(), next.getMonth(), next.getDate(), wall.getHours(), wall.getMinutes()), zone)
        : next;
    setDate(merged);
    setOpen(false);
  };
  const bounds: Matcher[] = [
    ...(minValue ? [{ before: minValue }] : []),
    ...(maxValue ? [{ after: maxValue }] : []),
    ...(disabledDays ? (Array.isArray(disabledDays) ? disabledDays : [disabledDays]) : []),
  ];

  const content = (
    <PopoverContent dir={ctx.dir}
      data-slot="date-picker-content"
      aria-label={t.chooseDate}
      align={align}
      className="flex w-auto flex-col p-0 sm:flex-row"
      onOpenAutoFocus={(event) => event.preventDefault()}
    >
      {presets && presets.length > 0 && (
        <DatePickerPresets presets={presets} isActive={(v) => isSameDay(v, wall)} onPick={pick} labels={t} />
      )}
      <Calendar
        mode="single"
        locale={ctx.locale}
        // `wall` holds the day in its local fields (a civil date, or the provider-zone wall clock): the
        // calendar reads it in the device's zone, or a provider zone west of the device shifts it a day.
        timeZone={deviceTimeZone(ctx.locale)}
        selected={wall ?? undefined}
        onSelect={pick}
        defaultMonth={wall ?? undefined}
        disabled={bounds}
        autoFocus
        footer={footer ?? (wall ? <RelativeDay date={wall} locale={ctx.locale} /> : t.noDate)}
      />
    </PopoverContent>
  );

  if (variant === "button") {
    return (
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <DatePickerTrigger
            label={date ? (hydrated ? format(date) : "\u00a0") : placeholder}
            empty={!date}
            icon={icon}
            aria-haspopup="dialog"
            disabled={disabled}
            className={className}
            {...(props as React.ComponentProps<"button">)}
          />
        </PopoverTrigger>
        {/* Always rendered: it also anchors the form reset, with or without a name (unnamed, it sends nothing). */}
        <input ref={resetRef} type="hidden" name={name || undefined} value={hydrated ? hiddenDateValue(date, granularity) : ""} disabled={disabled} />
        {content}
      </Popover>
    );
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverAnchor asChild>
        <div ref={resetRef} data-slot="date-picker" className={cn("w-full", className)}>
          <DateField
            value={date}
            onValueChange={setDate}
            locale={ctx.locale}
            granularity={granularity}
            hourCycle={hourCycle}
            minValue={minValue}
            maxValue={maxValue}
            size={size}
            disabled={disabled}
            name={name}
            trailing={
              <PopoverTrigger asChild>
                <DatePickerButton disabled={disabled} aria-haspopup="dialog" labels={t}>{icon}</DatePickerButton>
              </PopoverTrigger>
            }
            {...props}
          />
        </div>
      </PopoverAnchor>
      {content}
    </Popover>
  );
}

function RelativeDay({ date, locale }: { date: Date; locale: string }) {
  // The clock only after hydration: the server's "today" is the build's.
  const now = useHydratedNow();
  const weekday = new Intl.DateTimeFormat(locale, { weekday: "long" }).format(date);
  if (now === null) return <span>{weekday}</span>;
  const days = daysBetween(new Date(now), date);
  const relative =
    Math.abs(days) < 7
      ? new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(days, "day")
      : formatRelativeTime(startOfDay(date), locale, { now: startOfDay(new Date(now)) });
  return (
    <span>
      {weekday} · {relative}
    </span>
  );
}
