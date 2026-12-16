"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { omit } from "../lib/omit.ts";
import { useFormReset } from "../lib/form-reset.ts";
import {
  getDateFieldOrder,
  getFieldName,
  getSeparators,
  fromZonedWallTime,
  hiddenDateValue,
  isValidDate,
  toValidDate,
  toValidTime,
  toZonedWallTime,
  type DateSegmentType,
  type HourCycle,
} from "../lib/format.ts";
import { useFieldControl, useLabelledBy } from "./field.tsx";
import { useLocale } from "./locale-provider.tsx";
import { useHydrated } from "./relative-time.tsx";

/** A time of day without a date. */
export interface TimeValue {
  /** 0–23. */
  hour: number;
  minute: number;
}

type Segments = Partial<Record<DateSegmentType, number>>;

const PLACEHOLDERS: Record<string, Partial<Record<DateSegmentType, string>>> = {
  en: { year: "yyyy", month: "mm", day: "dd" },
  es: { year: "aaaa", month: "mm", day: "dd" },
  pt: { year: "aaaa", month: "mm", day: "dd" },
  it: { year: "aaaa", month: "mm", day: "gg" },
  fr: { year: "aaaa", month: "mm", day: "jj" },
  de: { year: "JJJJ", month: "MM", day: "TT" },
  nl: { year: "jjjj", month: "mm", day: "dd" },
};

function placeholderFor(type: DateSegmentType, locale: string) {
  const language = locale.split("-")[0] ?? "en";
  const table = PLACEHOLDERS[language];
  if (table?.[type]) return table[type]!;
  if (type === "year") return "––––";
  return "––";
}

function daysInMonth(year: number | undefined, month: number | undefined) {
  if (!month) return 31;
  return new Date(year ?? 2024, month, 0).getDate();
}

function bounds(type: DateSegmentType, segments: Segments, cycle: HourCycle): [number, number] {
  switch (type) {
    case "year":
      return [1, 9999];
    case "month":
      return [1, 12];
    case "day":
      return [1, daysInMonth(segments.year, segments.month)];
    case "hour":
      return cycle === "h12" ? [1, 12] : [0, 23];
    case "minute":
      return [0, 59];
    case "dayPeriod":
      return [0, 1];
  }
}

function maxDigits(type: DateSegmentType) {
  return type === "year" ? 4 : 2;
}

interface SegmentedInputProps extends Omit<React.ComponentProps<"div">, "onChange" | "defaultValue"> {
  granularity: "day" | "minute" | "time";
  segments: Segments;
  onSegmentsChange: (segments: Segments) => void;
  locale?: string;
  hourCycle?: HourCycle;
  disabled?: boolean;
  readOnly?: boolean;
  invalid?: boolean;
  size?: "sm" | "md" | "lg";
  /** Rendered after the segments, inside the box (a picker button). */
  trailing?: React.ReactNode;
  /** Slot name for the root. */
  slot?: string;
}

const sizes = { sm: "h-8 text-body-sm", md: "h-9 text-body-sm", lg: "h-11 text-body" } as const;

function SegmentedInput({
  granularity,
  segments,
  onSegmentsChange,
  locale: localeProp,
  hourCycle: cycleProp,
  disabled,
  readOnly,
  invalid,
  size = "md",
  trailing,
  slot = "date-field",
  className,
  ...props
}: SegmentedInputProps) {
  const ctx = useLocale(localeProp);
  const cycle = cycleProp ?? ctx.hourCycle;
  // Outside a Field (or behind a FieldBoundary) the control's own id and description still apply.
  const field = { id: props.id, "aria-describedby": props["aria-describedby"], ...useFieldControl(props) };
  const ariaInvalid = props["aria-invalid"];
  // id, description and invalid state are placed from `field`, so they never reach the wrapper raw.
  const rest = omit(props, ["id", "aria-describedby", "aria-invalid"]);
  const isInvalid = !!invalid || (field["aria-invalid"] ?? ariaInvalid) === true || (field["aria-invalid"] ?? ariaInvalid) === "true";
  const labelId = useLabelledBy(field.id, !props["aria-label"] && !props["aria-labelledby"]);
  const order = React.useMemo(() => getDateFieldOrder(ctx.locale, granularity, cycle), [ctx.locale, granularity, cycle]);
  const digits = getSeparators(ctx.locale).digits;
  const local = (text: string) => text.replace(/\d/g, (d) => digits[Number(d)] ?? d);
  const periods = React.useMemo(() => {
    const dtf = new Intl.DateTimeFormat(ctx.locale, { hour: "numeric", hourCycle: "h12" });
    const pick = (h: number) => dtf.formatToParts(new Date(2026, 0, 1, h)).find((p) => p.type === "dayPeriod")?.value ?? (h < 12 ? "AM" : "PM");
    return [pick(9), pick(15)] as const;
  }, [ctx.locale]);
  const monthNames = React.useMemo(() => {
    const dtf = new Intl.DateTimeFormat(ctx.locale, { month: "long" });
    return Array.from({ length: 12 }, (_, m) => dtf.format(new Date(2026, m, 1)));
  }, [ctx.locale]);

  const refs = React.useRef<(HTMLSpanElement | null)[]>([]);
  const buffer = React.useRef("");
  const types = order.filter((s) => s.type !== "literal").map((s) => s.type as DateSegmentType);
  const inert = disabled || readOnly;

  const focusSegment = (index: number) => {
    const target = refs.current[Math.max(0, Math.min(types.length - 1, index))];
    target?.focus();
  };

  const set = (type: DateSegmentType, value: number | undefined) => {
    const next = { ...segments, [type]: value };
    if (value === undefined) delete next[type];
    // Keep the day valid when month or year change.
    if ((type === "month" || type === "year") && next.day !== undefined) next.day = Math.min(next.day, daysInMonth(next.year, next.month));
    onSegmentsChange(next);
  };

  const onKey = (event: React.KeyboardEvent<HTMLSpanElement>, type: DateSegmentType, index: number) => {
    if (inert) return;
    const [min, max] = bounds(type, segments, cycle);
    const current = segments[type];
    const rtl = ctx.dir === "rtl";
    const key = event.key;
    const step = (delta: number) => {
      event.preventDefault();
      buffer.current = "";
      if (current === undefined) {
        const now = new Date();
        const seed: Record<DateSegmentType, number> = {
          year: now.getFullYear(),
          month: now.getMonth() + 1,
          day: now.getDate(),
          hour: cycle === "h12" ? now.getHours() % 12 || 12 : now.getHours(),
          minute: now.getMinutes(),
          dayPeriod: now.getHours() < 12 ? 0 : 1,
        };
        set(type, seed[type]);
        return;
      }
      const span = max - min + 1;
      const next = type === "year" ? Math.min(max, Math.max(min, current + delta)) : ((current - min + delta + span * 10) % span) + min;
      set(type, next);
    };
    if (key === "ArrowUp") return step(1);
    if (key === "ArrowDown") return step(-1);
    if (key === "PageUp") return step(type === "year" ? 5 : type === "minute" ? 15 : 2);
    if (key === "PageDown") return step(type === "year" ? -5 : type === "minute" ? -15 : -2);
    if (key === "Home" || key === "End") {
      event.preventDefault();
      buffer.current = "";
      return set(type, key === "Home" ? min : max);
    }
    if (key === (rtl ? "ArrowLeft" : "ArrowRight")) {
      event.preventDefault();
      buffer.current = "";
      return focusSegment(index + 1);
    }
    if (key === (rtl ? "ArrowRight" : "ArrowLeft")) {
      event.preventDefault();
      buffer.current = "";
      return focusSegment(index - 1);
    }
    if (key === "Backspace" || key === "Delete") {
      event.preventDefault();
      if (current === undefined) {
        buffer.current = "";
        if (key === "Backspace") focusSegment(index - 1);
        return;
      }
      const text = buffer.current || String(current);
      const shorter = type === "dayPeriod" ? "" : text.slice(0, -1);
      buffer.current = shorter;
      return set(type, shorter ? Number(shorter) : undefined);
    }
    if (type === "dayPeriod") {
      const lower = key.toLowerCase();
      const am = periods[0].toLowerCase();
      const pm = periods[1].toLowerCase();
      if (lower.length === 1 && (lower === "a" || am.startsWith(lower))) {
        event.preventDefault();
        set(type, 0);
        return focusSegment(index + 1);
      }
      if (lower.length === 1 && (lower === "p" || pm.startsWith(lower))) {
        event.preventDefault();
        set(type, 1);
        return focusSegment(index + 1);
      }
      if (key.length === 1 && !event.metaKey && !event.ctrlKey) event.preventDefault();
      return;
    }
    const digit = /^\d$/.test(key) ? key : /^[\u0660-\u0669\u06f0-\u06f9]$/.test(key) ? String(key.charCodeAt(0) % 16) : null;
    if (digit !== null) {
      event.preventDefault();
      let text = buffer.current + digit;
      if (Number(text) > max) text = digit;
      buffer.current = text;
      const n = Number(text);
      const complete = text.length >= maxDigits(type) || n * 10 > max;
      if (complete) {
        buffer.current = "";
        set(type, type !== "year" && n < min ? min : n);
        focusSegment(index + 1);
      } else {
        set(type, type === "year" ? n : n);
      }
      return;
    }
    if (key.length === 1 && !event.metaKey && !event.ctrlKey && !event.altKey) {
      event.preventDefault();
      // Typing the separator moves on, as people do with "12/".
      const literal = order.find((s) => s.type === "literal")?.value.trim();
      if (literal && literal.includes(key) && buffer.current) {
        buffer.current = "";
        focusSegment(index + 1);
      }
    }
  };

  const display = (type: DateSegmentType): { text: string; filled: boolean; valueText: string } => {
    const v = segments[type];
    if (v === undefined) return { text: placeholderFor(type, ctx.locale), filled: false, valueText: "Empty" };
    if (type === "dayPeriod") return { text: periods[v] ?? "", filled: true, valueText: periods[v] ?? "" };
    const pad = type === "year" || (type === "hour" && cycle === "h12") ? 0 : 2;
    const text = local(String(v).padStart(pad, "0"));
    const valueText = type === "month" ? `${v} – ${monthNames[v - 1]}` : String(v);
    return { text, filled: true, valueText };
  };

  let segmentIndex = -1;
  return (
    <div
      data-slot={slot}
      role="group"
      aria-labelledby={labelId}
      aria-describedby={field["aria-describedby"]}
      aria-disabled={disabled || undefined}
      data-invalid={isInvalid ? "" : undefined}
      dir={ctx.dir}
      lang={ctx.locale}
      className={cn(
        "inline-flex w-full min-w-0 items-center gap-1 rounded-lg border border-input bg-card px-2.5 text-foreground tabular-nums shadow-xs",
        "transition-[border-color,box-shadow] motion-hover hover:border-foreground",
        // the group carries the focus ring; the focused segment fills pink
        "has-focus-visible:border-ring has-focus-visible:outline-2 has-focus-visible:outline-solid has-focus-visible:outline-offset-2 has-focus-visible:outline-ring",
        "data-invalid:border-destructive data-invalid:has-focus-visible:outline-destructive aria-disabled:cursor-not-allowed aria-disabled:opacity-50",
        sizes[size],
        className,
      )}
      {...rest}
    >
      <span className="flex min-w-0 flex-1 items-center">
        {order.map((part, i) => {
          if (part.type === "literal") {
            return (
              <span key={`l${i}`} aria-hidden="true" className="px-px whitespace-pre text-muted-foreground">
                {part.value}
              </span>
            );
          }
          const type = part.type;
          const index = ++segmentIndex;
          const [min, max] = bounds(type, segments, cycle);
          const d = display(type);
          return (
            <span
              key={type}
              ref={(el) => {
                refs.current[index] = el;
              }}
              id={index === 0 ? field.id : undefined}
              data-slot={`${slot}-segment`}
              data-type={type}
              data-placeholder={!d.filled || undefined}
              role="spinbutton"
              tabIndex={disabled ? undefined : 0}
              contentEditable={!inert}
              suppressContentEditableWarning
              spellCheck={false}
              inputMode={type === "dayPeriod" ? "text" : "numeric"}
              enterKeyHint="next"
              aria-label={getFieldName(type, ctx.locale)}
              aria-valuemin={min}
              aria-valuemax={max}
              aria-valuenow={segments[type]}
              aria-valuetext={d.valueText}
              // A group can't be invalid in ARIA; each segment can, so the state is read on whichever one has focus.
              aria-invalid={isInvalid || undefined}
              aria-readonly={readOnly || undefined}
              aria-disabled={disabled || undefined}
              onKeyDown={(event) => onKey(event, type, index)}
              onBeforeInput={(event) => {
                // Mobile keyboards send input events, not key presses.
                event.preventDefault();
                const data = (event.nativeEvent as InputEvent).data;
                if (data) for (const ch of data) onKey({ key: ch, preventDefault() {}, metaKey: false, ctrlKey: false, altKey: false } as unknown as React.KeyboardEvent<HTMLSpanElement>, type, index);
              }}
              onPaste={(event) => event.preventDefault()}
              onFocus={() => {
                buffer.current = "";
              }}
              onBlur={() => {
                buffer.current = "";
              }}
              className={cn(
                "rounded-xs px-0.5 text-center whitespace-nowrap caret-transparent outline-none",
                "transition-colors motion-hover hover:bg-accent",
                "data-placeholder:text-muted-foreground",
                "focus:bg-highlight focus:text-highlight-foreground",
                type === "year" ? "min-w-[4ch]" : "min-w-[2ch]",
              )}
            >
              {d.text}
            </span>
          );
        })}
      </span>
      {trailing}
    </div>
  );
}

function segmentsFromDate(date: Date | null | undefined, granularity: "day" | "minute", cycle: HourCycle): Segments {
  if (!date || !isValidDate(date)) return {};
  const s: Segments = { year: date.getFullYear(), month: date.getMonth() + 1, day: date.getDate() };
  if (granularity === "minute") Object.assign(s, segmentsFromTime({ hour: date.getHours(), minute: date.getMinutes() }, cycle));
  return s;
}

function segmentsFromTime(time: TimeValue | null | undefined, cycle: HourCycle): Segments {
  if (!time) return {};
  if (cycle === "h12") return { hour: time.hour % 12 || 12, minute: time.minute, dayPeriod: time.hour < 12 ? 0 : 1 };
  return { hour: time.hour, minute: time.minute };
}

function timeFromSegments(s: Segments, cycle: HourCycle): TimeValue | null {
  if (s.hour === undefined || s.minute === undefined) return null;
  if (cycle === "h12") {
    if (s.dayPeriod === undefined) return null;
    return { hour: (s.hour % 12) + (s.dayPeriod === 1 ? 12 : 0), minute: s.minute };
  }
  return { hour: s.hour, minute: s.minute };
}

function useSyncedSegments<T>(
  value: T | null | undefined,
  defaultValue: T | null | undefined,
  toSegments: (v: T | null | undefined) => Segments,
  same: (a: T | null | undefined, b: T | null | undefined) => boolean,
) {
  const [segments, setSegments] = React.useState<Segments>(() => toSegments(value !== undefined ? value : defaultValue));
  // The last value typed or received: a new controlled value that differs resets the segments.
  const [last, setLast] = React.useState<T | null | undefined>(value !== undefined ? value : defaultValue);
  if (value !== undefined && !same(value, last)) {
    setLast(value);
    setSegments(toSegments(value));
  }
  // A form reset brings an uncontrolled field back to defaultValue, as native inputs do.
  const resetRef = useFormReset(() => {
    if (value !== undefined) return;
    setLast(defaultValue);
    setSegments(toSegments(defaultValue));
  });
  return [segments, setSegments, last, setLast, resetRef] as const;
}

// Both compare with Object.is, so two invalid values (NaN) count as the same and never loop a render.
const sameDate = (a: Date | null | undefined, b: Date | null | undefined) => Object.is(a?.getTime() ?? null, b?.getTime() ?? null);
const sameTime = (a: TimeValue | null | undefined, b: TimeValue | null | undefined) =>
  Object.is(a ? a.hour * 60 + a.minute : null, b ? b.hour * 60 + b.minute : null);

export interface DateFieldProps
  extends Omit<React.ComponentProps<"div">, "defaultValue" | "onChange"> {
  value?: Date | null;
  defaultValue?: Date | null;
  /** Called with a Date once every segment is filled (and with null when one is cleared). */
  onValueChange?: (value: Date | null) => void;
  /** "day" for a date, "minute" for a date and time. Default "day". */
  granularity?: "day" | "minute";
  /** Earliest and latest valid dates; outside them the field is marked invalid. */
  minValue?: Date;
  maxValue?: Date;
  /** Default: the nearest LocaleProvider. */
  locale?: string;
  hourCycle?: HourCycle;
  disabled?: boolean;
  readOnly?: boolean;
  size?: "sm" | "md" | "lg";
  /**
   * Hidden input for native forms: the local calendar date "2026-12-15" at day
   * granularity, the ISO instant (UTC) at minute granularity. Not sent when disabled.
   */
  name?: string;
  /** Content at the end of the box, e.g. a calendar button. */
  trailing?: React.ReactNode;
  /**
   * At minute granularity, the IANA zone the segments show and edit
   * ("America/New_York"): typing 10:30 means 10:30 there, whatever the
   * device's zone. Default: the provider's zone, or the device's. Without
   * one (and always at day granularity) a value is only shown after
   * hydration, since the server's zone may give another day or hour.
   */
  timeZone?: string;
}

/**
 * A typed date, one segment per part, in the locale's order:
 * MM/DD/YYYY in en-US, DD/MM/YYYY in es-ES, YYYY/MM/DD in ja-JP.
 * Each segment is a spinbutton: type digits or use the arrow keys.
 */
export function DateField({
  value: valueProp,
  defaultValue: defaultProp,
  onValueChange,
  granularity = "day",
  minValue: minProp,
  maxValue: maxProp,
  locale,
  hourCycle,
  name,
  timeZone,
  ...props
}: DateFieldProps) {
  const ctx = useLocale(locale);
  const cycle = hourCycle ?? ctx.hourCycle;
  // An invalid Date (or NaN) renders as empty rather than throwing or looping.
  const value = toValidDate(valueProp);
  const defaultValue = toValidDate(defaultProp);
  const minValue = toValidDate(minProp) ?? undefined;
  const maxValue = toValidDate(maxProp) ?? undefined;
  // A day is a local calendar date (local midnight), so only a time of day is read in a zone.
  const zone = granularity === "minute" ? timeZone ?? ctx.timeZone : undefined;
  const [segments, setSegments, last, setLast, resetRef] = useSyncedSegments<Date>(
    value,
    defaultValue,
    (v) => segmentsFromDate(v ? toZonedWallTime(v, zone) : v, granularity, cycle),
    sameDate,
  );
  const current = value !== undefined ? value : last;
  // Without a fixed zone the segments come from the runtime's zone, which may differ between server and browser.
  const hydrated = useHydrated();
  const settled = hydrated || zone !== undefined;
  const outOfRange = !!current && ((minValue && current < minValue) || (maxValue && current > maxValue));

  return (
    <>
      <SegmentedInput
        granularity={granularity}
        segments={settled ? segments : {}}
        locale={ctx.locale}
        hourCycle={cycle}
        invalid={!!outOfRange}
        onSegmentsChange={(next) => {
          setSegments(next);
          const { year, month, day } = next;
          let date: Date | null = null;
          if (year !== undefined && month !== undefined && day !== undefined && year >= 1000 && month >= 1 && day >= 1) {
            if (granularity === "minute") {
              const t = timeFromSegments(next, cycle);
              if (t) date = fromZonedWallTime(new Date(year, month - 1, day, t.hour, t.minute), zone);
            } else date = fromZonedWallTime(new Date(year, month - 1, day), zone);
          }
          if (!sameDate(date, last)) {
            setLast(date);
            onValueChange?.(date);
          }
        }}
        {...props}
      />
      {name && (
        <input
          ref={resetRef}
          type="hidden"
          name={name}
          value={settled ? hiddenDateValue(current, granularity) : ""}
          disabled={props.disabled}
        />
      )}
    </>
  );
}

export interface TimeFieldProps extends Omit<React.ComponentProps<"div">, "defaultValue" | "onChange"> {
  value?: TimeValue | null;
  defaultValue?: TimeValue | null;
  onValueChange?: (value: TimeValue | null) => void;
  /** Default: the nearest LocaleProvider. */
  locale?: string;
  /** 12 or 24-hour; default from the locale (en-US 12 h, es-ES 24 h). */
  hourCycle?: HourCycle;
  disabled?: boolean;
  readOnly?: boolean;
  size?: "sm" | "md" | "lg";
  /** Hidden input with "HH:mm", for native forms. */
  name?: string;
  trailing?: React.ReactNode;
}

/** A typed time of day in segments: hour, minute and, in 12-hour locales, AM/PM. */
export function TimeField({ value: valueProp, defaultValue: defaultProp, onValueChange, locale, hourCycle, name, ...props }: TimeFieldProps) {
  const ctx = useLocale(locale);
  const value = toValidTime(valueProp);
  const defaultValue = toValidTime(defaultProp);
  const cycle = hourCycle ?? ctx.hourCycle;
  const [segments, setSegments, last, setLast, resetRef] = useSyncedSegments<TimeValue>(value, defaultValue, (v) => segmentsFromTime(v, cycle), sameTime);
  const current = value !== undefined ? value : last;
  return (
    <>
      <SegmentedInput
        slot="time-field"
        granularity="time"
        segments={segments}
        locale={ctx.locale}
        hourCycle={cycle}
        onSegmentsChange={(next) => {
          setSegments(next);
          const t = timeFromSegments(next, cycle);
          if (!sameTime(t, last)) {
            setLast(t);
            onValueChange?.(t);
          }
        }}
        {...props}
      />
      {name && (
        <input
          ref={resetRef}
          type="hidden"
          name={name}
          disabled={props.disabled}
          value={current ? `${String(current.hour).padStart(2, "0")}:${String(current.minute).padStart(2, "0")}` : ""}
        />
      )}
    </>
  );
}
