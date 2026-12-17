"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { useFormReset } from "../lib/form-reset.ts";
import { monthDate, monthValueString, toValidMonth, type MonthValue } from "../lib/date-helpers.ts";
import { getMonthNames, localDate } from "../lib/format.ts";
import { CalendarIcon, ChevronLeftIcon, ChevronRightIcon } from "../lib/icons.tsx";
import { buttonVariants } from "./button.tsx";
import { useFieldControl } from "./field.tsx";
import { controlClasses } from "./input.tsx";
import { useLocale } from "./locale-provider.tsx";
import { Popover, PopoverContent, PopoverTrigger } from "./popover.tsx";
import { useHydratedNow } from "./relative-time.tsx";

export interface PeriodCell {
  key: string;
  /** Short visible text: "Nov", "2026". */
  label: string;
  /** Full accessible name: "November 2026". */
  fullLabel: string;
  selected?: boolean;
  disabled?: boolean;
  /** The current period (this month, this year): marked with a rule. */
  current?: boolean;
}

export interface PeriodGridProps extends Omit<React.ComponentProps<"div">, "onSelect" | "title"> {
  title: string;
  cells: readonly PeriodCell[];
  onSelect: (index: number) => void;
  onPrevious: () => void;
  onNext: () => void;
  previousLabel: string;
  nextLabel: string;
  canPrevious?: boolean;
  canNext?: boolean;
  columns?: number;
  /** Focus the selected (or current) cell on mount. */
  autoFocus?: boolean;
  /** Nothing can be picked and the pages don't turn (a disabled picker's inline grid). */
  disabled?: boolean;
}

/**
 * A page of periods (months of a year, years of a span) with arrow-key
 * navigation. Arrows move by cell and row, Page Up/Down turn the page.
 */
/** The cell's name starts with its visible text (WCAG 2.5.3): "Jan, January 2028"; "May 2028" as is. */
function cellName(label: string, full: string) {
  const f = full.toLocaleLowerCase();
  const l = label.toLocaleLowerCase();
  // A whole-word match: "Mar" is not "March".
  return f === l || (f.startsWith(l) && /[\s,.]/.test(f.charAt(l.length))) ? full : `${label}, ${full}`;
}

/** `index` if that cell can be picked, otherwise the closest one that can (`index` when none can). */
function nearestEnabled(cells: readonly PeriodCell[], index: number): number {
  if (cells[index] && !cells[index].disabled) return index;
  for (let d = 1; d < cells.length; d++) {
    if (cells[index - d] && !cells[index - d]!.disabled) return index - d;
    if (cells[index + d] && !cells[index + d]!.disabled) return index + d;
  }
  return index;
}

export function PeriodGrid({
  title,
  cells,
  onSelect,
  onPrevious,
  onNext,
  previousLabel,
  nextLabel,
  canPrevious = true,
  canNext = true,
  columns = 3,
  autoFocus = false,
  disabled = false,
  className,
  ...props
}: PeriodGridProps) {
  const selectedIndex = cells.findIndex((c) => c.selected);
  const initial = nearestEnabled(cells, Math.max(0, selectedIndex >= 0 ? selectedIndex : cells.findIndex((c) => c.current)));
  const [focused, setFocused] = React.useState(initial);
  // The grid's one tab stop is always a cell that can be picked: a disabled one can't take focus.
  const tabStop = nearestEnabled(cells, focused);
  const refs = React.useRef<(HTMLButtonElement | null)[]>([]);
  const pendingFocus = React.useRef<number | null>(autoFocus ? initial : null);
  const titleId = React.useId();

  React.useEffect(() => {
    if (pendingFocus.current !== null) {
      refs.current[pendingFocus.current]?.focus();
      pendingFocus.current = null;
    }
  });

  const move = (target: number, event: React.KeyboardEvent, delta = 0) => {
    event.preventDefault();
    // A disabled cell can't take focus: keep going the same way to the next one that can.
    let index = target;
    if (delta !== 0) while (index >= 0 && index < cells.length && cells[index]!.disabled) index += delta;
    if (index < 0 || index >= cells.length) {
      // Only skipped disabled cells to the edge of this page: go to the last cell that can be picked
      // that way (the max month when Arrow Down lands past it), or stay put; never turn the page.
      if (target >= 0 && target < cells.length) {
        const from = target - delta;
        let fallback = -1;
        if (delta > 0) for (let k = cells.length - 1; k > from; k--) { if (!cells[k]!.disabled) { fallback = k; break; } }
        else for (let k = 0; k < from; k++) { if (!cells[k]!.disabled) { fallback = k; break; } }
        if (fallback < 0) return;
        index = fallback;
      }
    }
    if (index < 0) {
      if (!canPrevious) return;
      onPrevious();
      const next = cells.length + index;
      setFocused(next);
      pendingFocus.current = next;
      return;
    }
    if (index >= cells.length) {
      if (!canNext) return;
      onNext();
      const next = index - cells.length;
      setFocused(next);
      pendingFocus.current = next;
      return;
    }
    setFocused(index);
    refs.current[index]?.focus();
  };

  const navButton = cn(buttonVariants({ variant: "ghost", size: "icon" }), "size-8 aria-disabled:pointer-events-none aria-disabled:opacity-40");

  return (
    <div data-slot="period-grid" className={cn("grid w-64 gap-2 p-3", className)} {...props}>
      <div className="flex items-center justify-between">
        <button type="button" className={navButton} aria-label={previousLabel} aria-disabled={!canPrevious || undefined} disabled={disabled || undefined} onClick={() => canPrevious && !disabled && onPrevious()}>
          <ChevronLeftIcon aria-hidden className="size-4 rtl:-scale-x-100" />
        </button>
        <span id={titleId} role="status" aria-live="polite" className="font-display text-heading-4 tabular-nums">
          {title}
        </span>
        <button type="button" className={navButton} aria-label={nextLabel} aria-disabled={!canNext || undefined} disabled={disabled || undefined} onClick={() => canNext && !disabled && onNext()}>
          <ChevronRightIcon aria-hidden className="size-4 rtl:-scale-x-100" />
        </button>
      </div>
      <div role="group" aria-labelledby={titleId} className="grid gap-1" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
        {cells.map((cell, i) => (
          <button
            key={cell.key}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            data-slot="period-grid-cell"
            data-current={cell.current || undefined}
            aria-pressed={!!cell.selected}
            aria-label={cellName(cell.label, cell.fullLabel)}
            aria-current={cell.current ? "date" : undefined}
            disabled={cell.disabled || disabled}
            tabIndex={i === tabStop ? 0 : -1}
            onFocus={() => setFocused(i)}
            onClick={() => !disabled && !cell.disabled && onSelect(i)}
            onKeyDown={(event) => {
              const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
              const forward = rtl ? "ArrowLeft" : "ArrowRight";
              const back = rtl ? "ArrowRight" : "ArrowLeft";
              if (event.key === forward) move(i + 1, event, 1);
              else if (event.key === back) move(i - 1, event, -1);
              else if (event.key === "ArrowDown") move(i + columns, event, columns);
              else if (event.key === "ArrowUp") move(i - columns, event, -columns);
              else if (event.key === "Home") move(0, event, 1);
              else if (event.key === "End") move(cells.length - 1, event, -1);
              else if (event.key === "PageUp" && canPrevious) {
                event.preventDefault();
                onPrevious();
                pendingFocus.current = i;
              } else if (event.key === "PageDown" && canNext) {
                event.preventDefault();
                onNext();
                pendingFocus.current = i;
              }
            }}
            className={cn(
              "relative h-10 rounded-full text-body-sm tabular-nums",
              "pressable hover:bg-accent hover:text-accent-foreground",
              "focus-ring",
              "data-current:font-semibold data-current:after:absolute data-current:after:bottom-1 data-current:after:inset-x-0 data-current:after:mx-auto data-current:after:h-0.5 data-current:after:w-3 data-current:after:rounded-full data-current:after:bg-foreground",
              // the picked period: the human's choice, as on the calendar
              "aria-pressed:bg-primary aria-pressed:font-semibold aria-pressed:text-primary-foreground aria-pressed:hover:bg-primary-hover aria-pressed:after:bg-primary-foreground",
              "disabled:pointer-events-none disabled:opacity-40",
            )}
          >
            {cell.label}
          </button>
        ))}
      </div>
    </div>
  );
}

// MonthValue, formatMonthValue and the validator live in lib/date-helpers.ts (server-safe) and are re-exported here.
export { formatMonthValue, type MonthValue } from "../lib/date-helpers.ts";

const toIndex = (v: MonthValue) => v.year * 12 + (v.month - 1);
const validMonth = toValidMonth;

export interface MonthPickerLabels {
  placeholder: string;
  /** Name of the popover. */
  panel: string;
  previous: string;
  next: string;
}

export const defaultMonthPickerLabels: MonthPickerLabels = {
  placeholder: "Pick a month",
  panel: "Choose a month",
  previous: "Previous year",
  next: "Next year",
};

export interface MonthPickerProps extends Omit<React.ComponentProps<"button">, "value" | "defaultValue" | "onChange"> {
  value?: MonthValue | null;
  defaultValue?: MonthValue | null;
  onValueChange?: (value: MonthValue) => void;
  minValue?: MonthValue;
  maxValue?: MonthValue;
  /** Default: the nearest LocaleProvider. */
  locale?: string;
  /** "popover" (default): a trigger button. "inline": the grid alone. */
  variant?: "popover" | "inline";
  placeholder?: string;
  /** Hidden input with "YYYY-MM", for native forms. */
  name?: string;
  /** Replace the calendar glyph on the trigger (any source: svg, icon font in a data-icon span, img). */
  icon?: React.ReactNode;
  /** Every string, for translation. placeholder wins over labels.placeholder. */
  labels?: Partial<MonthPickerLabels>;
}

/** Picks a month: billing periods, report months, card expiry. Names come from the locale. */
export function MonthPicker({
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
}: MonthPickerProps) {
  const ctx = useLocale(locale);
  const labels = { ...defaultMonthPickerLabels, ...labelsProp };
  const placeholder = placeholderProp ?? labels.placeholder;
  const field = useFieldControl(props);
  // An invalid month (NaN year, month 13) is read as empty: the picker renders, never throws.
  const value = validMonth(valueProp);
  const defaultValue = validMonth(defaultProp);
  const minValue = validMonth(minProp) ?? undefined;
  const maxValue = validMonth(maxProp) ?? undefined;
  const [internal, setInternal] = React.useState<MonthValue | null>(defaultValue ?? null);
  const current = value !== undefined ? value : internal;
  // A form reset brings an uncontrolled picker back to defaultValue, as native inputs do.
  const resetRef = useFormReset(() => {
    if (value === undefined) setInternal(defaultValue ?? null);
  });
  // The clock only after hydration: the server's "this month" is the build's.
  const now = useHydratedNow();
  const today = now === null ? null : new Date(now);
  const [pickedYear, setYear] = React.useState<number | null>(current?.year ?? null);
  const year = pickedYear ?? today?.getFullYear() ?? new Date(0).getUTCFullYear();
  const [openState, setOpen] = React.useState(false);
  // Disabled while open (a form that starts sending): close, so nothing can still be picked.
  if (disabled && openState) setOpen(false);
  const open = !disabled && openState;
  const short = getMonthNames(ctx.locale, "short");
  const longFmt = new Intl.DateTimeFormat(ctx.locale, { month: "long", year: "numeric" });
  const yearFmt = new Intl.DateTimeFormat(ctx.locale, { year: "numeric" });
  // monthDate, not the constructor: years 1–99 are those years, not 1901–1999.
  const label = (v: MonthValue) => longFmt.format(monthDate(v));

  const select = (v: MonthValue) => {
    if (disabled) return;
    if (value === undefined) setInternal(v);
    onValueChange?.(v);
    setOpen(false);
  };

  const grid = (
    <PeriodGrid
      title={yearFmt.format(localDate(year, 0, 1))}
      previousLabel={labels.previous}
      nextLabel={labels.next}
      canPrevious={!minValue || year > minValue.year}
      canNext={!maxValue || year < maxValue.year}
      onPrevious={() => setYear(year - 1)}
      onNext={() => setYear(year + 1)}
      autoFocus={variant === "popover"}
      disabled={!!disabled}
      onSelect={(i) => select({ year, month: i + 1 })}
      cells={short.map((name, i) => {
        const v = { year, month: i + 1 };
        return {
          key: `${year}-${i}`,
          label: name,
          fullLabel: label(v),
          selected: !!current && toIndex(current) === toIndex(v),
          current: today !== null && today.getFullYear() === year && today.getMonth() === i,
          disabled: (minValue && toIndex(v) < toIndex(minValue)) || (maxValue && toIndex(v) > toIndex(maxValue)),
        };
      })}
    />
  );
  // Always rendered: it also anchors the form reset, with or without a name (unnamed, it sends nothing). "YYYY-MM", year padded ("0999-03").
  const hidden = <input ref={resetRef} type="hidden" name={name || undefined} value={monthValueString(current)} disabled={disabled} />;

  if (variant === "inline") {
    return (
      <div data-slot="month-picker" className={cn("w-fit rounded-2xl border border-border bg-card", className)}>
        {grid}
        {hidden}
      </div>
    );
  }
  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        if (next) setYear(current?.year ?? today?.getFullYear() ?? null);
        setOpen(next);
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          data-slot="month-picker"
          data-placeholder={!current || undefined}
          aria-haspopup="dialog"
          disabled={disabled}
          className={cn(controlClasses, "flex h-9 items-center gap-2 px-3 text-start read-only:bg-card read-only:shadow-xs data-placeholder:text-muted-foreground data-[state=open]:border-foreground [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 [&_[data-icon]:not([class*='size-'])]:size-4", className)}
          {...props}
          {...field}
        >
          <span aria-hidden className="flex shrink-0 text-muted-foreground">{icon ?? <CalendarIcon className="size-4" />}</span>
          <span className="truncate">{current ? label(current) : placeholder}</span>
        </button>
      </PopoverTrigger>
      {hidden}
      <PopoverContent dir={ctx.dir} data-slot="month-picker-content" aria-label={labels.panel} align="start" className="w-auto p-0" onOpenAutoFocus={(e) => e.preventDefault()}>
        {grid}
      </PopoverContent>
    </Popover>
  );
}


