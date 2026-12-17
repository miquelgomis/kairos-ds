"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { announce } from "../lib/announce.ts";
import { formatNumber } from "../lib/format.ts";
import { CloseIcon } from "../lib/icons.tsx";
import { Button } from "./button.tsx";
import { useDataTable, useDataTableLabels } from "./data-table-core.tsx";

/** Strings of the selection bar. */
export interface DataTableBulkActionsLabels {
  /** Announced once when the first row is selected. */
  bulkAvailable: string;
  /** The bar's name. */
  selectedCount: (n: number) => string;
  /** Visible count; `count` arrives formatted and styled. */
  selected: (count: React.ReactNode) => React.ReactNode;
  /** `count` is formatted. */
  selectAll: (count: string) => string;
  clearSelection: string;
}

export const defaultDataTableBulkActionsLabels: DataTableBulkActionsLabels = {
  bulkAvailable: "Bulk actions available below the table",
  selectedCount: (n) => `${n} selected`,
  selected: (count) => (
    <>
      {count} <span className="text-muted-foreground">selected</span>
    </>
  ),
  selectAll: (count) => `Select all ${count}`,
  clearSelection: "Clear selection",
};

export interface DataTableBulkActionsProps<TRow = unknown> extends Omit<React.ComponentProps<"div">, "children"> {
  /** Actions for the selected rows. Call `clear` when an action is done. */
  children: (selected: TRow[], clear: () => void) => React.ReactNode;
  /**
   * "floating" sits at the bottom of the table; "bar" pins to the bottom of
   * the viewport (the default on narrow containers). Default "floating".
   */
  placement?: "floating" | "bar";
  /** Strings, for translation; the table's `labels` apply too. */
  labels?: Partial<DataTableBulkActionsLabels>;
}

/**
 * Appears when rows are selected: how many, what you can do with them, and a
 * way out. Offers "Select all N" when only the current page is selected.
 */
export function DataTableBulkActions<TRow = unknown>({ children, placement = "floating", labels, className, ...props }: DataTableBulkActionsProps<TRow>) {
  const table = useDataTable<TRow>();
  const t = useDataTableLabels(defaultDataTableBulkActionsLabels, labels);
  const count = table.state.selection.length;
  const total = table.viewRows.length;
  const announced = React.useRef(false);
  // Read in the effect below, which runs on count only.
  const wording = React.useRef(t.bulkAvailable);
  React.useLayoutEffect(() => {
    wording.current = t.bulkAvailable;
  });
  React.useEffect(() => {
    if (count > 0 && !announced.current) announce(wording.current);
    announced.current = count > 0;
  }, [count]);
  if (count === 0) return null;
  const n = (v: number) => formatNumber(v, table.locale);
  return (
    <div
      data-slot="data-table-bulk-actions"
      data-placement={placement}
      role="toolbar"
      aria-label={t.selectedCount(count)}
      className={cn(
        "z-sticky flex animate-snap-in items-center gap-2 rounded-full border border-border bg-popover py-1.5 ps-3 pe-1.5 text-popover-foreground shadow-lg",
        "data-[placement=floating]:sticky data-[placement=floating]:bottom-3 data-[placement=floating]:mx-auto data-[placement=floating]:w-fit data-[placement=floating]:max-w-full",
        "data-[placement=bar]:fixed data-[placement=bar]:inset-x-2 data-[placement=bar]:bottom-[max(0.5rem,env(safe-area-inset-bottom))]",
        // On phones the floating bar becomes a bottom bar with full-size targets.
        "@max-xl/dt:fixed @max-xl/dt:inset-x-2 @max-xl/dt:bottom-[max(0.5rem,env(safe-area-inset-bottom))] @max-xl/dt:mx-0 @max-xl/dt:w-auto",
        "pointer-coarse:[&_button]:min-h-11",
        className,
      )}
      {...props}
    >
      <span className="shrink-0 text-label tabular-nums">
        {t.selected(<span className="text-foreground">{n(count)}</span>)}
      </span>
      {count < total && table.options.manual !== true ? (
        <Button variant="link" size="sm" className="hidden text-caption @lg/dt:inline-flex" onClick={table.selectAllInView}>
          {t.selectAll(n(total))}
        </Button>
      ) : null}
      <span aria-hidden="true" className="h-5 w-px shrink-0 bg-border" />
      <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto">{children(table.selectedRows, table.clearSelection)}</div>
      <Button variant="ghost" size="icon" className="size-8 shrink-0 pointer-coarse:size-11" aria-label={t.clearSelection} onClick={table.clearSelection}>
        <CloseIcon />
      </Button>
    </div>
  );
}
