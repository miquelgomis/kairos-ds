import * as React from "react";
import { cn } from "../lib/cn.ts";

export type StockStatus = "in-stock" | "low" | "out" | "preorder" | "backorder";

export interface StockIndicatorProps extends React.ComponentProps<"p"> {
  /** Explicit status. When omitted it is derived from `quantity` and `lowThreshold`. */
  status?: StockStatus;
  /** Units available. Drives the gauge and the "Only 3 left" copy. */
  quantity?: number;
  /** At or below this many units the status becomes "low". Default 5. */
  lowThreshold?: number;
  /** "inline": a dot and text. "gauge": five graduated ticks that empty as stock runs down. Default "inline". */
  variant?: "inline" | "gauge";
  /** Replaces the default copy for the status. */
  children?: React.ReactNode;
  /** Inline variant: replace the dot with any icon (lucide, inline SVG, a [data-icon] span, an <img>). Decorative. */
  icon?: React.ReactNode;
}

export function resolveStockStatus(quantity: number | undefined, lowThreshold = 5): StockStatus {
  if (quantity === undefined) return "in-stock";
  if (quantity <= 0) return "out";
  return quantity <= lowThreshold ? "low" : "in-stock";
}

function defaultCopy(status: StockStatus, quantity?: number) {
  switch (status) {
    case "in-stock":
      return "In stock";
    case "low":
      return quantity !== undefined ? `Only ${quantity} left` : "Low stock";
    case "out":
      return "Out of stock";
    case "preorder":
      return "Available to pre-order";
    case "backorder":
      return "On backorder";
  }
}

// colour tints the marks only (dot, gauge ticks); the label stays foreground, since warning is never text
const tone: Record<StockStatus, string> = {
  "in-stock": "text-success",
  low: "text-warning",
  out: "text-muted-foreground",
  preorder: "text-foreground",
  backorder: "text-foreground",
};

/**
 * How many are left, stated plainly. Colour is a hint only: the text always
 * carries the status, and scarcity is never invented to hurry anyone.
 */
export function StockIndicator({
  status: statusProp,
  quantity,
  lowThreshold = 5,
  variant = "inline",
  icon,
  className,
  children,
  ...props
}: StockIndicatorProps) {
  // A quantity that isn't a finite number (NaN from a failed parse) is no stock data at all: with no
  // explicit status there is nothing true to say, so nothing is shown rather than "In stock".
  const known = quantity === undefined || (typeof quantity === "number" && Number.isFinite(quantity));
  if (!known && statusProp === undefined) return null;
  const count = known ? quantity : undefined;
  const status = statusProp ?? resolveStockStatus(count, lowThreshold);
  // gauge: 5 ticks; stock above twice the threshold fills them all
  const filled =
    status === "out" ? 0 : count === undefined ? (status === "low" ? 1 : 5) : Math.max(1, Math.min(5, Math.ceil((count / (lowThreshold * 2)) * 5)));

  return (
    <p
      data-slot="stock-indicator"
      data-status={status}
      data-variant={variant}
      className={cn("inline-flex items-center gap-2 text-body-sm text-foreground", className)}
      {...props}
    >
      {variant === "gauge" ? (
        <span data-slot="stock-indicator-gauge" aria-hidden="true" className={cn("inline-flex h-3 items-end gap-0.5", tone[status])}>
          {Array.from({ length: 5 }, (_, i) => (
            <span
              key={i}
              className={cn("w-1 rounded-full", i < filled ? "bg-current" : "bg-foreground/25")}
              style={{ height: `${50 + i * 12.5}%` }}
            />
          ))}
        </span>
      ) : icon ? (
        <span
          data-slot="stock-indicator-icon"
          aria-hidden="true"
          className={cn(
            "inline-flex shrink-0 [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-4 [&_[data-icon]]:text-[1rem] [&_[data-icon]]:leading-none [&_img]:size-4",
            status === "low" ? "text-foreground" : tone[status],
          )}
        >
          {icon}
        </span>
      ) : (
        <span
          data-slot="stock-indicator-dot"
          aria-hidden="true"
          className={cn(
            "size-2 shrink-0 rounded-full",
            status === "out" ? "border border-muted-foreground" : "bg-current",
            tone[status],
          )}
        />
      )}
      <span data-slot="stock-indicator-label" className={cn(status === "out" && "text-muted-foreground")}>
        {children ?? defaultCopy(status, count)}
      </span>
    </p>
  );
}
