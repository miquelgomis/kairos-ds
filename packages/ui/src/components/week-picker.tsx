"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { useFormReset } from "../lib/form-reset.ts";
import { formatDateRange, formatNumber, getWeekNumber, isValidDate, type DayOfWeek } from "../lib/format.ts";
import { CalendarIcon } from "../lib/icons.tsx";
import { Calendar, type CalendarProps } from "./calendar.tsx";
import { useFieldControl } from "./field.tsx";
import { controlClasses } from "./input.tsx";
import { useLocale } from "./locale-provider.tsx";
import { Popover, PopoverContent, PopoverTrigger } from "./popover.tsx";

/** The runtime's own zone, the one local-midnight Dates are drawn in. */
const deviceTimeZone = (locale: string) => new Intl.DateTimeFormat(locale).resolvedOptions().timeZone;

/** A week under the locale's rules: ISO weeks (Monday, week 1 holds Jan 4) in most of Europe, US weeks (Sunday, week 1 holds Jan 1) in the US. */
export interface WeekValue {
  /** Week-numbering year: may differ from the calendar year at the edges. */
  year: number;
  week: number;
  /** First and last day of the week. */
  from: Date;
  to: Date;
}

/** A week with an invalid start or end (Invalid Date, NaN) or a NaN number is read as no week. */
function validWeek(w: WeekValue | null | undefined): WeekValue | null | undefined {
  if (w === undefined || w === null) return w;
  return isValidDate(w.from) && isValidDate(w.to) && Number.isFinite(w.week) && Number.isFinite(w.year) ? w : null;
}

/** The week containing `date`, under the given (or locale) rules. */
export function getWeekOf(date: Date, weekStartsOn: DayOfWeek = 1, firstWeekContainsDate: 1 | 4 = 4): WeekValue {
  const day = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const offset = (day.getDay() - weekStartsOn + 7) % 7;
  const from = new Date(day.getFullYear(), day.getMonth(), day.getDate() - offset);
  const to = new Date(from.getFullYear(), from.getMonth(), from.getDate() + 6);
  const { week, year } = getWeekNumber(day, weekStartsOn, firstWeekContainsDate);
  return { year, week, from, to };
}

export interface WeekPickerLabels {
  placeholder: string;
  /** Calendar footer before a week is picked. */
  empty: string;
  /** Name of the popover. */
  panel: string;
  /** Passed to the Calendar (month navigation, day and week-number names). */
  calendar: CalendarProps["labels"];
}

export const defaultWeekPickerLabels: WeekPickerLabels = {
  placeholder: "Pick a week",
  empty: "No week picked",
  panel: "Choose a week",
  calendar: {},
};

export interface WeekPickerProps extends Omit<React.ComponentProps<"button">, "value" | "defaultValue" | "onChange"> {
  value?: WeekValue | null;
  defaultValue?: WeekValue | null;
  onValueChange?: (value: WeekValue) => void;
  /** Default: the nearest LocaleProvider (sets first day and week numbering). */
  locale?: string;
  /** "popover" (default) or "inline". */
  variant?: "popover" | "inline";
  placeholder?: string;
  /** Hidden input with the ISO-style week, "2026-W48". */
  name?: string;
  /** Replace the calendar glyph on the trigger (any source: svg, icon font in a data-icon span, img). */
  icon?: React.ReactNode;
  /** Every string, for translation. placeholder wins over labels.placeholder. */
  labels?: Partial<WeekPickerLabels>;
}

/**
 * Picks a whole week. Click or press Enter on any day; the calendar shows
 * week numbers, and both the first day and the numbering follow the locale.
 */
export function WeekPicker({
  value: valueProp,
  defaultValue: defaultProp,
  onValueChange,
  locale,
  variant = "popover",
  placeholder: placeholderProp,
  labels: labelsProp,
  name,
  icon,
  className,
  disabled,
  ...props
}: WeekPickerProps) {
  const ctx = useLocale(locale);
  const labels = { ...defaultWeekPickerLabels, ...labelsProp };
  const placeholder = placeholderProp ?? labels.placeholder;
  const field = useFieldControl(props);
  // An invalid week is read as empty: the picker renders, never throws.
  const value = validWeek(valueProp);
  const defaultValue = validWeek(defaultProp);
  const [internal, setInternal] = React.useState<WeekValue | null>(defaultValue ?? null);
  const current = value !== undefined ? value : internal;
  // A form reset brings an uncontrolled picker back to defaultValue, as native inputs do.
  const resetRef = useFormReset(() => {
    if (value === undefined) setInternal(defaultValue ?? null);
  });
  const [open, setOpen] = React.useState(false);
  const label = (w: WeekValue) =>
    `${new Intl.DisplayNames(ctx.locale, { type: "dateTimeField" }).of("weekOfYear") ?? "Week"} ${formatNumber(w.week, ctx.locale)} · ${formatDateRange(w.from, w.to, ctx.locale, { month: "short", day: "numeric" })}`;

  const calendar = (
    <Calendar
      mode="range"
      locale={ctx.locale}
      // Weeks hold civil dates (local midnight): drawn in the device's zone, never shifted by the provider's.
      timeZone={deviceTimeZone(ctx.locale)}
      showWeekNumber
      labels={labels.calendar}
      selected={current ? { from: current.from, to: current.to } : undefined}
      defaultMonth={current?.from}
      autoFocus={variant === "popover"}
      onSelect={(_range, day) => {
        const w = getWeekOf(day, ctx.weekStartsOn, ctx.firstWeekContainsDate);
        if (value === undefined) setInternal(w);
        onValueChange?.(w);
        setOpen(false);
      }}
      footer={current ? label(current) : labels.empty}
    />
  );
  const hidden = name && <input ref={resetRef} type="hidden" name={name} value={current ? `${current.year}-W${String(current.week).padStart(2, "0")}` : ""} disabled={disabled} />;

  if (variant === "inline") {
    return (
      <div data-slot="week-picker" className={cn("w-fit rounded-2xl border border-border bg-card", className)}>
        {calendar}
        {hidden}
      </div>
    );
  }
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          data-slot="week-picker"
          data-placeholder={!current || undefined}
          aria-haspopup="dialog"
          disabled={disabled}
          className={cn(controlClasses, "flex h-9 items-center gap-2 px-3 text-start read-only:bg-card read-only:shadow-xs tabular-nums data-placeholder:text-muted-foreground data-[state=open]:border-foreground [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 [&_[data-icon]:not([class*='size-'])]:size-4", className)}
          {...props}
          {...field}
        >
          <span aria-hidden className="flex shrink-0 text-muted-foreground">{icon ?? <CalendarIcon className="size-4" />}</span>
          <span className="truncate">{current ? label(current) : placeholder}</span>
        </button>
      </PopoverTrigger>
      {hidden}
      <PopoverContent dir={ctx.dir} data-slot="week-picker-content" aria-label={labels.panel} align="start" className="w-auto p-0" onOpenAutoFocus={(e) => e.preventDefault()}>
        {calendar}
      </PopoverContent>
    </Popover>
  );
}
