"use client";

import * as React from "react";
import { ShoppingBagIcon } from "lucide-react";
import { cn } from "../lib/cn.ts";
import { Slot } from "../lib/slot.tsx";
import {
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateHeader,
  EmptyStateMedia,
  EmptyStateTitle,
} from "./empty-state.tsx";
import { useLocale } from "./locale-provider.tsx";
import { formatPrice, type PriceFormatOptions } from "./price.tsx";
import { QuantityInput, type QuantityInputProps } from "./quantity-input.tsx";

const CartItemContext = React.createContext<{ titleId: string; title?: string; setTitle?: (t: string) => void }>({ titleId: "" });

export interface CartProps extends React.ComponentProps<"section"> {
  /** Accessible name. Default "Cart". */
  label?: string;
}

/** The cart's contents: a list of lines, a subtotal and what comes next. */
export function Cart({ label = "Cart", className, ...props }: CartProps) {
  return <section data-slot="cart" aria-label={label} className={cn("grid gap-4", className)} {...props} />;
}

export function CartList({ className, ...props }: React.ComponentProps<"ul">) {
  return <ul data-slot="cart-list" role="list" className={cn("divide-y divide-border", className)} {...props} />;
}

export interface CartItemProps extends React.ComponentProps<"li"> {
  /** "pending" dims the line while a change is saved. */
  state?: "idle" | "pending";
}

/** One line: image, title, variant, quantity, price, remove. */
export function CartItem({ state = "idle", className, ...props }: CartItemProps) {
  const titleId = React.useId();
  const [title, setTitle] = React.useState<string>();
  return (
    <CartItemContext value={{ titleId, title, setTitle }}>
      <li
        data-slot="cart-item"
        data-state={state}
        aria-labelledby={titleId}
        aria-busy={state === "pending" || undefined}
        className={cn(
          "grid grid-cols-[4.5rem_1fr_auto] gap-x-4 gap-y-2 py-4 first:pt-0 last:pb-0",
          "[grid-template-areas:'media_info_price'_'media_qty_remove'] transition-opacity motion-hover",
          "data-[state=pending]:opacity-60",
          className,
        )}
        {...props}
      />
    </CartItemContext>
  );
}

export function CartItemImage({ className, alt = "", ...props }: React.ComponentProps<"img">) {
  return (
    <div data-slot="cart-item-media" className="row-span-2 aspect-square overflow-hidden rounded-lg bg-foreground/10 [grid-area:media]">
      <img data-slot="cart-item-image" alt={alt} loading="lazy" decoding="async" className={cn("size-full object-cover", className)} {...props} />
    </div>
  );
}

export function CartItemInfo({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="cart-item-info" className={cn("grid min-w-0 content-start gap-0.5 [grid-area:info]", className)} {...props} />;
}

export interface CartItemTitleProps extends React.ComponentProps<"p"> {
  href?: string;
  asChild?: boolean;
}

export function CartItemTitle({ href, asChild = false, className, children, ...props }: CartItemTitleProps) {
  const { titleId, setTitle } = React.useContext(CartItemContext);
  const ref = React.useRef<HTMLParagraphElement>(null);
  React.useLayoutEffect(() => {
    const text = ref.current?.textContent?.trim();
    if (text) setTitle?.(text);
  });
  const Comp = asChild ? Slot : "p";
  return (
    <Comp
      ref={ref}
      id={titleId}
      data-slot="cart-item-title"
      className={cn("truncate text-label text-foreground [&_a]:underline-offset-4 [&_a:hover]:underline [&_a]:focus-ring [&_a]:rounded-xs", className)}
      {...props}
    >
      {href ? <a href={href}>{children}</a> : children}
    </Comp>
  );
}

/** "Graphite · 42 mm". */
export function CartItemVariant({ className, ...props }: React.ComponentProps<"p">) {
  return <p data-slot="cart-item-variant" className={cn("truncate text-body-sm text-muted-foreground", className)} {...props} />;
}

/** QuantityInput sized for a line; names itself after the item. */
export function CartItemQuantity({ className, size = "sm", ...props }: QuantityInputProps) {
  const { title } = React.useContext(CartItemContext);
  return (
    <div className="self-end [grid-area:qty]">
      <QuantityInput data-slot="cart-item-quantity" size={size} itemName={title} className={className} {...props} />
    </div>
  );
}

export function CartItemPrice({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="cart-item-price" className={cn("text-right text-body-sm [grid-area:price]", className)} {...props} />;
}

export function CartItemRemove({ className, children, ...props }: React.ComponentProps<"button">) {
  const { title } = React.useContext(CartItemContext);
  return (
    <button
      type="button"
      data-slot="cart-item-remove"
      aria-label={children ? undefined : `Remove ${title ?? "item"}`}
      className={cn(
        "focus-ring inline-flex items-center gap-1.5 self-end justify-self-end rounded-xs text-body-sm text-muted-foreground underline decoration-border underline-offset-4 [grid-area:remove]",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-4 [&_[data-icon]]:text-[1rem] [&_[data-icon]]:leading-none [&_img]:size-4",
        "transition-colors motion-hover hover:text-foreground hover:decoration-foreground",
        className,
      )}
      {...props}
    >
      {children ?? "Remove"}
    </button>
  );
}

export interface CartItemRemovedProps extends React.ComponentProps<"li"> {
  /** Name of the item that was removed. */
  title: string;
  onUndo: () => void;
  /** Move focus to Undo when it appears, so the keyboard is not stranded. Default true. */
  focusUndo?: boolean;
}

/**
 * The trace a removed line leaves: one sentence and an Undo. Removing should
 * never be a dead end. Focus lands on Undo, since the button that was pressed
 * no longer exists.
 */
export function CartItemRemoved({ title, onUndo, focusUndo = true, className, ...props }: CartItemRemovedProps) {
  const ref = React.useRef<HTMLButtonElement>(null);
  React.useEffect(() => {
    if (focusUndo) ref.current?.focus();
  }, [focusUndo]);
  return (
    <li
      data-slot="cart-item-removed"
      className={cn("flex items-center justify-between gap-4 py-4 text-body-sm text-muted-foreground animate-fade-in", className)}
      {...props}
    >
      <span role="status">{`Removed ${title}.`}</span>
      <button
        ref={ref}
        type="button"
        onClick={onUndo}
        className="focus-ring rounded-xs font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground"
      >
        Undo
      </button>
    </li>
  );
}

export interface CartSubtotalProps extends Omit<React.ComponentProps<"div">, "children">, PriceFormatOptions {
  amount: number;
  /** Number of items, shown as "Subtotal · 3 items". */
  itemCount?: number;
  /** A note under the line. Default "Shipping and taxes are calculated at checkout." Pass null to hide. */
  note?: React.ReactNode;
}

/** The running total, joined to its value by a dotted leader like a timetable. */
export function CartSubtotal({ amount, itemCount, note, currency, locale: localeProp, className, ...props }: CartSubtotalProps) {
  const locale = useLocale(localeProp).locale;
  return (
    <div data-slot="cart-subtotal" className={cn("grid gap-1", className)} {...props}>
      <dl className="flex items-baseline gap-3">
        <dt className="flex flex-1 items-baseline gap-3 text-label">
          <span>
            Subtotal
            {itemCount !== undefined ? (
              <span className="font-normal text-muted-foreground">{` · ${itemCount} ${itemCount === 1 ? "item" : "items"}`}</span>
            ) : null}
          </span>
          <span aria-hidden="true" className="leader" />
        </dt>
        <dd className="font-display text-heading-4 tabular-nums">{formatPrice(amount, { currency, locale })}</dd>
      </dl>
      {note === null ? null : (
        <p className="text-caption text-muted-foreground">{note ?? "Shipping and taxes are calculated at checkout."}</p>
      )}
    </div>
  );
}

export interface CartShippingProgressProps extends Omit<React.ComponentProps<"div">, "children">, PriceFormatOptions {
  /** Current subtotal. */
  amount: number;
  /** Subtotal at which shipping becomes free. */
  threshold: number;
}

/**
 * How far from free shipping, as a measured line rather than a nag. Reaching
 * the threshold changes the sentence, not the colour of the page.
 */
export function CartShippingProgress({ amount, threshold, currency, locale: localeProp, className, ...props }: CartShippingProgressProps) {
  const locale = useLocale(localeProp).locale;
  const remaining = Math.max(0, threshold - amount);
  const pct = Math.min(100, (amount / threshold) * 100);
  const done = remaining === 0;
  return (
    <div data-slot="cart-shipping-progress" data-state={done ? "complete" : "partial"} className={cn("grid gap-2", className)} {...props}>
      <p className="text-body-sm text-foreground">
        {done ? (
          "Shipping is free on this order."
        ) : (
          <>
            <span className="font-medium tabular-nums">{formatPrice(remaining, { currency, locale })}</span>
            {" away from free shipping."}
          </>
        )}
      </p>
      <div
        role="meter"
        aria-label="Progress to free shipping"
        aria-valuemin={0}
        aria-valuemax={threshold}
        aria-valuenow={Math.min(amount, threshold)}
        aria-valuetext={done ? "Free shipping reached" : `${formatPrice(remaining, { currency, locale })} to go`}
        data-slot="cart-shipping-progress-track"
        className="relative h-2 w-full overflow-hidden rounded-full bg-foreground/15"
      >
        <span
          data-slot="cart-shipping-progress-fill"
          className="absolute inset-y-0 start-0 rounded-full bg-foreground transition-[width] motion-layout"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export interface CartEmptyProps extends Omit<React.ComponentProps<"div">, "title"> {
  title?: React.ReactNode;
  description?: React.ReactNode;
  /** Where to go next, e.g. a "Continue shopping" button. */
  action?: React.ReactNode;
  /** Replace the bag illustration with any icon (lucide, inline SVG, a [data-icon] span, an <img>). */
  icon?: React.ReactNode;
}

export function CartEmpty({
  title = "Your cart is empty.",
  description = "Anything you add will wait here until you are ready.",
  action,
  icon,
  className,
  ...props
}: CartEmptyProps) {
  return (
    <EmptyState data-slot="cart-empty" variant="plain" className={cn("py-10", className)} {...props}>
      <EmptyStateMedia>
        {icon ?? <ShoppingBagIcon strokeWidth={1.75} />}
      </EmptyStateMedia>
      <EmptyStateHeader>
        <EmptyStateTitle>{title}</EmptyStateTitle>
        <EmptyStateDescription>{description}</EmptyStateDescription>
      </EmptyStateHeader>
      {action ? <EmptyStateActions>{action}</EmptyStateActions> : null}
    </EmptyState>
  );
}
