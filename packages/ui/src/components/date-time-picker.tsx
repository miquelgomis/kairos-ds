"use client";

import * as React from "react";
import type { Matcher } from "react-day-picker";
import { cn } from "../lib/cn.ts";
import { useFormReset } from "../lib/form-reset.ts";
import { formatDateTime, formatTimeZone, fromZonedWallTime, toValidDate, toZonedWallTime, usableTimeZone, type HourCycle } from "../lib/format.ts";
import { Calendar } from "./calendar.tsx";
import { DateField, TimeField } from "./date-field.tsx";
import { DatePickerButton } from "./date-picker.tsx";
import { useLocale } from "./locale-provider.tsx";
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from "./popover.tsx";
import { useHydratedNow } from "./relative-time.tsx";

/** The runtime's own zone, the one wall-clock Dates are drawn in. */
const deviceTimeZone = (locale: string) => new Intl.DateTimeFormat(locale).resolvedOptions().timeZone;

export interface DateTimePickerProps extends Omit<React.ComponentProps<"div">, "defaultValue" | "onChange"> {
  value?: Date | null;
  defaultValue?: Date | null;
  onValueChange?: (value: Date | null) => void;
  /** Default: the nearest LocaleProvider. */
  locale?: string;
  hourCycle?: HourCycle;
  /**
   * The zone the time is typed and picked in, shown next to the field so
   * nobody guesses which zone a time is in: 10:30 with "America/New_York" is
   * 10:30 in New York. Default: the provider's zone or the device's.
   */
  timeZone?: string;
  /** Show the zone label. Default true. */
  showTimeZone?: boolean;
  minValue?: Date;
  maxValue?: Date;
  disabledDays?: Matcher | Matcher[];
  name?: string;
  disabled?: boolean;
  size?: "sm" | "md" | "lg";
  /** Replace the calendar glyph (any source: svg, icon font in a data-icon span, img). */
  icon?: React.ReactNode;
  /** Every string, for translation: calendar button, popover name, time field. Defaults in defaultDateTimePickerLabels. */
  labels?: Partial<DateTimePickerLabels>;
}

export interface DateTimePickerLabels {
  chooseFromCalendar: string;
  /** Name of the popover. */
  chooseDateTime: string;
  /** Label of the time field in the popover. */
  time: string;
}

export const defaultDateTimePickerLabels: DateTimePickerLabels = {
  chooseFromCalendar: "Choose from calendar",
  chooseDateTime: "Choose a date and time",
  time: "Time",
};

/**
 * A date and a time: typed in locale-ordered segments, or picked on a
 * calendar with a time field below. The time zone is always on screen.
 */
export function DateTimePicker({
  value: valueProp,
  defaultValue: defaultProp,
  onValueChange,
  locale,
  hourCycle,
  timeZone,
  showTimeZone = true,
  minValue: minProp,
  maxValue: maxProp,
  disabledDays,
  name,
  disabled,
  size,
  icon,
  labels,
  className,
  ...props
}: DateTimePickerProps) {
  const t: DateTimePickerLabels = { ...defaultDateTimePickerLabels, ...labels };
  const ctx = useLocale(locale);
  // A zone Intl can't read ("Foo/Bar") falls back to the device's (with a warning) instead of throwing.
  const zone = usableTimeZone(timeZone) ?? ctx.timeZone;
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
  const set = (raw: Date | null) => {
    const next = toValidDate(raw) ?? null;
    if (value === undefined) setInternal(next);
    onValueChange?.(next);
  };
  // The calendar and time field edit local fields: hand them the wall clock in `zone`, and read their answer back in it.
  const wall = date ? toZonedWallTime(date, zone) : null;
  const setWall = (next: Date) => set(fromZonedWallTime(next, zone));
  const [openState, setOpen] = React.useState(false);
  // Disabled while open (a form that starts sending): close, so nothing can still be picked.
  if (disabled && openState) setOpen(false);
  const open = !disabled && openState;
  const uid = React.useId();
  // The zone name depends on the browser, so it is read after hydration.
  const now = useHydratedNow();
  const zoneLabel = now === null ? "" : formatTimeZone(date ?? new Date(now), ctx.locale, zone, "short");
  const bounds: Matcher[] = [
    ...(minValue ? [{ before: minValue }] : []),
    ...(maxValue ? [{ after: maxValue }] : []),
    ...(disabledDays ? (Array.isArray(disabledDays) ? disabledDays : [disabledDays]) : []),
  ];

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverAnchor asChild>
        <div ref={resetRef} data-slot="date-time-picker" className={cn("w-full", className)}>
          <DateField
            granularity="minute"
            value={date}
            onValueChange={set}
            locale={ctx.locale}
            hourCycle={hourCycle}
            timeZone={zone}
            minValue={minValue}
            maxValue={maxValue}
            name={name}
            disabled={disabled}
            size={size}
            trailing={
              <>
                {showTimeZone && zoneLabel && (
                  <span data-slot="date-time-picker-zone" className="ms-2 rounded-full bg-secondary px-2 py-0.5 text-caption font-semibold whitespace-nowrap text-secondary-foreground" title={zone}>
                    {zoneLabel}
                  </span>
                )}
                <PopoverTrigger asChild>
                  <DatePickerButton disabled={disabled} aria-haspopup="dialog" className="ms-1" labels={t}>{icon}</DatePickerButton>
                </PopoverTrigger>
              </>
            }
            {...props}
          />
        </div>
      </PopoverAnchor>
      <PopoverContent dir={ctx.dir}
        data-slot="date-time-picker-content"
        aria-label={t.chooseDateTime}
        align="start"
        className="w-auto p-0"
        onOpenAutoFocus={(event) => event.preventDefault()}
      >
        <Calendar
          mode="single"
          locale={ctx.locale}
          // `wall` holds the zone's wall clock in its local fields: the calendar reads it in the device's
          // zone, or a provider zone west of the device shifts the day.
          timeZone={deviceTimeZone(ctx.locale)}
          selected={wall ?? undefined}
          defaultMonth={wall ?? undefined}
          disabled={bounds}
          autoFocus
          onSelect={(day) => {
            if (!day || disabled) return;
            const base = wall ?? new Date(toZonedWallTime(new Date(), zone).setMinutes(0, 0, 0));
            setWall(new Date(day.getFullYear(), day.getMonth(), day.getDate(), base.getHours(), base.getMinutes()));
          }}
        />
        <div className="grid gap-1.5 border-t border-border p-3">
          <span className="flex items-center justify-between text-caption font-semibold text-muted-foreground">
            <span>{t.time}</span>
            {zoneLabel && <span>{zoneLabel}</span>}
          </span>
          <TimeField
            id={`${uid}-time`}
            aria-label={t.time}
            locale={ctx.locale}
            hourCycle={hourCycle}
            value={wall ? { hour: wall.getHours(), minute: wall.getMinutes() } : null}
            onValueChange={(t) => {
              if (!t || disabled) return;
              const base = wall ?? toZonedWallTime(new Date(), zone);
              setWall(new Date(base.getFullYear(), base.getMonth(), base.getDate(), t.hour, t.minute));
            }}
            size="sm"
          />
          {date && (
            <p className="text-body-sm text-muted-foreground" aria-live="polite">
              {formatDateTime(date, ctx.locale, { dateStyle: "full", timeStyle: "short", timeZone: zone })}
            </p>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
