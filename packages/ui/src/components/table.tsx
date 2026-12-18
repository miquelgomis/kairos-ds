"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { scrollRegionFocus, useScrollRegion } from "./scroll-area.tsx";

export interface TableProps extends React.ComponentProps<"table"> {
  /** Props for the scroll container that wraps the table (overflow, max height, sticky headers). */
  containerProps?: React.ComponentProps<"div">;
  /** Row height. Default "comfortable". */
  density?: "compact" | "comfortable";
  /** Alternate row tint. */
  striped?: boolean;
  /** Vertical rules between columns. */
  bordered?: boolean;
  /** Keep the header visible while the container scrolls (give containerProps a max height). */
  stickyHeader?: boolean;
  /** Keep the first column visible while the table scrolls sideways. */
  stickyFirstColumn?: boolean;
  /** Draw the table as a card: rounded, bordered, on the card surface. */
  framed?: boolean;
  /**
   * "scroll" (default) scrolls sideways on narrow containers. "stack" turns
   * each row into a card of label/value pairs below 40rem of container width;
   * give each TableCell a `label`.
   */
  responsive?: "scroll" | "stack";
  /**
   * Name of the scroll container while the table overflows it. The container then becomes a
   * focusable region so keyboard users can scroll it. Default: the caption, else the table's aria-label.
   */
  scrollLabel?: string;
}

/** One ref callback that fills both refs. */
function mergeRefs<T>(...refs: (React.Ref<T> | undefined)[]): React.RefCallback<T> {
  return (node) => {
    for (const ref of refs) {
      if (typeof ref === "function") ref(node);
      else if (ref) (ref as React.RefObject<T | null>).current = node;
    }
  };
}

// Row fills are painted on the cells through --row-bg so sticky cells (which must be opaque)
// tint exactly like the rest of the row. --table-surface is the colour under the table.

/**
 * A semantic table. The wrapper scrolls horizontally on narrow screens so the
 * table never breaks the page. Density, stripes, rules, a sticky header, a
 * sticky first column, a card frame and a stacked mobile layout are opt-in.
 */
export function Table({
  className,
  containerProps,
  density = "comfortable",
  striped = false,
  bordered = false,
  stickyHeader = false,
  stickyFirstColumn = false,
  framed = false,
  responsive = "scroll",
  scrollLabel,
  ...props
}: TableProps) {
  const { className: containerClassName, ref: containerRef, ...container } = containerProps ?? {};
  const ownRef = React.useRef<HTMLDivElement>(null);
  const setRef = React.useMemo(() => mergeRefs(ownRef, containerRef), [containerRef]);
  const region = useScrollRegion(ownRef, { label: scrollLabel ?? props["aria-label"] });
  return (
    <div
      ref={setRef}
      data-slot="table-container"
      data-framed={framed || undefined}
      {...region}
      className={cn(
        "@container/table relative w-full overflow-x-auto overscroll-x-contain [--table-surface:var(--color-background)]",
        scrollRegionFocus,
        framed && "rounded-2xl border border-border bg-card text-card-foreground [--table-surface:var(--color-card)]",
        containerClassName,
      )}
      {...container}
    >
      <table
        data-slot="table"
        data-density={density}
        data-striped={striped || undefined}
        data-bordered={bordered || undefined}
        data-sticky-header={stickyHeader || undefined}
        data-sticky-column={stickyFirstColumn || undefined}
        data-responsive={responsive}
        className={cn(
          "group/table w-full caption-bottom border-separate border-spacing-0 text-body-sm tabular-nums",
          // Sticky first column: opaque cells with a rule on their trailing edge.
          "data-sticky-column:[&_tr>:first-child]:sticky data-sticky-column:[&_tr>:first-child]:start-0 data-sticky-column:[&_tr>:first-child]:z-[1]",
          "data-sticky-column:[&_tr>:first-child]:border-e data-sticky-column:[&_tr>:first-child]:border-e-border",
          "data-sticky-column:[&_tr>:first-child]:bg-[var(--row-bg,var(--table-surface))] data-sticky-column:[&_thead_tr>:first-child]:z-[3]",
          // Stacked: below 40rem each row becomes a card of label/value pairs.
          "data-[responsive=stack]:@max-[40rem]/table:block data-[responsive=stack]:@max-[40rem]/table:[&_tbody]:grid data-[responsive=stack]:@max-[40rem]/table:[&_tbody]:gap-2",
          "data-[responsive=stack]:@max-[40rem]/table:[&_thead]:sr-only data-[responsive=stack]:@max-[40rem]/table:[&_tfoot]:block",
          "data-[responsive=stack]:@max-[40rem]/table:[&_tr>:first-child]:static data-[responsive=stack]:@max-[40rem]/table:[&_tr>:first-child]:border-e-0",
          "data-[responsive=stack]:@max-[40rem]/table:[&_caption]:block",
          className,
        )}
        {...props}
      />
    </div>
  );
}

export function TableHeader({ className, ...props }: React.ComponentProps<"thead">) {
  return (
    <thead
      data-slot="table-header"
      className={cn(
        "[&_th]:border-b [&_th]:border-border",
        "group-data-sticky-header/table:sticky group-data-sticky-header/table:top-0 group-data-sticky-header/table:z-[2] group-data-sticky-header/table:[&_th]:bg-(--table-surface)",
        className,
      )}
      {...props}
    />
  );
}

export function TableBody({ className, ...props }: React.ComponentProps<"tbody">) {
  return <tbody data-slot="table-body" className={cn("[&>tr:last-child>td]:border-b-0", className)} {...props} />;
}

export function TableFooter({ className, ...props }: React.ComponentProps<"tfoot">) {
  return (
    <tfoot
      data-slot="table-footer"
      className={cn("font-semibold [&_td]:border-t [&_td]:border-border [&_th]:border-t [&_th]:border-border", className)}
      {...props}
    />
  );
}

export function TableRow({ className, ...props }: React.ComponentProps<"tr">) {
  return (
    <tr
      data-slot="table-row"
      className={cn(
        "group/row [&>td]:border-b [&>td]:border-border [&>td]:bg-[var(--row-bg,transparent)] [&>td]:transition-colors [&>td]:motion-hover",
        "group-data-striped/table:[tbody>&:nth-child(even)]:[--row-bg:color-mix(in_oklab,var(--color-foreground)_4%,var(--table-surface))]",
        "[tbody>&]:hover:[--row-bg:var(--color-raised)]",
        // selected: a firmer neutral tone and the pink mark on the leading edge
        "data-[state=selected]:[--row-bg:color-mix(in_oklab,var(--color-foreground)_9%,var(--table-surface))] data-[state=selected]:[&>:first-child]:shadow-[inset_3px_0_0_var(--color-primary)]",
        "forced-colors:data-[state=selected]:[&>td]:forced-color-adjust-none forced-colors:data-[state=selected]:[&>td]:bg-[Highlight] forced-colors:data-[state=selected]:[&>td]:text-[HighlightText]",
        // stacked card
        "group-data-[responsive=stack]/table:@max-[40rem]/table:grid group-data-[responsive=stack]/table:@max-[40rem]/table:gap-1.5 group-data-[responsive=stack]/table:@max-[40rem]/table:rounded-xl group-data-[responsive=stack]/table:@max-[40rem]/table:border group-data-[responsive=stack]/table:@max-[40rem]/table:border-border group-data-[responsive=stack]/table:@max-[40rem]/table:bg-[var(--row-bg,var(--table-surface))] group-data-[responsive=stack]/table:@max-[40rem]/table:p-4",
        "group-data-[responsive=stack]/table:@max-[40rem]/table:[&>td]:border-0 group-data-[responsive=stack]/table:@max-[40rem]/table:[&>td]:bg-transparent",
        className,
      )}
      {...props}
    />
  );
}

const iconHost =
  "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-4";

export function TableHead({ className, ...props }: React.ComponentProps<"th">) {
  return (
    <th
      data-slot="table-head"
      className={cn(
        "h-10 px-3 text-left align-middle whitespace-nowrap text-caption font-semibold text-muted-foreground group-data-[density=compact]/table:h-8",
        "rtl:text-right [&:has([role=checkbox])]:w-8 [&:has([role=checkbox])]:pr-0",
        "group-data-bordered/table:border-r group-data-bordered/table:border-border group-data-bordered/table:last:border-r-0",
        iconHost,
        className,
      )}
      {...props}
    />
  );
}

export interface TableCellProps extends React.ComponentProps<"td"> {
  /** The column name, shown next to the value when the table stacks into cards. */
  label?: string;
}

export function TableCell({ className, label, ...props }: TableCellProps) {
  return (
    <td
      data-slot="table-cell"
      data-label={label}
      className={cn(
        "px-3 py-3 align-middle group-data-[density=compact]/table:py-1.5 [&:has([role=checkbox])]:w-8 [&:has([role=checkbox])]:pr-0",
        "group-data-bordered/table:border-r group-data-bordered/table:border-border group-data-bordered/table:last:border-r-0",
        iconHost,
        // stacked: label on the left, value on the right
        "group-data-[responsive=stack]/table:@max-[40rem]/table:flex group-data-[responsive=stack]/table:@max-[40rem]/table:items-baseline group-data-[responsive=stack]/table:@max-[40rem]/table:justify-between group-data-[responsive=stack]/table:@max-[40rem]/table:gap-4 group-data-[responsive=stack]/table:@max-[40rem]/table:p-0 group-data-[responsive=stack]/table:@max-[40rem]/table:text-right",
        "group-data-[responsive=stack]/table:@max-[40rem]/table:data-label:before:content-[attr(data-label)] group-data-[responsive=stack]/table:@max-[40rem]/table:before:text-start group-data-[responsive=stack]/table:@max-[40rem]/table:before:font-sans group-data-[responsive=stack]/table:@max-[40rem]/table:before:text-caption group-data-[responsive=stack]/table:@max-[40rem]/table:before:text-muted-foreground",
        "group-data-[responsive=stack]/table:@max-[40rem]/table:first:pb-1 group-data-[responsive=stack]/table:@max-[40rem]/table:first:text-start group-data-[responsive=stack]/table:@max-[40rem]/table:first:font-display group-data-[responsive=stack]/table:@max-[40rem]/table:first:text-heading-4 group-data-[responsive=stack]/table:@max-[40rem]/table:first:before:hidden",
        className,
      )}
      {...props}
    />
  );
}

export function TableCaption({ className, ...props }: React.ComponentProps<"caption">) {
  return <caption data-slot="table-caption" className={cn("mt-3 px-3 pb-3 text-start text-body-sm text-pretty text-muted-foreground", className)} {...props} />;
}
