"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { useFormReset } from "../lib/form-reset.ts";
import { toValidTime, type HourCycle } from "../lib/format.ts";
import { CheckIcon, ClockIcon } from "../lib/icons.tsx";
import { TimeField, type TimeValue } from "./date-field.tsx";
import { useLocale } from "./locale-provider.tsx";
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from "./popover.tsx";

const toMinutes = (t: TimeValue) => t.hour * 60 + t.minute;
const fromMinutes = (m: number): TimeValue => ({ hour: Math.floor(m / 60) % 24, minute: m % 60 });

/** Formats a TimeValue in the locale: "1:30 PM" (en-US), "13:30" (es-ES). */
export function formatTimeValue(time: TimeValue, locale = "en", hourCycle?: HourCycle): string {
  if (!toValidTime(time)) return "";
  return new Intl.DateTimeFormat(locale, {
    hour: "numeric",
    minute: "2-digit",
    ...(hourCycle ? { hourCycle } : {}),
  }).format(new Date(2026, 0, 1, time.hour, time.minute));
}

export interface TimePickerLabels {
  /** Name of the list of times. */
  times: string;
  /** The list button at the end of the typed field. */
  chooseFromList: string;
  /** Name of the popover. */
  chooseTime: string;
}

export const defaultTimePickerLabels: TimePickerLabels = {
  times: "Times",
  chooseFromList: "Choose from list",
  chooseTime: "Choose a time",
};

export interface TimeListProps extends Omit<React.ComponentProps<"div">, "onSelect"> {
  value: TimeValue | null;
  onSelect: (value: TimeValue) => void;
  /** Minutes between suggestions. Default 30. */
  step?: number;
  minTime?: TimeValue;
  maxTime?: TimeValue;
  locale?: string;
  hourCycle?: HourCycle;
  /** Strings, for translation (uses `times`). An aria-label prop wins. */
  labels?: Partial<TimePickerLabels>;
}

/** A listbox of times at a fixed step, for picking with the pointer or arrows. */
export function TimeList({ value, onSelect, step = 30, minTime, maxTime, locale, hourCycle, labels, className, ...props }: TimeListProps) {
  const ctx = useLocale(locale);
  const cycle = hourCycle ?? ctx.hourCycle;
  const lo = minTime ? toMinutes(minTime) : 0;
  const hi = maxTime ? toMinutes(maxTime) : 24 * 60 - 1;
  const options: number[] = [];
  for (let m = Math.ceil(lo / step) * step; m <= hi; m += step) options.push(m);
  const selected = value ? toMinutes(value) : null;
  const nearest = selected ?? toMinutes({ hour: new Date().getHours(), minute: new Date().getMinutes() });
  const activeIndex = Math.max(0, options.findIndex((m) => m >= nearest));
  const [focused, setFocused] = React.useState(activeIndex);
  const refs = React.useRef<(HTMLDivElement | null)[]>([]);

  React.useEffect(() => {
    refs.current[activeIndex]?.scrollIntoView({ block: "center" });
    refs.current[activeIndex]?.focus();
  }, [activeIndex]);

  const move = (index: number) => {
    const i = Math.max(0, Math.min(options.length - 1, index));
    setFocused(i);
    refs.current[i]?.focus();
  };

  return (
    <div
      data-slot="time-list"
      role="listbox"
      aria-label={labels?.times ?? defaultTimePickerLabels.times}
      className={cn("grid max-h-64 gap-0.5 overflow-y-auto overscroll-contain p-1.5", className)}
      onKeyDown={(event) => {
        const keys: Record<string, number> = { ArrowDown: 1, ArrowUp: -1, PageDown: 4, PageUp: -4 };
        if (event.key in keys) {
          event.preventDefault();
          move(focused + keys[event.key]!);
        } else if (event.key === "Home" || event.key === "End") {
          event.preventDefault();
          move(event.key === "Home" ? 0 : options.length - 1);
        }
      }}
      {...props}
    >
      {options.map((m, i) => {
        const isSelected = m === selected;
        return (
          <div
            key={m}
            ref={(el) => {
              refs.current[i] = el;
            }}
            role="option"
            aria-selected={isSelected}
            tabIndex={i === focused ? 0 : -1}
            data-slot="time-list-option"
            onFocus={() => setFocused(i)}
            onClick={() => onSelect(fromMinutes(m))}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                onSelect(fromMinutes(m));
              }
            }}
            className={cn(
              "relative flex h-8 shrink-0 cursor-default items-center rounded-md ps-2.5 pe-8 text-body-sm tabular-nums outline-none select-none",
              "transition-colors motion-hover hover:bg-accent hover:text-accent-foreground",
              "focus-visible:bg-accent focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-ring",
              // the picked time: the pink selected fill
              "aria-selected:bg-highlight aria-selected:font-semibold aria-selected:text-highlight-foreground",
            )}
          >
            {formatTimeValue(fromMinutes(m), ctx.locale, cycle)}
            {isSelected && <CheckIcon aria-hidden className="absolute end-2.5 size-4" />}
          </div>
        );
      })}
    </div>
  );
}

export interface TimePickerProps extends Omit<React.ComponentProps<"div">, "defaultValue" | "onChange"> {
  value?: TimeValue | null;
  defaultValue?: TimeValue | null;
  onValueChange?: (value: TimeValue | null) => void;
  /** Minutes between suggestions in the list. Default 30. Typing accepts any minute. */
  step?: number;
  minTime?: TimeValue;
  maxTime?: TimeValue;
  /** Default: the nearest LocaleProvider. */
  locale?: string;
  /** 12 or 24-hour; default from the locale. */
  hourCycle?: HourCycle;
  /** Hide the suggestions button: a typed field only. */
  list?: boolean;
  name?: string;
  disabled?: boolean;
  size?: "sm" | "md" | "lg";
  /** Replace the clock glyph on the list button (any source: svg, icon font in a data-icon span, img). */
  icon?: React.ReactNode;
  /** Every string, for translation: list button, popover and list names. Defaults in defaultTimePickerLabels. */
  labels?: Partial<TimePickerLabels>;
}

/**
 * A time of day: typed in hour and minute segments (with AM/PM where the
 * locale uses 12-hour time), or picked from a list of suggestions.
 */
export function TimePicker({
  value: valueProp,
  defaultValue: defaultProp,
  onValueChange,
  step = 30,
  minTime: minProp,
  maxTime: maxProp,
  locale,
  hourCycle,
  list = true,
  name,
  disabled,
  size,
  icon,
  labels,
  className,
  ...props
}: TimePickerProps) {
  const l: TimePickerLabels = { ...defaultTimePickerLabels, ...labels };
  const ctx = useLocale(locale);
  // A time with NaN or out-of-range parts is read as empty: the picker renders, never throws.
  const value = toValidTime(valueProp);
  const defaultValue = toValidTime(defaultProp);
  const minTime = toValidTime(minProp) ?? undefined;
  const maxTime = toValidTime(maxProp) ?? undefined;
  const [internal, setInternal] = React.useState<TimeValue | null>(defaultValue ?? null);
  const time = value !== undefined ? value : internal;
  // A form reset brings an uncontrolled time picker back to defaultValue, as native inputs do.
  const resetRef = useFormReset(() => {
    if (value === undefined) setInternal(defaultValue ?? null);
  });
  const set = (next: TimeValue | null) => {
    if (value === undefined) setInternal(next);
    onValueChange?.(next);
  };
  const [open, setOpen] = React.useState(false);
  const outOfRange = !!time && ((minTime && toMinutes(time) < toMinutes(minTime)) || (maxTime && toMinutes(time) > toMinutes(maxTime)));

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverAnchor asChild>
        <div ref={resetRef} data-slot="time-picker" className={cn("w-full", className)}>
          <TimeField
            value={time}
            onValueChange={set}
            locale={ctx.locale}
            hourCycle={hourCycle}
            name={name}
            disabled={disabled}
            size={size}
            aria-invalid={outOfRange || undefined}
            trailing={
              list ? (
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    data-slot="time-picker-button"
                    aria-label={l.chooseFromList}
                    aria-haspopup="dialog"
                    disabled={disabled}
                    className="-me-1.5 grid size-7 shrink-0 place-content-center rounded-full text-muted-foreground pressable hover:bg-accent hover:text-accent-foreground focus-ring disabled:pointer-events-none [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 [&_[data-icon]:not([class*='size-'])]:size-4"
                  >
                    {icon ?? <ClockIcon aria-hidden />}
                  </button>
                </PopoverTrigger>
              ) : null
            }
            {...props}
          />
        </div>
      </PopoverAnchor>
      <PopoverContent dir={ctx.dir}
        data-slot="time-picker-content"
        aria-label={l.chooseTime}
        align="end"
        className="w-40 p-0"
        onOpenAutoFocus={(event) => event.preventDefault()}
      >
        <TimeList
          value={time}
          step={step}
          minTime={minTime}
          maxTime={maxTime}
          locale={ctx.locale}
          hourCycle={hourCycle}
          labels={l}
          onSelect={(t) => {
            set(t);
            setOpen(false);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}
