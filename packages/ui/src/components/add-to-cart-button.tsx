"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { Button, type ButtonProps } from "./button.tsx";

export type AddToCartStatus = "idle" | "adding" | "added" | "error";

export interface AddToCartLabels {
  idle: string;
  adding: string;
  added: string;
  error: string;
  soldOut: string;
  /** Spoken once the item is in the cart. Receives the product name when given. */
  announceAdded: (name?: string) => string;
  /** Spoken when adding fails. */
  announceError: (name?: string) => string;
}

const defaultLabels: AddToCartLabels = {
  idle: "Add to cart",
  adding: "Adding",
  added: "Added to cart",
  error: "Try again",
  soldOut: "Sold out",
  announceAdded: (name) => (name ? `${name} added to cart.` : "Added to cart."),
  announceError: (name) => (name ? `Could not add ${name} to cart. Try again.` : "Could not add to cart. Try again."),
};

export interface AddToCartButtonProps extends Omit<ButtonProps, "onClick" | "children" | "pending"> {
  /** Does the work. Resolve when the cart has the item; reject (or throw) on failure. */
  onAdd?: () => void | Promise<unknown>;
  /** Drive the state yourself instead of through `onAdd`. */
  status?: AddToCartStatus;
  /** Nothing to sell: the button reads "Sold out" and is disabled. */
  soldOut?: boolean;
  /** Milliseconds "Added" stays before the button returns to idle. Default 2400. 0 keeps it. */
  resetAfter?: number;
  /** Product name for the spoken confirmation. */
  productName?: string;
  /** Translate or reword. */
  labels?: Partial<AddToCartLabels>;
  /** Replace the idle label, e.g. "Add to cart · €96". */
  children?: React.ReactNode;
  /** An icon before the idle label, from any source (lucide, inline SVG, a [data-icon] span, an <img>). Decorative. */
  icon?: React.ReactNode;
  /** Replace the check drawn in the "added" face. */
  addedIcon?: React.ReactNode;
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
}

/**
 * The purchase moment, so it spends the accent. Four states with calm,
 * confirmed feedback: a hairline runs along the foot while adding, a check
 * draws when the cart has it, and failures say so plainly. Every label is
 * stacked in the same cell, so the button never changes width; the result is
 * spoken once through the shared live region and focus never moves.
 */
export function AddToCartButton({
  onAdd,
  status: statusProp,
  soldOut = false,
  resetAfter = 2400,
  productName,
  labels: labelsProp,
  children,
  icon,
  addedIcon,
  className,
  size = "lg",
  variant = "primary",
  disabled,
  onClick,
  ...props
}: AddToCartButtonProps) {
  const labels = { ...defaultLabels, ...labelsProp };
  const [internal, setInternal] = React.useState<AddToCartStatus>("idle");
  const status = statusProp ?? internal;
  const previous = React.useRef(status);

  // Labels are often an inline object: read the latest ones when speaking, so a re-render
  // neither repeats the announcement nor cancels the reset below.
  const speech = React.useRef({ labels, productName });
  React.useLayoutEffect(() => {
    speech.current = { labels, productName };
  });
  React.useEffect(() => {
    if (previous.current === status) return;
    previous.current = status;
    const { labels, productName } = speech.current;
    if (status === "added") announce(labels.announceAdded(productName));
    if (status === "error") announce(labels.announceError(productName), "assertive");
  }, [status]);
  // Uncontrolled, "added" goes back to idle on its own.
  React.useEffect(() => {
    if (status !== "added" || statusProp !== undefined || resetAfter <= 0) return;
    const timer = setTimeout(() => setInternal("idle"), resetAfter);
    return () => clearTimeout(timer);
  }, [status, statusProp, resetAfter]);

  const handleClick = async (event: React.MouseEvent<HTMLButtonElement>) => {
    onClick?.(event);
    if (event.defaultPrevented || !onAdd || status === "adding") return;
    setInternal("adding");
    try {
      await onAdd();
      setInternal("added");
    } catch {
      setInternal("error");
    }
  };

  const shown: AddToCartStatus | "sold-out" = soldOut ? "sold-out" : status;
  const faces: [string, React.ReactNode][] = [
    ["idle", icon ? (
      <>
        {icon}
        {children ?? labels.idle}
      </>
    ) : (children ?? labels.idle)],
    ["adding", labels.adding],
    ["added", (
      <>
        {addedIcon ?? <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
          <path d="M3.5 8.5l3 3 6-7" pathLength={1} strokeDasharray={1} className="in-data-[status=added]:animate-draw-stroke" />
        </svg>}
        {labels.added}
      </>
    )],
    ["error", labels.error],
    ["sold-out", labels.soldOut],
  ];

  return (
    <Button
      data-slot="add-to-cart-button"
      data-status={shown}
      variant={soldOut ? "secondary" : variant}
      size={size}
      pending={status === "adding"}
      disabled={disabled || soldOut}
      onClick={handleClick}
      className={cn(
        "grid [grid-template-areas:'face']",
        "data-[status=added]:bg-foreground data-[status=added]:text-background data-[status=added]:hover:bg-foreground",
        className,
      )}
      {...props}
    >
      {faces.map(([face, content]) => (
        <span
          key={face}
          data-slot="add-to-cart-face"
          aria-hidden={face === shown ? undefined : true}
          className={cn(
            "inline-flex items-center justify-center gap-2 [grid-area:face]",
            "[&_[data-icon]]:pointer-events-none [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-4 [&_[data-icon]]:text-[1rem] [&_[data-icon]]:leading-none [&_img]:size-4",
            "transition-[opacity,translate] motion-hover",
            face === shown ? "opacity-100" : "invisible translate-y-1 opacity-0",
          )}
        >
          {content}
        </span>
      ))}
    </Button>
  );
}
