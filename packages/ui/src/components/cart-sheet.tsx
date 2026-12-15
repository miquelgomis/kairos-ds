"use client";

import * as React from "react";
import { ShoppingBagIcon } from "lucide-react";
import { cn } from "../lib/cn.ts";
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

/** The cart in a side panel. Same props as Sheet (open, onOpenChange). */
export const CartSheet = Sheet;
export const CartSheetClose = SheetClose;

export interface CartSheetTriggerProps extends React.ComponentProps<"button"> {
  /** Items in the cart. Shown as a small count and included in the button's name. */
  count?: number;
  /** Visible text next to the bag, e.g. "Cart". Icon only when omitted. */
  label?: React.ReactNode;
  /** Replace the bag with any icon (lucide, inline SVG, a [data-icon] span, an <img>). `children` still works as an alias. */
  icon?: React.ReactNode;
}

/**
 * The header's cart button. Its accessible name carries the count ("3 items
 * in cart"); the count itself is a figure, not a pulsing badge.
 */
export function CartSheetTrigger({ count = 0, label, icon, className, children, ...props }: CartSheetTriggerProps) {
  // The name starts with the visible text (WCAG 2.5.3): "Cart 3 items" with a label, "3 items in cart" without.
  const items = `${count} ${count === 1 ? "item" : "items"}`;
  const name = typeof label === "string" || typeof label === "number" ? `${label} ${items}` : `${items} in cart`;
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
          {count}
        </span>
      </button>
    </SheetTrigger>
  );
}

export interface CartSheetContentProps extends Omit<SheetContentProps, "title"> {
  /** Heading. Default "Cart". */
  title?: React.ReactNode;
  /** Items in the cart, printed beside the title. */
  count?: number;
  /** Visually hidden description for screen readers. Default "Review items before checkout." */
  description?: React.ReactNode;
}

/**
 * The panel. Header with the count, a scrolling body (put a <Cart /> inside)
 * and a footer that stays in view with the subtotal and checkout button.
 */
export function CartSheetContent({
  title = "Cart",
  count,
  description = "Review items before checkout.",
  side = "right",
  className,
  children,
  ...props
}: CartSheetContentProps) {
  return (
    <SheetContent data-slot="cart-sheet-content" side={side} className={cn("gap-0 sm:w-[min(28rem,calc(100%-3rem))]", className)} {...props}>
      <SheetHeader className="border-b border-border pb-4">
        <SheetTitle className="flex items-baseline gap-2">
          {title}
          {count !== undefined ? (
            <span className="font-sans text-body-sm font-normal text-muted-foreground tabular-nums">
              {count}
              <span className="sr-only">{count === 1 ? " item" : " items"}</span>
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
