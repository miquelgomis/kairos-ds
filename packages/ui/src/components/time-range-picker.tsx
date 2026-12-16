"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { useFormReset } from "../lib/form-reset.ts";
import { formatList, formatUnit, type HourCycle } from "../lib/format.ts";
import { omit } from "../lib/omit.ts";
import { TimeField, type TimeValue } from "./date-field.tsx";
import { FieldBoundary, useFieldControl, useLabelledBy } from "./field.tsx";
import { useLocale } from "./locale-provider.tsx";

export interface TimeRange {
  start: TimeValue | null;
  end: TimeValue | null;
}

/** "8 h 30 min" in the locale, via Intl.DurationFormat where available. */
export function formatTimeSpan(minutes: number, locale = "en"): string {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  const DurationFormat = (Intl as unknown as { DurationFormat?: new (l: string, o: object) => { format(d: object): string } }).DurationFormat;
  if (DurationFormat) return new DurationFormat(locale, { style: "narrow" }).format({ hours, minutes: mins });
  const parts = [hours ? formatUnit(hours, "hour", locale, { display: "narrow" }) : "", mins || !hours ? formatUnit(mins, "minute", locale, { display: "narrow" }) : ""];
  return formatList(parts.filter(Boolean), locale, { type: "unit", style: "narrow" });
}

export interface TimeRangePickerProps extends Omit<React.ComponentProps<"div">, "defaultValue" | "onChange"> {
  value?: TimeRange;
  defaultValue?: TimeRange;
  onValueChange?: (value: TimeRange) => void;
  /** Allow an end before the start, read as the next day (a night shift). Default true. */
  allowOvernight?: boolean;
  /** Default: the nearest LocaleProvider. */
  locale?: string;
  hourCycle?: HourCycle;
  /** Show the length of the span. Default true. */
  showDuration?: boolean;
  startLabel?: string;
  endLabel?: string;
  /** Hidden inputs name.start / name.end as "HH:mm". */
  name?: string;
  disabled?: boolean;
  size?: "sm" | "md" | "lg";
  /** Every string, for translation: field names and the overnight note. startLabel and endLabel win. Defaults in defaultTimeRangePickerLabels. */
  labels?: Partial<TimeRangePickerLabels>;
}

export interface TimeRangePickerLabels {
  start: string;
  end: string;
  /** Read after the duration when the end is the next day (keep the leading separator). */
  nextDay: string;
}

export const defaultTimeRangePickerLabels: TimeRangePickerLabels = {
  start: "Start time",
  end: "End time",
  nextDay: ", ends the next day",
};

/**
 * A start and end time of day, typed in locale-aware segments, with the
 * span's length beside it. An end before the start is read as overnight.
 */
export function TimeRangePicker({
  value,
  defaultValue = { start: null, end: null },
  onValueChange,
  allowOvernight = true,
  locale,
  hourCycle,
  showDuration = true,
  startLabel: startLabelProp,
  endLabel: endLabelProp,
  labels,
  name,
  disabled,
  size = "md",
  className,
  ...props
}: TimeRangePickerProps) {
  const t: TimeRangePickerLabels = { ...defaultTimeRangePickerLabels, ...labels };
  const startLabel = startLabelProp ?? t.start;
  const endLabel = endLabelProp ?? t.end;
  const ctx = useLocale(locale);
  const [internal, setInternal] = React.useState<TimeRange>(defaultValue);
  const range = value ?? internal;
  // A form reset brings an uncontrolled picker back to defaultValue, as native inputs do.
  const resetRef = useFormReset(() => {
    if (value === undefined) setInternal(defaultValue);
  });
  const set = (next: TimeRange) => {
    if (value === undefined) setInternal(next);
    onValueChange?.(next);
  };
  const uid = React.useId();
  const field = useFieldControl(props);
  // id, description and invalid state are placed from `field`, so they never reach the wrapper raw.
  const rest = omit(props, ["id", "aria-describedby", "aria-invalid"]);
  const labelId = useLabelledBy(field.id, !props["aria-label"] && !props["aria-labelledby"]);

  const startMin = range.start ? range.start.hour * 60 + range.start.minute : null;
  const endMin = range.end ? range.end.hour * 60 + range.end.minute : null;
  const overnight = startMin !== null && endMin !== null && endMin <= startMin;
  const invalid = overnight && !allowOvernight;
  const span = startMin !== null && endMin !== null ? (endMin - startMin + (overnight ? 24 * 60 : 0)) : null;
  const inner = "h-auto w-auto flex-none border-0 bg-transparent px-0 shadow-none hover:border-transparent has-focus-visible:outline-0";
  const hhmm = (t: TimeValue | null) => (t ? `${String(t.hour).padStart(2, "0")}:${String(t.minute).padStart(2, "0")}` : "");

  return (
    <div
      data-slot="time-range-picker"
      role="group"
      aria-labelledby={labelId}
      aria-describedby={field["aria-describedby"]}
      data-overnight={overnight || undefined}
      data-invalid={invalid || field["aria-invalid"] ? "" : undefined}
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
      <TimeField
        // The Field's label targets the start time: clicking it focuses the first segment.
        id={field.id ?? `${uid}-start`}
        aria-label={startLabel}
        aria-invalid={field["aria-invalid"]}
        locale={ctx.locale}
        hourCycle={hourCycle}
        value={range.start}
        onValueChange={(start) => set({ ...range, start })}
        disabled={disabled}
        className={inner}
      />
      <span aria-hidden="true" className="text-muted-foreground">
        –
      </span>
      <TimeField
        id={`${uid}-end`}
        aria-label={endLabel}
        aria-invalid={invalid || field["aria-invalid"] || undefined}
        locale={ctx.locale}
        hourCycle={hourCycle}
        value={range.end}
        onValueChange={(end) => set({ ...range, end })}
        disabled={disabled}
        className={inner}
      />
      </FieldBoundary>
      <span className="flex-1" />
      {showDuration && span !== null && (
        <span data-slot="time-range-picker-duration" className="font-mono text-caption whitespace-nowrap text-muted-foreground tabular-nums">
          {formatTimeSpan(span, ctx.locale)}
          {overnight && allowOvernight && <span className="ms-1 text-foreground">+1</span>}
          <span className="sr-only">{overnight && allowOvernight ? t.nextDay : ""}</span>
        </span>
      )}
      {name && (
        <>
          <input ref={resetRef} type="hidden" name={`${name}.start`} value={hhmm(range.start)} disabled={disabled} />
          <input type="hidden" name={`${name}.end`} value={hhmm(range.end)} disabled={disabled} />
        </>
      )}
    </div>
  );
}
