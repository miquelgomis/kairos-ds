"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { announce } from "../lib/announce.ts";
import { formatNumber } from "../lib/format.ts";
import { CloseIcon } from "../lib/icons.tsx";
import { Button } from "./button.tsx";
import { useDataTable } from "./data-table-core.tsx";

export interface DataTableBulkActionsProps<TRow = unknown> extends Omit<React.ComponentProps<"div">, "children"> {
  /** Actions for the selected rows. Call `clear` when an action is done. */
  children: (selected: TRow[], clear: () => void) => React.ReactNode;
  /**
   * "floating" sits at the bottom of the table; "bar" pins to the bottom of
   * the viewport (the default on narrow containers). Default "floating".
   */
  placement?: "floating" | "bar";
}

/**
 * Appears when rows are selected: how many, what you can do with them, and a
 * way out. Offers "Select all N" when only the current page is selected.
 */
export function DataTableBulkActions<TRow = unknown>({ children, placement = "floating", className, ...props }: DataTableBulkActionsProps<TRow>) {
  const table = useDataTable<TRow>();
  const count = table.state.selection.length;
  const total = table.viewRows.length;
  const announced = React.useRef(false);
  React.useEffect(() => {
    if (count > 0 && !announced.current) announce("Bulk actions available below the table");
    announced.current = count > 0;
  }, [count]);
  if (count === 0) return null;
  const n = (v: number) => formatNumber(v, table.locale);
  return (
    <div
      data-slot="data-table-bulk-actions"
      data-placement={placement}
      role="toolbar"
      aria-label={`${count} selected`}
      className={cn(
        "z-30 flex animate-snap-in items-center gap-2 rounded-full border border-border bg-popover py-1.5 ps-3 pe-1.5 text-popover-foreground shadow-lg",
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
        <span className="text-foreground">{n(count)}</span> <span className="text-muted-foreground">selected</span>
      </span>
      {count < total && table.options.manual !== true ? (
        <Button variant="link" size="sm" className="hidden text-caption @lg/dt:inline-flex" onClick={table.selectAllInView}>
          Select all {n(total)}
        </Button>
      ) : null}
      <span aria-hidden="true" className="h-5 w-px shrink-0 bg-border" />
      <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto">{children(table.selectedRows, table.clearSelection)}</div>
      <Button variant="ghost" size="icon" className="size-8 shrink-0 pointer-coarse:size-11" aria-label="Clear selection" onClick={table.clearSelection}>
        <CloseIcon />
      </Button>
    </div>
  );
}
