"use client";

import * as React from "react";
import { Trash2Icon } from "lucide-react";
import { cn } from "../lib/cn.ts";
import { MinusIcon, PlusIcon } from "../lib/icons.tsx";
import { useFieldControl } from "./field.tsx";

export interface QuantityInputProps
  extends Omit<React.ComponentProps<"div">, "onChange" | "defaultValue" | "children"> {
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  /** Default 1. */
  min?: number;
  /** Stock or per-order limit. */
  max?: number;
  /** Default 1. */
  step?: number;
  disabled?: boolean;
  /** Default "md". "sm" fits cart lines. */
  size?: "sm" | "md";
  /** Accessible name of the number. Default labels.quantity ("Quantity"). Inside a Field, the FieldLabel names it. */
  label?: string;
  /**
   * In a cart, decreasing below the minimum means "remove". When set, the
   * minus button turns into a remove button at the minimum.
   */
  onRemove?: () => void;
  /** Names the product in button labels: "Increase quantity of Field Notebook". */
  itemName?: string;
  /** Form field name for the number. */
  name?: string;
  id?: string;
  /** Replace the minus glyph with any icon (lucide, an inline SVG, an icon font span with data-icon, an <img>). */
  decrementIcon?: React.ReactNode;
  /** Replace the plus glyph. */
  incrementIcon?: React.ReactNode;
  /** Replace the bin shown when the minus button removes the line. */
  removeIcon?: React.ReactNode;
  /** Every string, for translation: the number's name and the buttons'. label wins. Defaults in defaultQuantityInputLabels. */
  labels?: Partial<QuantityInputLabels>;
}

export interface QuantityInputLabels {
  quantity: string;
  /** Name of the number; `item` is itemName, when given. */
  quantityOf: (label: string, item?: string) => string;
  decrease: (item?: string) => string;
  increase: (item?: string) => string;
  remove: (item?: string) => string;
}

export const defaultQuantityInputLabels: QuantityInputLabels = {
  quantity: "Quantity",
  quantityOf: (label, item) => `${label}${item ? ` of ${item}` : ""}`,
  decrease: (item) => `Decrease quantity${item ? ` of ${item}` : ""}`,
  increase: (item) => `Increase quantity${item ? ` of ${item}` : ""}`,
  remove: (item) => `Remove${item ? ` ${item}` : ""}`,
};

const sizes = {
  sm: { root: "h-8", button: "w-8", input: "w-9" },
  md: { root: "h-10", button: "w-10", input: "w-11" },
} as const;

/**
 * A number with − and + around it, for how many of something. The number is
 * a spinbutton: arrow keys step, Page Up/Down step by ten, Home and End jump
 * to the limits, and typing commits on Enter or blur, clamped to the limits.
 */
export function QuantityInput({
  value: valueProp,
  defaultValue,
  onValueChange,
  min = 1,
  max,
  step = 1,
  disabled = false,
  size = "md",
  label: labelProp,
  onRemove,
  itemName,
  name,
  id,
  decrementIcon,
  incrementIcon,
  removeIcon,
  labels,
  className,
  ...props
}: QuantityInputProps) {
  const t: QuantityInputLabels = { ...defaultQuantityInputLabels, ...labels };
  const label = labelProp ?? t.quantity;
  const field = useFieldControl({ id });
  const [internal, setInternal] = React.useState(defaultValue ?? min);
  const raw = valueProp ?? internal;
  // NaN or Infinity (a failed parse upstream) never reaches aria-valuenow or the field: show the minimum,
  // the same value an uncontrolled input starts at.
  const value = typeof raw === "number" && Number.isFinite(raw) ? raw : min;
  const [draft, setDraft] = React.useState<string | null>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const clamp = (n: number) => Math.min(max ?? Number.POSITIVE_INFINITY, Math.max(min, n));
  const commit = (next: number) => {
    const clamped = clamp(Math.round(next / step) * step);
    setDraft(null);
    if (clamped === value) return;
    if (valueProp === undefined) setInternal(clamped);
    onValueChange?.(clamped);
  };

  const atMin = value <= min;
  const atMax = max !== undefined && value >= max;
  const removes = atMin && onRemove !== undefined;
  const s = sizes[size];

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    const keys: Record<string, () => number> = {
      ArrowUp: () => value + step,
      ArrowDown: () => value - step,
      PageUp: () => value + step * 10,
      PageDown: () => value - step * 10,
      Home: () => min,
      End: () => max ?? value,
    };
    if (event.key === "Enter") {
      if (draft !== null) commit(Number(draft) || min);
      return;
    }
    if (event.key === "Escape" && draft !== null) {
      event.preventDefault();
      setDraft(null);
      return;
    }
    const next = keys[event.key];
    if (!next) return;
    event.preventDefault();
    commit(next());
  };

  const buttonClasses = cn(
    "pressable grid h-full shrink-0 place-content-center text-muted-foreground",
    "transition-colors motion-hover hover:bg-accent hover:text-accent-foreground",
    "disabled:pointer-events-none disabled:opacity-40",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_[data-icon]]:pointer-events-none [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-4 [&_[data-icon]]:text-[1rem] [&_[data-icon]]:leading-none [&_img]:size-4",
    s.button,
  );

  return (
    <div
      data-slot="quantity-input"
      data-size={size}
      data-state={atMax ? "max" : atMin ? "min" : "between"}
      data-disabled={disabled || undefined}
      className={cn(
        "inline-flex items-stretch overflow-hidden rounded-lg border border-input bg-transparent shadow-xs",
        // focus rings the whole group, not the bare number
        "transition-[border-color] motion-hover has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-ring",
        "has-[input[aria-invalid=true]]:border-destructive",
        disabled && "opacity-50",
        s.root,
        className,
      )}
      {...props}
    >
      <button
        type="button"
        data-slot="quantity-input-decrement"
        tabIndex={-1}
        disabled={disabled || (atMin && !removes)}
        aria-label={removes ? t.remove(itemName) : t.decrease(itemName)}
        onClick={() => {
          if (removes) onRemove?.();
          else commit(value - step);
        }}
        className={buttonClasses}
      >
        {removes ? (removeIcon ?? <Trash2Icon aria-hidden="true" strokeWidth={1.75} />) : (decrementIcon ?? <MinusIcon />)}
      </button>
      <input
        ref={inputRef}
        data-slot="quantity-input-value"
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        autoComplete="off"
        role="spinbutton"
        name={name}
        disabled={disabled}
        aria-label={field.id ? undefined : t.quantityOf(label, itemName)}
        aria-valuenow={value}
        aria-valuemin={min}
        aria-valuemax={max}
        value={draft ?? String(value)}
        onChange={(event) => setDraft(event.target.value.replace(/\D/g, ""))}
        onBlur={() => draft !== null && commit(draft === "" ? value : Number(draft))}
        onKeyDown={onKeyDown}
        onFocus={(event) => event.currentTarget.select()}
        className={cn(
          "min-w-0 bg-transparent text-center text-body-sm font-semibold text-foreground tabular-nums outline-none",
          "border-x border-input/60",
          s.input,
        )}
        {...field}
      />
      <button
        type="button"
        data-slot="quantity-input-increment"
        tabIndex={-1}
        disabled={disabled || atMax}
        aria-label={t.increase(itemName)}
        onClick={() => {
          commit(value + step);
        }}
        className={buttonClasses}
      >
        {incrementIcon ?? <PlusIcon />}
      </button>
    </div>
  );
}
