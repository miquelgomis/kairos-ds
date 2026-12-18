"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { useFormReset } from "../lib/form-reset.ts";
import { MinusIcon, PlusIcon } from "../lib/icons.tsx";
import { parseNumberInput } from "../lib/format.ts";
import { useFieldControl } from "./field.tsx";
import { useLocale } from "./locale-provider.tsx";

export interface NumberFieldProps
  extends Omit<React.ComponentProps<"input">, "value" | "defaultValue" | "onChange" | "min" | "max" | "step" | "size" | "type"> {
  value?: number | null;
  defaultValue?: number | null;
  /** Called with the parsed, clamped and step-snapped number, or null when empty. */
  onValueChange?: (value: number | null) => void;
  min?: number;
  max?: number;
  /** Arrow keys and the buttons move by this much. Typed values snap to it on commit. Default 1. */
  step?: number;
  /** Typed values snap to `step` on commit. Set false to keep what was typed, rounded to the digits formatOptions shows; the arrows still move by step. Default true. */
  snapToStep?: boolean;
  /** Page Up/Down and Shift+Arrow move by this much. Default step × 10. */
  largeStep?: number;
  /** Intl number formatting: currency, percent, units, fraction digits. */
  formatOptions?: Intl.NumberFormatOptions;
  /** BCP 47 locale for formatting and parsing. Default: the nearest LocaleProvider. */
  locale?: string;
  /** Show the −/+ buttons. Default true. */
  stepper?: boolean;
  size?: "sm" | "md" | "lg";
  /** Class for the outer group (the input gets `className`). */
  groupClassName?: string;
  /** Accessible names of the buttons. */
  decrementLabel?: string;
  incrementLabel?: string;
  /** Every string, for translation: button names and the empty value. decrementLabel and incrementLabel win. Defaults in defaultNumberFieldLabels. */
  labels?: Partial<NumberFieldLabels>;
}

export interface NumberFieldLabels {
  decrement: string;
  increment: string;
  /** Read as the value while the field is empty. */
  empty: string;
}

export const defaultNumberFieldLabels: NumberFieldLabels = {
  decrement: "Decrease",
  increment: "Increase",
  empty: "Empty",
};

function decimalsOf(n: number) {
  const s = String(n);
  if (s.includes("e-")) return Number(s.split("e-")[1]);
  return s.split(".")[1]?.length ?? 0;
}


const sizes = { sm: "h-8", md: "h-9", lg: "h-11 text-body" } as const;

/**
 * A number with a stepper: type it, nudge it with the arrow keys, or hold a
 * button. Formatting comes from Intl, so currency, percent and units read
 * the way the locale expects, while the value stays a plain number.
 */
export function NumberField({
  value: valueProp,
  defaultValue = null,
  onValueChange,
  min = Number.NEGATIVE_INFINITY,
  max = Number.POSITIVE_INFINITY,
  step = 1,
  snapToStep = true,
  largeStep,
  formatOptions,
  locale: localeProp,
  stepper = true,
  size = "md",
  className,
  groupClassName,
  decrementLabel: decrementLabelProp,
  incrementLabel: incrementLabelProp,
  labels,
  disabled,
  readOnly,
  onBlur,
  onFocus,
  onKeyDown,
  name,
  ...props
}: NumberFieldProps) {
  const t: NumberFieldLabels = { ...defaultNumberFieldLabels, ...labels };
  const decrementLabel = decrementLabelProp ?? t.decrement;
  const incrementLabel = incrementLabelProp ?? t.increment;
  const field = useFieldControl(props);
  const locale = useLocale(localeProp).locale;
  const [internal, setInternal] = React.useState<number | null>(defaultValue);
  // NaN or Infinity is no number to show, announce or submit: the field reads as empty.
  const rawValue = valueProp !== undefined ? valueProp : internal;
  const value = typeof rawValue === "number" && Number.isFinite(rawValue) ? rawValue : null;
  const [draft, setDraft] = React.useState<string | null>(null);
  const percent = formatOptions?.style === "percent";
  const big = largeStep ?? step * 10;
  // A percent shows the ratio × 100, so its shown digits are two more decimals of the value.
  const precision = Math.max(decimalsOf(step), (formatOptions?.maximumFractionDigits ?? 0) + (percent ? 2 : 0), percent ? 2 : 0);

  const formatter = React.useMemo(() => new Intl.NumberFormat(locale, formatOptions), [locale, formatOptions]);
  const format = (n: number | null) => (n === null ? "" : formatter.format(n));

  const normalise = (n: number) => {
    const clamped = Math.min(max, Math.max(min, n));
    const base = Number.isFinite(min) ? min : 0;
    const snapped = snapToStep ? Math.round((clamped - base) / step) * step + base : clamped;
    const fixed = Number(Math.min(max, Math.max(min, snapped)).toFixed(precision));
    return Object.is(fixed, -0) ? 0 : fixed;
  };

  // A form reset brings an uncontrolled field back to defaultValue, as native inputs do, with or
  // without a name: the group is always there to find the form by.
  const resetRef = useFormReset(() => {
    if (valueProp === undefined) setInternal(defaultValue);
    setDraft(null);
  });

  const set = (next: number | null) => {
    const v = next === null ? null : normalise(next);
    if (valueProp === undefined) setInternal(v);
    if (v !== value) onValueChange?.(v);
    return v;
  };

  const commitDraft = () => {
    if (draft === null) return;
    set(parseNumberInput(draft, locale, percent));
    setDraft(null);
  };

  const nudge = (delta: number) => {
    const base = draft !== null ? parseNumberInput(draft, locale, percent) : value;
    setDraft(null);
    const start = base ?? (Number.isFinite(min) ? min : 0);
    set(base === null ? start : start + delta);
  };

  // Hold a stepper button to repeat, accelerating after a short delay.
  const repeat = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const stopRepeat = () => clearTimeout(repeat.current);
  React.useEffect(() => stopRepeat, []);
  const nudgeRef = React.useRef(nudge);
  React.useLayoutEffect(() => {
    nudgeRef.current = nudge;
  });
  const startRepeat = (delta: number) => {
    nudgeRef.current(delta);
    const tick = (delay: number) => {
      repeat.current = setTimeout(() => {
        nudgeRef.current(delta);
        tick(Math.max(40, delay * 0.85));
      }, delay);
    };
    tick(400);
  };

  const atMin = value !== null && value <= min;
  const atMax = value !== null && value >= max;
  const inert = disabled || readOnly;

  const stepButton = (direction: -1 | 1) => (
    <button
      type="button"
      tabIndex={-1}
      data-slot={direction < 0 ? "number-field-decrement" : "number-field-increment"}
      aria-label={direction < 0 ? decrementLabel : incrementLabel}
      aria-controls={field.id ?? props.id}
      disabled={inert || (direction < 0 ? atMin : atMax)}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.preventDefault();
        startRepeat(direction * step);
      }}
      onPointerUp={stopRepeat}
      onPointerLeave={stopRepeat}
      onPointerCancel={stopRepeat}
      onClick={(event) => {
        // Keyboard and assistive-tech activation (pointer presses are handled above).
        if (event.detail === 0) nudge(direction * step);
      }}
      className={cn(
        "m-1 grid aspect-square shrink-0 place-content-center rounded-full text-foreground",
        "pressable hover:bg-accent hover:text-accent-foreground",
        "disabled:pointer-events-none disabled:text-muted-foreground disabled:opacity-50",
        "[&_svg:not([class*='size-'])]:size-4",
      )}
    >
      {direction < 0 ? <MinusIcon aria-hidden /> : <PlusIcon aria-hidden />}
    </button>
  );

  return (
    <div
      ref={resetRef}
      data-slot="number-field"
      data-disabled={disabled || undefined}
      className={cn(
        "flex w-full min-w-0 items-stretch rounded-lg border border-input bg-card text-body-sm shadow-xs",
        "transition-[border-color,box-shadow] motion-hover hover:border-foreground",
        // the group carries the focus ring
        "has-focus-visible:border-ring has-focus-visible:outline-2 has-focus-visible:outline-solid has-focus-visible:outline-offset-2 has-focus-visible:outline-ring",
        "has-aria-invalid:border-destructive has-aria-invalid:has-focus-visible:outline-destructive data-disabled:cursor-not-allowed data-disabled:opacity-50",
        sizes[size],
        groupClassName,
      )}
    >
      {stepper && stepButton(-1)}
      <input
        data-slot="number-field-input"
        type="text"
        role="spinbutton"
        inputMode={(formatOptions?.maximumFractionDigits ?? decimalsOf(step)) > 0 || percent ? "decimal" : "numeric"}
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        aria-valuenow={value ?? undefined}
        aria-valuemin={Number.isFinite(min) ? min : undefined}
        aria-valuemax={Number.isFinite(max) ? max : undefined}
        aria-valuetext={value === null ? t.empty : format(value)}
        disabled={disabled}
        readOnly={readOnly}
        value={draft ?? format(value)}
        onChange={(event) => setDraft(event.target.value)}
        onFocus={(event) => {
          onFocus?.(event);
          event.currentTarget.select();
        }}
        onBlur={(event) => {
          commitDraft();
          onBlur?.(event);
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.defaultPrevented || inert) return;
          const keys: Record<string, () => void> = {
            ArrowUp: () => nudge(event.shiftKey ? big : step),
            ArrowDown: () => nudge(-(event.shiftKey ? big : step)),
            PageUp: () => nudge(big),
            PageDown: () => nudge(-big),
            Home: () => Number.isFinite(min) && (setDraft(null), set(min)),
            End: () => Number.isFinite(max) && (setDraft(null), set(max)),
            Enter: commitDraft,
          };
          const action = keys[event.key];
          if (!action) return;
          if (event.key !== "Enter" || draft !== null) event.preventDefault();
          action();
        }}
        className={cn(
          "w-full min-w-0 flex-1 bg-transparent px-2 text-center font-medium text-foreground tabular-nums outline-none",
          "placeholder:text-muted-foreground disabled:cursor-not-allowed",
          !stepper && "px-3 text-start",
          className,
        )}
        {...props}
        {...field}
      />
      {stepper && stepButton(1)}
      {name && <input type="hidden" name={name} value={value ?? ""} disabled={disabled} />}
    </div>
  );
}
