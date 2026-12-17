"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { useFormReset } from "../lib/form-reset.ts";
import { localDate } from "../lib/format.ts";
import { CalendarIcon } from "../lib/icons.tsx";
import { useFieldControl } from "./field.tsx";
import { controlClasses } from "./input.tsx";
import { useLocale } from "./locale-provider.tsx";
import { PeriodGrid } from "./month-picker.tsx";
import { Popover, PopoverContent, PopoverTrigger } from "./popover.tsx";
import { useHydratedNow } from "./relative-time.tsx";

const PAGE = 12;

export interface YearPickerLabels {
  placeholder: string;
  /** Name of the popover. */
  panel: string;
  previous: string;
  next: string;
}

export const defaultYearPickerLabels: YearPickerLabels = {
  placeholder: "Pick a year",
  panel: "Choose a year",
  previous: "Previous years",
  next: "Next years",
};

export interface YearPickerProps extends Omit<React.ComponentProps<"button">, "value" | "defaultValue" | "onChange"> {
  value?: number | null;
  defaultValue?: number | null;
  onValueChange?: (value: number) => void;
  minValue?: number;
  maxValue?: number;
  /** Default: the nearest LocaleProvider (digits and era follow it). */
  locale?: string;
  /** "popover" (default): a trigger button. "inline": the grid alone. */
  variant?: "popover" | "inline";
  placeholder?: string;
  name?: string;
  /** Replace the calendar glyph on the trigger (any source: svg, icon font in a data-icon span, img). */
  icon?: React.ReactNode;
  /** Every string, for translation. placeholder wins over labels.placeholder. */
  labels?: Partial<YearPickerLabels>;
}

/** A NaN, infinite or fractional year is read as no year. */
const validYear = <T extends number | null | undefined>(y: T): T | null => (typeof y === "number" && !Number.isInteger(y) ? null : y);

/** Picks a year from pages of twelve: fiscal years, model cut-offs, birth years. */
export function YearPicker({
  value: valueProp,
  defaultValue: defaultProp,
  onValueChange,
  minValue: minProp,
  maxValue: maxProp,
  locale,
  variant = "popover",
  placeholder: placeholderProp,
  labels: labelsProp,
  name,
  icon,
  className,
  disabled,
  ...props
}: YearPickerProps) {
  const ctx = useLocale(locale);
  const labels = { ...defaultYearPickerLabels, ...labelsProp };
  const placeholder = placeholderProp ?? labels.placeholder;
  const field = useFieldControl(props);
  // An invalid year (NaN, Infinity) is read as empty: the picker renders, never throws.
  const value = validYear(valueProp);
  const defaultValue = validYear(defaultProp);
  const minValue = validYear(minProp) ?? undefined;
  const maxValue = validYear(maxProp) ?? undefined;
  const [internal, setInternal] = React.useState<number | null>(defaultValue ?? null);
  const current = value !== undefined ? value : internal;
  // A form reset brings an uncontrolled picker back to defaultValue, as native inputs do.
  const resetRef = useFormReset(() => {
    if (value === undefined) setInternal(defaultValue ?? null);
  });
  // The clock only after hydration: the server's "this year" is the build's.
  const now = useHydratedNow();
  const thisYear = now === null ? null : new Date(now).getFullYear();
  const pageStart = (y: number) => Math.floor(y / PAGE) * PAGE;
  const [pickedStart, setStart] = React.useState<number | null>(current != null ? pageStart(current) : null);
  const start = pickedStart ?? pageStart(thisYear ?? new Date(0).getUTCFullYear());
  const [openState, setOpen] = React.useState(false);
  // Disabled while open (a form that starts sending): close, so nothing can still be picked.
  if (disabled && openState) setOpen(false);
  const open = !disabled && openState;
  const fmt = new Intl.DateTimeFormat(ctx.locale, { year: "numeric" });
  // localDate, not the constructor: years 0–99 are those years, not 1900–1999.
  const label = (y: number) => fmt.format(localDate(y, 6, 1));
  const select = (y: number) => {
    if (disabled) return;
    if (value === undefined) setInternal(y);
    onValueChange?.(y);
    setOpen(false);
  };
  const grid = (
    <PeriodGrid
      title={`${label(start)} – ${label(start + PAGE - 1)}`}
      previousLabel={labels.previous}
      nextLabel={labels.next}
      canPrevious={minValue === undefined || start > minValue}
      canNext={maxValue === undefined || start + PAGE <= maxValue}
      onPrevious={() => setStart(start - PAGE)}
      onNext={() => setStart(start + PAGE)}
      autoFocus={variant === "popover"}
      disabled={!!disabled}
      onSelect={(i) => select(start + i)}
      cells={Array.from({ length: PAGE }, (_, i) => {
        const y = start + i;
        return {
          key: String(y),
          label: label(y),
          fullLabel: label(y),
          selected: current === y,
          current: y === thisYear,
          disabled: (minValue !== undefined && y < minValue) || (maxValue !== undefined && y > maxValue),
        };
      })}
    />
  );
  // Always rendered: it also anchors the form reset, with or without a name (unnamed, it sends nothing).
  const hidden = <input ref={resetRef} type="hidden" name={name || undefined} value={current ?? ""} disabled={disabled} />;
  if (variant === "inline") {
    return (
      <div data-slot="year-picker" className={cn("w-fit rounded-2xl border border-border bg-card", className)}>
        {grid}
        {hidden}
      </div>
    );
  }
  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        if (next) setStart(current != null ? pageStart(current) : thisYear !== null ? pageStart(thisYear) : null);
        setOpen(next);
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          data-slot="year-picker"
          data-placeholder={current === null || undefined}
          aria-haspopup="dialog"
          disabled={disabled}
          className={cn(controlClasses, "flex h-9 items-center gap-2 px-3 text-start read-only:bg-card read-only:shadow-xs tabular-nums data-placeholder:text-muted-foreground data-[state=open]:border-foreground [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 [&_[data-icon]:not([class*='size-'])]:size-4", className)}
          {...props}
          {...field}
        >
          <span aria-hidden className="flex shrink-0 text-muted-foreground">{icon ?? <CalendarIcon className="size-4" />}</span>
          <span className="truncate">{current !== null ? label(current) : placeholder}</span>
        </button>
      </PopoverTrigger>
      {hidden}
      <PopoverContent dir={ctx.dir} data-slot="year-picker-content" aria-label={labels.panel} align="start" className="w-auto p-0" onOpenAutoFocus={(e) => e.preventDefault()}>
        {grid}
      </PopoverContent>
    </Popover>
  );
}
