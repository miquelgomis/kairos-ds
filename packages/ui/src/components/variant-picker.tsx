"use client";

import * as React from "react";
import { RadioGroup as RadioGroupPrimitive } from "radix-ui";
import { cn } from "../lib/cn.ts";

type Registry = { labels: Map<string, string>; register: (value: string, label: string) => () => void };
const VariantPickerContext = React.createContext<{ type: "chip" | "swatch" | "image"; size: "sm" | "md" } & Partial<Registry>>({
  type: "chip",
  size: "md",
});

export interface VariantPickerProps extends Omit<React.ComponentProps<typeof RadioGroupPrimitive.Root>, "orientation"> {
  /** The option's name: "Colour", "Size", "Case". Shown and used as the group's accessible name. */
  label: string;
  /** "chip": text boxes (sizes). "swatch": colour discs. "image": small thumbnails. Default "chip". */
  type?: "chip" | "swatch" | "image";
  /** Default "md". */
  size?: "sm" | "md";
  /** Show the selected option's name beside the label: "Colour — Graphite". Default true. */
  showSelected?: boolean;
  /** Extra text after the label row, e.g. a "Size guide" link. */
  aside?: React.ReactNode;
}

/**
 * Pick one variant of a product. It is a radio group: Tab enters it at the
 * selected option, arrow keys move and select, disabled options are skipped.
 * Options that are sold out stay selectable (so people can see the details
 * or ask to be notified) and are struck through and described as such.
 */
export function VariantPicker({
  label,
  type = "chip",
  size = "md",
  showSelected = true,
  aside,
  value: valueProp,
  defaultValue,
  onValueChange,
  className,
  children,
  ...props
}: VariantPickerProps) {
  const labelId = React.useId();
  const [labels, setLabels] = React.useState(() => new Map<string, string>());
  const [internal, setInternal] = React.useState(defaultValue);
  const value = valueProp ?? internal;
  const register = React.useCallback((v: string, l: string) => {
    setLabels((prev) => (prev.get(v) === l ? prev : new Map(prev).set(v, l)));
    return () =>
      setLabels((prev) => {
        const next = new Map(prev);
        next.delete(v);
        return next;
      });
  }, []);
  const ctx = React.useMemo(() => ({ type, size, labels, register }), [type, size, labels, register]);
  const selectedLabel = value ? labels.get(value) : undefined;

  return (
    <VariantPickerContext value={ctx}>
      <div data-slot="variant-picker" data-type={type} className={cn("grid gap-2.5", className)}>
        <div data-slot="variant-picker-header" className="flex items-baseline justify-between gap-4">
          <p className="text-label">
            <span id={labelId}>{label}</span>
            {showSelected && selectedLabel ? (
              <span data-slot="variant-picker-selected" className="font-normal text-muted-foreground" aria-hidden="true">
                {" — "}
                {selectedLabel}
              </span>
            ) : null}
          </p>
          {aside ? <div className="text-body-sm">{aside}</div> : null}
        </div>
        <RadioGroupPrimitive.Root
          data-slot="variant-picker-options"
          aria-labelledby={labelId}
          value={value ?? ""}
          onValueChange={(next) => {
            if (valueProp === undefined) setInternal(next);
            onValueChange?.(next);
          }}
          className={cn("flex flex-wrap", type === "swatch" ? "gap-2" : "gap-1.5")}
          {...props}
        >
          {children}
        </RadioGroupPrimitive.Root>
      </div>
    </VariantPickerContext>
  );
}

export interface VariantOptionProps extends Omit<React.ComponentProps<typeof RadioGroupPrimitive.Item>, "children"> {
  /** Human name of the option. Read by screen readers and shown in the header readout. */
  label: string;
  /** Swatches: the colour of the product (any CSS colour). Product data, not a UI token. */
  swatch?: string;
  /** Image options: the thumbnail URL. */
  image?: string;
  /** Sold out: struck through and described as "out of stock", but still selectable. Use `disabled` to forbid it. */
  unavailable?: boolean;
  /** Overrides what the chip shows. Defaults to `label`. */
  children?: React.ReactNode;
  /** Extra word read after the name: "out of stock" by default when unavailable. */
  unavailableLabel?: string;
}

export function VariantOption({
  label,
  swatch,
  image,
  unavailable = false,
  unavailableLabel = "out of stock",
  value,
  className,
  children,
  style,
  ...props
}: VariantOptionProps) {
  const { type, size, register } = React.useContext(VariantPickerContext);
  React.useLayoutEffect(() => register?.(value, label), [register, value, label]);
  const name = unavailable ? `${label}, ${unavailableLabel}` : label;

  const strike = unavailable ? (
    <span
      aria-hidden="true"
      data-slot="variant-option-strike"
      className="pointer-events-none absolute top-1/2 left-1/2 h-px w-[140%] -translate-x-1/2 -translate-y-1/2 -rotate-[30deg] bg-muted-foreground"
    />
  ) : null;

  if (type === "chip") {
    return (
      <RadioGroupPrimitive.Item
        data-slot="variant-option"
        data-unavailable={unavailable || undefined}
        value={value}
        aria-label={children !== undefined || unavailable ? name : undefined}
        className={cn(
          "pressable focus-ring relative isolate inline-flex items-center justify-center gap-1.5 overflow-hidden rounded-full border border-input bg-transparent text-body-sm font-medium",
          size === "sm" ? "h-8 min-w-10 px-3" : "h-10 min-w-12 px-4",
          "transition-colors motion-hover hover:border-foreground hover:bg-accent hover:text-accent-foreground",
          // the chosen option is a pink pill: choosing is the shopper's act
          "data-[state=checked]:border-transparent data-[state=checked]:bg-highlight data-[state=checked]:text-highlight-foreground",
          "data-unavailable:text-muted-foreground data-unavailable:data-[state=checked]:border-foreground data-unavailable:data-[state=checked]:bg-foreground/10 data-unavailable:data-[state=checked]:text-foreground",
          "disabled:pointer-events-none disabled:opacity-50",
          "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-4",
          className,
        )}
        style={style}
        {...props}
      >
        {children ?? label}
        {strike}
      </RadioGroupPrimitive.Item>
    );
  }

  const dim = type === "swatch" ? (size === "sm" ? "size-7" : "size-9") : size === "sm" ? "size-12" : "size-16";
  return (
    <RadioGroupPrimitive.Item
      data-slot="variant-option"
      data-unavailable={unavailable || undefined}
      value={value}
      aria-label={name}
      title={label}
      className={cn(
        "pressable relative grid shrink-0 p-0.5",
        type === "swatch" ? "rounded-full" : "rounded-lg",
        "ring-1 ring-border ring-offset-0 transition-shadow motion-hover hover:ring-foreground/50",
        // selected: a 2px foreground frame with a gap, so the product colour stays true
        "data-[state=checked]:ring-2 data-[state=checked]:ring-foreground data-[state=checked]:ring-offset-2 data-[state=checked]:ring-offset-background",
        "outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-[6px] focus-visible:outline-ring",
        "disabled:pointer-events-none disabled:opacity-50",
        dim,
        className,
      )}
      style={style}
      {...props}
    >
      <span
        data-slot="variant-option-fill"
        aria-hidden="true"
        className={cn(
          "relative block size-full overflow-hidden bg-foreground/10 bg-cover bg-center ring-1 ring-foreground/20 ring-inset",
          type === "swatch" ? "rounded-full" : "rounded-md",
          unavailable && "opacity-60",
        )}
        style={image ? { backgroundImage: `url("${image}")` } : { background: swatch }}
      >
        {strike}
      </span>
      {children}
    </RadioGroupPrimitive.Item>
  );
}
