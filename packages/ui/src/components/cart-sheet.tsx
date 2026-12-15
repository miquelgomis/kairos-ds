"use client";

import * as React from "react";
import { ShoppingBagIcon } from "lucide-react";
import { cn } from "../lib/cn.ts";
import { formatNumber } from "../lib/format.ts";
import {
  Sheet,
  SheetBody,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  type SheetContentProps,
} from "./sheet.tsx";
import { useLocale } from "./locale-provider.tsx";

/** The cart in a side panel. Same props as Sheet (open, onOpenChange). */
export const CartSheet = Sheet;
export const CartSheetClose = SheetClose;

export interface CartSheetLabels {
  /** "3 items": count formatted in the locale. */
  items: (count: string, n: number) => string;
  /** Trigger name with a visible label: "Cart 3 items". */
  named: (label: string, items: string) => string;
  /** Trigger name without one: "3 items in cart". */
  unnamed: (items: string) => string;
  title: string;
  description: string;
  /** After the count beside the title, for screen readers. */
  itemsAfter: (n: number) => string;
  /** Name of the panel's close button. */
  close: string;
}

export const defaultCartSheetLabels: CartSheetLabels = {
  items: (count, n) => `${count} ${n === 1 ? "item" : "items"}`,
  named: (label, items) => `${label} ${items}`,
  unnamed: (items) => `${items} in cart`,
  title: "Cart",
  description: "Review items before checkout.",
  itemsAfter: (n) => (n === 1 ? " item" : " items"),
  close: "Close",
};

export interface CartSheetTriggerProps extends React.ComponentProps<"button"> {
  /** Items in the cart. Shown as a small count and included in the button's name. */
  count?: number;
  /** Visible text next to the bag, e.g. "Cart". Icon only when omitted. */
  label?: React.ReactNode;
  /** Replace the bag with any icon (lucide, inline SVG, a [data-icon] span, an <img>). `children` still works as an alias. */
  icon?: React.ReactNode;
  /** Every string, for translation. Defaults in defaultCartSheetLabels. */
  labels?: Partial<CartSheetLabels>;
}

/**
 * The header's cart button. Its accessible name carries the count ("3 items
 * in cart"); the count itself is a figure, not a pulsing badge.
 */
export function CartSheetTrigger({ count = 0, label, icon, labels: labelsProp, className, children, ...props }: CartSheetTriggerProps) {
  const { locale } = useLocale();
  const labels = { ...defaultCartSheetLabels, ...labelsProp };
  // The name starts with the visible text (WCAG 2.5.3): "Cart 3 items" with a label, "3 items in cart" without.
  const items = labels.items(formatNumber(count, locale), count);
  const name = typeof label === "string" || typeof label === "number" ? labels.named(String(label), items) : labels.unnamed(items);
  return (
    <SheetTrigger asChild>
      <button
        type="button"
        data-slot="cart-sheet-trigger"
        data-empty={count === 0 || undefined}
        aria-label={name}
        className={cn(
          "pressable focus-ring relative inline-flex h-9 items-center gap-2 rounded-full px-3 text-label text-foreground transition-colors motion-hover hover:bg-accent hover:text-accent-foreground",
          "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-[1.125rem] [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-[1.125rem] [&_[data-icon]]:text-[1.125rem] [&_[data-icon]]:leading-none [&_img]:size-[1.125rem]",
          className,
        )}
        {...props}
      >
        {icon ?? children ?? <ShoppingBagIcon aria-hidden="true" strokeWidth={1.75} />}
        {/* The space keeps "Cart" and the count separate words in the computed visible text. */}
        {label ? <span>{label}</span> : null}{" "}
        <span
          data-slot="cart-sheet-count"
          aria-hidden="true"
          className={cn(
            "grid h-5 min-w-5 place-content-center rounded-full px-1.5 text-caption font-semibold tabular-nums",
            count === 0 ? "bg-foreground/10 text-muted-foreground" : "animate-snap-in bg-foreground text-background",
          )}
        >
          {formatNumber(count, locale)}
        </span>
      </button>
    </SheetTrigger>
  );
}

export interface CartSheetContentProps extends Omit<SheetContentProps, "title" | "labels"> {
  /** Heading. Default "Cart". */
  title?: React.ReactNode;
  /** Items in the cart, printed beside the title. */
  count?: number;
  /** Visually hidden description for screen readers. Default "Review items before checkout." */
  description?: React.ReactNode;
  /** Every string, for translation. Defaults in defaultCartSheetLabels. */
  labels?: Partial<CartSheetLabels>;
}

/**
 * The panel. Header with the count, a scrolling body (put a <Cart /> inside)
 * and a footer that stays in view with the subtotal and checkout button.
 */
export function CartSheetContent({
  title: titleProp,
  count,
  description: descriptionProp,
  side = "right",
  labels: labelsProp,
  className,
  children,
  ...props
}: CartSheetContentProps) {
  const { locale } = useLocale();
  const labels = { ...defaultCartSheetLabels, ...labelsProp };
  const title = titleProp ?? labels.title;
  const description = descriptionProp ?? labels.description;
  return (
    <SheetContent data-slot="cart-sheet-content" side={side} labels={{ close: labels.close }} className={cn("gap-0 sm:w-[min(28rem,calc(100%-3rem))]", className)} {...props}>
      <SheetHeader className="border-b border-border pb-4">
        <SheetTitle className="flex items-baseline gap-2">
          {title}
          {count !== undefined ? (
            <span className="font-sans text-body-sm font-normal text-muted-foreground tabular-nums">
              {formatNumber(count, locale)}
              <span className="sr-only">{labels.itemsAfter(count)}</span>
            </span>
          ) : null}
        </SheetTitle>
        <SheetDescription className="sr-only">{description}</SheetDescription>
      </SheetHeader>
      {children}
    </SheetContent>
  );
}

/** Scrolling middle: the cart lines. */
export function CartSheetBody({ className, ...props }: React.ComponentProps<"div">) {
  return <SheetBody data-slot="cart-sheet-body" className={cn("min-h-0 flex-1 content-start overflow-y-auto py-4", className)} {...props} />;
}

/** Pinned footer: subtotal, shipping progress, checkout. */
export function CartSheetFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <SheetFooter
      data-slot="cart-sheet-footer"
      className={cn("sticky bottom-0 grid gap-4 border-t border-border bg-popover pt-4 sm:flex-col sm:justify-stretch", className)}
      {...props}
    />
  );
}
