import { omit } from "../lib/omit.ts";
import * as React from "react";
import { cn } from "../lib/cn.ts";
import { Slot, slottable } from "../lib/slot.tsx";
import { ChevronLeftIcon, ChevronRightIcon, MoreHorizontalIcon } from "../lib/icons.tsx";

export interface PaginationLabels {
  /** The landmark's name; an aria-label prop wins. */
  pagination: string;
  previous: string;
  next: string;
  goToPrevious: string;
  goToNext: string;
}

export const defaultPaginationLabels: PaginationLabels = {
  pagination: "Pagination",
  previous: "Previous",
  next: "Next",
  goToPrevious: "Go to previous page",
  goToNext: "Go to next page",
};

export function Pagination({
  className,
  "aria-label": label,
  labels,
  ...props
}: React.ComponentProps<"nav"> & { /** Strings, for translation (uses `pagination`). */ labels?: Partial<PaginationLabels> }) {
  return (
    <nav
      data-slot="pagination"
      aria-label={label ?? labels?.pagination ?? defaultPaginationLabels.pagination}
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
  /** Strings, for translation (Previous and Next use them). Defaults in defaultPaginationLabels. */
  labels?: Partial<PaginationLabels>;
}

export function PaginationLink(allProps: PaginationLinkProps) {
  // labels only reach Previous and Next, which pass the rest on to this link.
  const { className, isActive, size = "icon", asChild = false, ...props } = omit(allProps, ["labels"]);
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

/**
 * With asChild the caller's link is the element and the label and chevron land inside it,
 * so the visible label is the link's own text or, when it has none, the default.
 */
function stepLabel(asChild: boolean | undefined, children: React.ReactNode, fallback: string): React.ReactNode {
  if (!asChild) return children ?? fallback;
  const own = React.isValidElement<{ children?: React.ReactNode }>(children) ? children.props.children : undefined;
  return own == null ? fallback : null;
}

export function PaginationPrevious({ className, children, labels, ...props }: PaginationLinkProps) {
  const t = { ...defaultPaginationLabels, ...labels };
  const label = stepLabel(props.asChild, children, t.previous);
  return (
    <PaginationLink
      data-slot="pagination-previous"
      aria-label={t.goToPrevious}
      size="default"
      className={cn("ps-2.5 max-sm:min-w-8 max-sm:px-0", className)}
      {...props}
    >
      <ChevronLeftIcon aria-hidden className="rtl:rotate-180" />
      {label != null && <span className="hidden sm:block">{label}</span>}
      {props.asChild ? slottable(true, children) : null}
    </PaginationLink>
  );
}

export function PaginationNext({ className, children, labels, ...props }: PaginationLinkProps) {
  const t = { ...defaultPaginationLabels, ...labels };
  const label = stepLabel(props.asChild, children, t.next);
  return (
    <PaginationLink
      data-slot="pagination-next"
      aria-label={t.goToNext}
      size="default"
      className={cn("pe-2.5 max-sm:min-w-8 max-sm:px-0", className)}
      {...props}
    >
      {label != null && <span className="hidden sm:block">{label}</span>}
      {props.asChild ? slottable(true, children) : null}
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
export function getPaginationRange(page: number, totalPages: number, siblingCount = 1): PaginationRangeItem[] {
  // A total that is not a finite page count (NaN from a missing count, Infinity) has no pages to
  // show, rather than inventing "NaN" or "Infinity" links; bad siblings fall back to the default.
  if (!Number.isFinite(totalPages) || totalPages < 1) return [];
  const total = Math.floor(totalPages);
  const siblings = Number.isFinite(siblingCount) && siblingCount >= 0 ? Math.floor(siblingCount) : 1;
  const slots = siblings * 2 + 5;
  const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
  if (total <= slots) return range(1, total);
  const current = Math.min(Math.max(Number.isFinite(page) ? page : 1, 1), total);
  const left = Math.max(current - siblings, 1);
  const right = Math.min(current + siblings, total);
  const showLeft = left > 3;
  const showRight = right < total - 2;
  if (!showLeft) return [...range(1, slots - 2), "end-ellipsis", total];
  if (!showRight) return [1, "start-ellipsis", ...range(total - (slots - 3), total)];
  return [1, "start-ellipsis", ...range(left, right), "end-ellipsis", total];
}
