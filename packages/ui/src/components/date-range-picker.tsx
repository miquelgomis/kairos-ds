"use client";

import * as React from "react";
import type { DateRange, Matcher } from "react-day-picker";
import { cn } from "../lib/cn.ts";
import { useFormReset } from "../lib/form-reset.ts";
import { formatDate, formatDateRange, formatUnit, hiddenDateValue, toValidDate, toValidRange } from "../lib/format.ts";
import { omit } from "../lib/omit.ts";
import { Calendar } from "./calendar.tsx";
import { DateField } from "./date-field.tsx";
import { DatePickerButton, DatePickerPresets, DatePickerTrigger, type DatePreset } from "./date-picker.tsx";
import { FieldBoundary, useFieldControl, useLabelledBy } from "./field.tsx";
import { useLocale } from "./locale-provider.tsx";
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from "./popover.tsx";
import { useHydrated } from "./relative-time.tsx";

/** The runtime's own zone, the one local-midnight Dates are drawn in. */
const deviceTimeZone = (locale: string) => new Intl.DateTimeFormat(locale).resolvedOptions().timeZone;

const DAY = 86_400_000;
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const sameDay = (a?: Date | null, b?: Date | null) => !!a && !!b && startOfDay(a).getTime() === startOfDay(b).getTime();
const daysBetween = (a: Date, b: Date) => Math.round((startOfDay(b).getTime() - startOfDay(a).getTime()) / DAY);

function useMediaQuery(query: string, fallback: boolean) {
  const subscribe = React.useCallback(
    (onChange: () => void) => {
      const mql = window.matchMedia(query);
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    },
    [query],
  );
  // The server and the hydrating render use the fallback.
  return React.useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => fallback);
}

/** Ready-made presets. Functions, so "today" is evaluated when the picker opens. */
export const dateRangePresets = {
  today: (label = "Today"): DatePreset<DateRange> => ({ label, value: () => ({ from: startOfDay(new Date()), to: startOfDay(new Date()) }) }),
  lastDays: (days: number, label = `Last ${days} days`): DatePreset<DateRange> => ({
    label,
    value: () => ({ from: new Date(startOfDay(new Date()).getTime() - (days - 1) * DAY), to: startOfDay(new Date()) }),
  }),
  thisMonth: (label = "This month"): DatePreset<DateRange> => ({
    label,
    value: () => {
      const t = new Date();
      return { from: new Date(t.getFullYear(), t.getMonth(), 1), to: startOfDay(t) };
    },
  }),
  lastMonth: (label = "Last month"): DatePreset<DateRange> => ({
    label,
    value: () => {
      const t = new Date();
      return { from: new Date(t.getFullYear(), t.getMonth() - 1, 1), to: new Date(t.getFullYear(), t.getMonth(), 0) };
    },
  }),
  yearToDate: (label = "Year to date"): DatePreset<DateRange> => ({
    label,
    value: () => ({ from: new Date(new Date().getFullYear(), 0, 1), to: startOfDay(new Date()) }),
  }),
};

export interface DateRangePickerProps extends Omit<React.ComponentProps<"div">, "defaultValue" | "onChange"> {
  /** Controlled when the prop is present, even as `undefined` (no range): pass back what onValueChange gives. */
  value?: DateRange;
  defaultValue?: DateRange;
  onValueChange?: (value: DateRange | undefined) => void;
  presets?: readonly DatePreset<DateRange>[];
  /** "field" (default): two typed DateFields with a calendar button. "button": one button showing the range. */
  variant?: "field" | "button";
  placeholder?: string;
  /** Default: the nearest LocaleProvider. */
  locale?: string;
  disabledDays?: Matcher | Matcher[];
  minValue?: Date;
  maxValue?: Date;
  /** Months side by side. Default: 2 from 640px wide, 1 below. */
  numberOfMonths?: number;
  /** Hidden inputs name.from / name.to with local calendar dates ("2026-12-15"). Not sent when disabled. */
  name?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  align?: "start" | "center" | "end";
  size?: "sm" | "md" | "lg";
  disabled?: boolean;
  /** Accessible names of the two typed fields. */
  startLabel?: string;
  endLabel?: string;
  /** Replace the calendar glyph (any source: svg, icon font in a data-icon span, img). */
  icon?: React.ReactNode;
  /** Every string, for translation. placeholder, startLabel and endLabel win over theirs. */
  labels?: Partial<DateRangePickerLabels>;
}

export interface DateRangePickerLabels {
  placeholder: string;
  start: string;
  end: string;
  /** Accessible name of the calendar popover. */
  dialog: string;
}

export const defaultDateRangePickerLabels: DateRangePickerLabels = {
  placeholder: "Pick a range",
  start: "Start date",
  end: "End date",
  dialog: "Choose a date range",
};

/**
 * A start and an end date. Type both in locale-ordered segments, or pick
 * them on a calendar (two months on wide screens, one on narrow). The first
 * click sets the start, the second the end; Escape keeps the previous range.
 */
export function DateRangePicker(allProps: DateRangePickerProps) {
  // Controlled by the prop's presence: `undefined` is a value here (no range), as onValueChange reports it.
  const controlled = "value" in allProps;
  return <DateRangePickerImpl {...allProps} controlled={controlled} />;
}

function DateRangePickerImpl({
  controlled,
  value: valueProp,
  defaultValue: defaultProp,
  onValueChange,
  presets,
  variant = "field",
  placeholder: placeholderProp,
  locale: localeProp,
  disabledDays,
  minValue: minProp,
  maxValue: maxProp,
  numberOfMonths,
  name,
  open: openProp,
  onOpenChange,
  align = "start",
  size = "md",
  disabled,
  startLabel: startLabelProp,
  endLabel: endLabelProp,
  labels: labelsProp,
  icon,
  className,
  ...props
}: DateRangePickerProps & { controlled: boolean }) {
  const ctx = useLocale(localeProp);
  // Invalid ends (Invalid Date, NaN) are read as empty: the picker renders, never throws.
  const value = toValidRange(valueProp);
  const defaultValue = toValidRange(defaultProp);
  const minValue = toValidDate(minProp) ?? undefined;
  const maxValue = toValidDate(maxProp) ?? undefined;
  const t = { ...defaultDateRangePickerLabels, ...labelsProp };
  const placeholder = placeholderProp ?? t.placeholder;
  const startLabel = startLabelProp ?? t.start;
  const endLabel = endLabelProp ?? t.end;
  const wide = useMediaQuery("(min-width: 640px)", true);
  const months = numberOfMonths ?? (wide ? 2 : 1);
  const [internal, setInternal] = React.useState<DateRange | undefined>(defaultValue);
  const range = controlled ? value : internal;
  // A form reset brings an uncontrolled picker back to defaultValue, as native inputs do.
  const resetRef = useFormReset(() => {
    if (!controlled) setInternal(defaultValue);
  });
  const setRange = (raw: DateRange | undefined) => {
    const next = toValidRange(raw);
    if (!controlled) setInternal(next);
    onValueChange?.(next);
  };
  const [openState, setOpenState] = React.useState(false);
  // Disabled while open (a form that starts sending): close, so nothing can still be picked.
  if (disabled && openState) setOpenState(false);
  const open = !disabled && (openProp ?? openState);
  const [draft, setDraft] = React.useState<DateRange | undefined>(range);
  const [picking, setPicking] = React.useState<"start" | "end">("start");
  const setOpen = (next: boolean) => {
    if (next) {
      setDraft(range);
      setPicking("start");
    }
    setOpenState(next);
    onOpenChange?.(next);
  };
  const commit = (next: DateRange) => {
    setRange(next);
    setDraft(next);
    setOpen(false);
  };
  const shown = open ? draft : range;
  const length = shown?.from && shown.to ? daysBetween(shown.from, shown.to) + 1 : undefined;
  const reversed = !!range?.from && !!range.to && range.from > range.to;
  const uid = React.useId();
  const field = useFieldControl(props);
  // id, description and invalid state are placed from `field`, so they never reach the wrapper raw.
  const rest = omit(props, ["id", "aria-describedby", "aria-invalid"]);
  const labelId = useLabelledBy(field.id, !props["aria-label"] && !props["aria-labelledby"]);
  const bounds: Matcher[] = [
    ...(minValue ? [{ before: minValue }] : []),
    ...(maxValue ? [{ after: maxValue }] : []),
    ...(disabledDays ? (Array.isArray(disabledDays) ? disabledDays : [disabledDays]) : []),
  ];
  // A Date's day depends on the runtime's zone, which may differ between server and browser: shown after hydration.
  const hydrated = useHydrated();
  const label = !hydrated && range?.from
    ? "\u00a0"
    : range?.from
    ? range.to && !sameDay(range.from, range.to)
      ? formatDateRange(range.from, range.to, ctx.locale, "medium")
      : formatDate(range.from, ctx.locale, "medium")
    : placeholder;
  const days = (n: number) => formatUnit(n, "day", ctx.locale, { display: "long" });

  const content = (
    <PopoverContent dir={ctx.dir}
      data-slot="date-range-picker-content"
      aria-label={t.dialog}
      align={align}
      className="flex w-auto max-w-[calc(100vw-1rem)] flex-col p-0 sm:flex-row"
      onOpenAutoFocus={(event) => event.preventDefault()}
    >
      {presets && presets.length > 0 && (
        <DatePickerPresets
          presets={presets}
          isActive={(v) => sameDay(v.from, range?.from) && sameDay(v.to, range?.to)}
          onPick={commit}
        />
      )}
      <Calendar
        mode="range"
        locale={ctx.locale}
        // The range's days are civil dates (local midnight): drawn in the device's zone, never shifted by the provider's.
        timeZone={deviceTimeZone(ctx.locale)}
        selected={shown}
        numberOfMonths={months}
        defaultMonth={shown?.from}
        disabled={bounds}
        autoFocus
        onSelect={(_next, day) => {
          if (picking === "start" || !draft?.from) {
            setDraft({ from: day, to: undefined });
            setPicking("end");
            return;
          }
          const from = draft.from;
          commit(day < from ? { from: day, to: from } : { from, to: day });
        }}
        footer={
          picking === "end" && draft?.from
            ? `${formatDate(draft.from, ctx.locale, "medium")} – … Pick an end date.`
            : shown?.from && shown.to && length
              ? `${formatDateRange(shown.from, shown.to, ctx.locale, "medium")} · ${days(length)}`
              : "No range picked"
        }
      />
    </PopoverContent>
  );

  const hidden = name && (
    <>
      <input ref={resetRef} type="hidden" name={`${name}.from`} value={hydrated ? hiddenDateValue(range?.from) : ""} disabled={disabled} />
      <input type="hidden" name={`${name}.to`} value={hydrated ? hiddenDateValue(range?.to) : ""} disabled={disabled} />
    </>
  );

  if (variant === "button") {
    return (
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <DatePickerTrigger
            label={label}
            empty={!range?.from}
            icon={icon}
            aria-haspopup="dialog"
            disabled={disabled}
            className={className}
            {...(rest as React.ComponentProps<"button">)}
            {...field}
          />
        </PopoverTrigger>
        {hidden}
        {content}
      </Popover>
    );
  }

  const inner = "h-auto w-auto flex-none border-0 bg-transparent px-0 shadow-none hover:border-transparent has-focus-visible:outline-0";
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverAnchor asChild>
        <div
          data-slot="date-range-picker"
          role="group"
          aria-labelledby={labelId}
          aria-describedby={field["aria-describedby"]}
          data-invalid={reversed || field["aria-invalid"] ? "" : undefined}
          className={cn(
            "flex w-full min-w-0 items-center gap-1.5 rounded-lg border border-input bg-card px-2.5 text-foreground shadow-xs",
            "transition-[border-color,box-shadow] motion-hover hover:border-foreground",
            "has-focus-visible:border-ring has-focus-visible:outline-2 has-focus-visible:outline-solid has-focus-visible:outline-offset-2 has-focus-visible:outline-ring",
            "data-invalid:border-destructive data-invalid:has-focus-visible:outline-destructive",
            size === "sm" ? "h-8 text-body-sm" : size === "lg" ? "h-11 text-body" : "h-9 text-body-sm",
            className,
          )}
          {...rest}
        >
          {/* The group carries the Field's description; the inner fields must not repeat it. */}
          <FieldBoundary>
          <DateField
            // The Field's label targets the start date: clicking it focuses the first segment.
            id={field.id ?? `${uid}-start`}
            aria-label={startLabel}
            aria-invalid={field["aria-invalid"]}
            locale={ctx.locale}
            value={range?.from ?? null}
            onValueChange={(from) => setRange({ from: from ?? undefined, to: range?.to })}
            minValue={minValue}
            maxValue={maxValue}
            disabled={disabled}
            className={inner}
          />
          <span aria-hidden="true" className="text-muted-foreground">
            –
          </span>
          <DateField
            id={`${uid}-end`}
            aria-label={endLabel}
            aria-invalid={reversed || field["aria-invalid"] || undefined}
            locale={ctx.locale}
            value={range?.to ?? null}
            onValueChange={(to) => setRange({ from: range?.from, to: to ?? undefined })}
            minValue={range?.from ?? minValue}
            maxValue={maxValue}
            disabled={disabled}
            className={inner}
          />
          </FieldBoundary>
          <span className="flex-1" />
          {length !== undefined && length > 0 && !open && (
            <span className="hidden text-caption whitespace-nowrap text-muted-foreground tabular-nums sm:inline">{days(length)}</span>
          )}
          <PopoverTrigger asChild>
            <DatePickerButton disabled={disabled} aria-haspopup="dialog">{icon}</DatePickerButton>
          </PopoverTrigger>
        </div>
      </PopoverAnchor>
      {hidden}
      {content}
    </Popover>
  );
}
