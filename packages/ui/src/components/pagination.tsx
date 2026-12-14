import * as React from "react";
import { cn } from "../lib/cn.ts";
import { Slot } from "../lib/slot.tsx";
import { ChevronLeftIcon, ChevronRightIcon, MoreHorizontalIcon } from "../lib/icons.tsx";

export function Pagination({ className, "aria-label": label = "Pagination", ...props }: React.ComponentProps<"nav">) {
  return (
    <nav
      data-slot="pagination"
      aria-label={label}
      className={cn("mx-auto flex w-full justify-center", className)}
      {...props}
    />
  );
}

export function PaginationContent({ className, ...props }: React.ComponentProps<"ul">) {
  return <ul data-slot="pagination-content" className={cn("flex flex-row flex-wrap items-center justify-center gap-0.5 sm:gap-1", className)} {...props} />;
}

export function PaginationItem(props: React.ComponentProps<"li">) {
  return <li data-slot="pagination-item" {...props} />;
}

export interface PaginationLinkProps extends React.ComponentProps<"a"> {
  isActive?: boolean;
  size?: "default" | "icon";
  /** Render your router's link component with these styles. */
  asChild?: boolean;
}

export function PaginationLink({ className, isActive, size = "icon", asChild = false, ...props }: PaginationLinkProps) {
  const Comp = asChild ? Slot : "a";
  return (
    <Comp
      data-slot="pagination-link"
      data-active={isActive || undefined}
      aria-current={isActive ? "page" : undefined}
      className={cn(
        "inline-flex h-9 items-center justify-center gap-1.5 rounded-full text-label tabular-nums whitespace-nowrap select-none",
        "pressable hover:bg-accent hover:text-accent-foreground focus-ring",
        "aria-disabled:pointer-events-none aria-disabled:opacity-50",
        // the current page: the pink selected pill
        "data-active:bg-highlight data-active:text-highlight-foreground data-active:hover:bg-highlight",
        size === "icon" ? "min-w-9 px-2 max-sm:h-8 max-sm:min-w-8 max-sm:px-1.5" : "px-3.5 max-sm:h-8",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        "[&_[data-icon]]:pointer-events-none [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-4",
        className,
      )}
      {...props}
    />
  );
}

export function PaginationPrevious({ className, children = "Previous", ...props }: PaginationLinkProps) {
  return (
    <PaginationLink
      data-slot="pagination-previous"
      aria-label="Go to previous page"
      size="default"
      className={cn("ps-2.5 max-sm:min-w-8 max-sm:px-0", className)}
      {...props}
    >
      <ChevronLeftIcon aria-hidden className="rtl:rotate-180" />
      <span className="hidden sm:block">{children}</span>
    </PaginationLink>
  );
}

export function PaginationNext({ className, children = "Next", ...props }: PaginationLinkProps) {
  return (
    <PaginationLink
      data-slot="pagination-next"
      aria-label="Go to next page"
      size="default"
      className={cn("pe-2.5 max-sm:min-w-8 max-sm:px-0", className)}
      {...props}
    >
      <span className="hidden sm:block">{children}</span>
      <ChevronRightIcon aria-hidden className="rtl:rotate-180" />
    </PaginationLink>
  );
}

export function PaginationEllipsis({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="pagination-ellipsis"
      aria-hidden="true"
      className={cn("flex size-9 items-center justify-center text-muted-foreground max-sm:size-8", className)}
      {...props}
    >
      <MoreHorizontalIcon className="size-4" />
    </span>
  );
}

export type PaginationRangeItem = number | "start-ellipsis" | "end-ellipsis";

/**
 * The pages to show for `page` of `total`: first, last, `siblings` either
 * side of the current page, and ellipses for the gaps. The length is stable
 * (2 × siblings + 5 once total is large enough), so the control never jumps.
 */
export function getPaginationRange(page: number, total: number, siblings = 1): PaginationRangeItem[] {
  const slots = siblings * 2 + 5;
  const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
  if (total <= slots) return range(1, total);
  const current = Math.min(Math.max(page, 1), total);
  const left = Math.max(current - siblings, 1);
  const right = Math.min(current + siblings, total);
  const showLeft = left > 3;
  const showRight = right < total - 2;
  if (!showLeft) return [...range(1, slots - 2), "end-ellipsis", total];
  if (!showRight) return [1, "start-ellipsis", ...range(total - (slots - 3), total)];
  return [1, "start-ellipsis", ...range(left, right), "end-ellipsis", total];
}
