"use client";

import * as React from "react";
import { RadioGroup as RadioGroupPrimitive } from "radix-ui";
import { CreditCardIcon, LandmarkIcon, WalletIcon } from "lucide-react";
import { cn } from "../lib/cn.ts";
import { CardField, type CardFieldProps } from "./card-input.tsx";

const PickerContext = React.createContext<{ value?: string }>({});

export interface PaymentMethodPickerProps extends React.ComponentProps<typeof RadioGroupPrimitive.Root> {
  /** Accessible name. Default "Payment method". */
  label?: string;
}

/**
 * Choose how to pay. A radio group of cards: arrow keys move and select, and
 * the chosen method opens its details (card fields, wallet note) underneath.
 * There is no payment logic here: connect your PSP's hosted fields or SDK.
 */
export function PaymentMethodPicker({
  label = "Payment method",
  value: valueProp,
  defaultValue,
  onValueChange,
  className,
  ...props
}: PaymentMethodPickerProps) {
  const [internal, setInternal] = React.useState(defaultValue);
  const value = valueProp ?? internal;
  return (
    <PickerContext value={{ value }}>
      <RadioGroupPrimitive.Root
        data-slot="payment-method-picker"
        aria-label={label}
        value={value ?? ""}
        onValueChange={(next) => {
          if (valueProp === undefined) setInternal(next);
          onValueChange?.(next);
        }}
        className={cn("grid overflow-hidden rounded-2xl border border-border bg-card", className)}
        {...props}
      />
    </PickerContext>
  );
}

export interface PaymentMethodOptionProps extends Omit<React.ComponentProps<"div">, "title"> {
  value: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  /** A glyph or mark at the end of the row: card marks, a wallet glyph. */
  icon?: React.ReactNode;
  disabled?: boolean;
  /** Details shown when this method is chosen: card fields, a redirect note. */
  children?: React.ReactNode;
}

/**
 * One method. The whole row is the label of its radio; details are rendered
 * outside the radio button (interactive content cannot live inside one) and
 * only while the method is chosen.
 */
export function PaymentMethodOption({ value, title, description, icon, disabled = false, className, children, ...props }: PaymentMethodOptionProps) {
  const { value: selected } = React.useContext(PickerContext);
  const id = React.useId();
  const checked = selected === value;
  return (
    <div
      data-slot="payment-method-option"
      data-state={checked ? "checked" : "unchecked"}
      data-disabled={disabled || undefined}
      className={cn(
        "relative border-b border-border transition-colors motion-hover last:border-b-0",
        // the chosen method: a raised row and a pink mark down its start edge, like the tab mark
        "before:absolute before:inset-y-2 before:start-0 before:w-[3px] before:origin-top before:scale-y-0 before:rounded-full before:bg-primary before:transition-[scale] before:motion-release",
        "data-[state=checked]:bg-raised data-[state=checked]:before:scale-y-100",
        disabled && "opacity-50",
        className,
      )}
      {...props}
    >
      <label htmlFor={id} className={cn("flex items-center gap-3 px-4 py-3.5", disabled ? "cursor-not-allowed" : "cursor-pointer")}>
        <RadioGroupPrimitive.Item
          id={id}
          value={value}
          disabled={disabled}
          className={cn(
            "grid size-[1.125rem] shrink-0 place-content-center rounded-full border border-input bg-background shadow-xs",
            "transition-[border-color,background-color] motion-press data-[state=checked]:border-primary data-[state=checked]:bg-primary",
            "focus-ring",
          )}
        >
          <RadioGroupPrimitive.Indicator className="size-2 rounded-full bg-primary-foreground data-[state=checked]:animate-snap-in" />
        </RadioGroupPrimitive.Item>
        <span className="grid min-w-0 flex-1 gap-0.5">
          <span className="text-label text-foreground">{title}</span>
          {description ? <span className="text-body-sm text-muted-foreground">{description}</span> : null}
        </span>
        {icon ? (
          <span data-slot="payment-method-icon" aria-hidden="true" className="flex shrink-0 items-center gap-1 text-muted-foreground [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5 [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-5 [&_[data-icon]]:text-[1.25rem] [&_[data-icon]]:leading-none [&_img]:h-5 [&_img]:w-auto">
            {icon}
          </span>
        ) : null}
      </label>
      {checked && children ? (
        <div data-slot="payment-method-details" className="animate-enter-content px-4 pt-1 pb-4 sm:ps-[2.875rem]">
          {children}
        </div>
      ) : null}
    </div>
  );
}

/** Generic glyphs for common method kinds. Not network or wallet logos. */
export function PaymentMethodGlyph({ kind, className }: { kind: "card" | "wallet" | "bank"; className?: string }) {
  const Icon = kind === "card" ? CreditCardIcon : kind === "wallet" ? WalletIcon : LandmarkIcon;
  return <Icon aria-hidden="true" strokeWidth={1.75} className={className} />;
}

export interface PaymentMethodCardOptionProps extends Omit<PaymentMethodOptionProps, "children" | "title" | "onChange"> {
  title?: React.ReactNode;
  /** Props for the card fields shown when chosen. */
  cardFieldProps?: Omit<CardFieldProps, "onChange">;
  onCardChange?: CardFieldProps["onChange"];
  /** Every string, for translation (title, description and cardFieldProps.label win). Defaults in defaultPaymentMethodCardOptionLabels. */
  labels?: Partial<PaymentMethodCardOptionLabels>;
}

export interface PaymentMethodCardOptionLabels {
  title: string;
  description: string;
  /** Label of the card fields. */
  cardDetails: string;
}

export const defaultPaymentMethodCardOptionLabels: PaymentMethodCardOptionLabels = {
  title: "Card",
  description: "Visa, Mastercard, American Express",
  cardDetails: "Card details",
};

/** The card method with CardField inside, ready to wire to your PSP. */
export function PaymentMethodCardOption({
  title,
  description,
  icon = <PaymentMethodGlyph kind="card" />,
  cardFieldProps,
  onCardChange,
  labels: labelsProp,
  ...props
}: PaymentMethodCardOptionProps) {
  const labels = { ...defaultPaymentMethodCardOptionLabels, ...labelsProp };
  return (
    <PaymentMethodOption title={title ?? labels.title} description={description ?? labels.description} icon={icon} {...props}>
      <CardField label={labels.cardDetails} withName {...cardFieldProps} onChange={onCardChange} />
    </PaymentMethodOption>
  );
}
