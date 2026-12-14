"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import {
  ArrowDownIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowUpIcon,
  ChevronsUpDownIcon,
  CloseIcon,
  EyeOffIcon,
  FilterIcon,
  GroupIcon,
  MoreHorizontalIcon,
  PinIcon,
} from "../lib/icons.tsx";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./dropdown-menu.tsx";
import { Popover, PopoverAnchor, PopoverContent } from "./popover.tsx";
import { isConditionActive, useDataTable } from "./data-table-core.tsx";
import { DataTableFilterEditor } from "./data-table-faceted-filter.tsx";

export interface DataTableColumnHeaderProps extends React.ComponentProps<"div"> {
  /** The column id. */
  column: string;
  /** Show the column menu (sort, filter, pin, move, group, hide). Default true. */
  menu?: boolean;
}

/**
 * A column heading that sorts on click (Shift+click adds a sort level), with
 * a menu for everything else. Multi-level sorts show their order as 1, 2, 3.
 */
export function DataTableColumnHeader({ column: columnId, menu = true, className, ...props }: DataTableColumnHeaderProps) {
  const table = useDataTable();
  const column = table.getColumn(columnId);
  const [filterOpen, setFilterOpen] = React.useState(false);
  const openFilterNext = React.useRef(false);
  if (!column) return null;
  const direction = table.getSortDirection(columnId);
  const sortIndex = table.getSortIndex(columnId);
  const multi = table.state.sort.length > 1;
  const filter = table.getColumnFilter(columnId);
  const filtered = Boolean(filter && isConditionActive(filter));
  const grouped = table.state.grouping.includes(columnId);
  const end = column.align === "end";
  const order = table.columns.map((c) => c.id);
  const at = order.indexOf(columnId);

  const label = (
    <span className="truncate">{column.header}</span>
  );
  const sortGlyph = direction === "asc" ? <ArrowUpIcon className="size-3 shrink-0" /> : direction === "desc" ? <ArrowDownIcon className="size-3 shrink-0" /> : <ChevronsUpDownIcon className="size-3 shrink-0 opacity-40" />;

  return (
    <Popover open={filterOpen} onOpenChange={setFilterOpen}>
      <PopoverAnchor asChild>
        <div
          data-slot="data-table-column-header"
          data-sorted={direction}
          className={cn("group/header flex min-w-0 items-center gap-0.5", end && "flex-row-reverse", className)}
          {...props}
        >
          {column.canSort ? (
            <button
              type="button"
              data-slot="data-table-sort"
              data-state={direction ?? "none"}
              onClick={(e) => table.toggleSort(columnId, e.shiftKey || e.metaKey)}
              title="Click to sort, Shift+click to add a sort level"
              className={cn(
                "-mx-1.5 inline-flex min-w-0 items-center gap-1 rounded-full px-1.5 py-1",
                "transition-colors motion-hover hover:bg-accent hover:text-foreground pressable focus-ring",
                "pointer-coarse:min-h-11",
                direction && "text-foreground",
                end && "flex-row-reverse",
              )}
            >
              {label}
              {sortGlyph}
              {direction && multi ? (
                <span data-slot="data-table-sort-index" className="grid size-4 place-content-center rounded-full bg-foreground text-caption font-semibold leading-none tabular-nums text-background">
                  {sortIndex + 1}
                  <span className="sr-only">, sort level {sortIndex + 1}</span>
                </span>
              ) : null}
            </button>
          ) : (
            <span className="inline-flex min-w-0 items-center">{label}</span>
          )}
          {filtered ? <FilterIcon aria-label="Filtered" role="img" className="size-3 shrink-0 text-foreground" /> : null}
          {column.pinned ? <PinIcon aria-label={`Pinned ${column.pinned}`} role="img" className="size-3 shrink-0 text-muted-foreground" /> : null}
          {menu ? (
            <DropdownMenu>
              <DropdownMenuTrigger
                data-slot="data-table-column-menu"
                aria-label={`${column.label} column options`}
                className={cn(
                  "ml-auto grid size-6 shrink-0 place-content-center rounded-full text-muted-foreground pressable",
                  "opacity-0 transition-opacity motion-hover group-hover/header:opacity-100 focus-visible:opacity-100 data-[state=open]:opacity-100",
                  "hover:bg-accent hover:text-foreground focus-ring",
                  "pointer-coarse:size-11 pointer-coarse:opacity-100",
                  end && "mr-auto ml-0",
                )}
              >
                <MoreHorizontalIcon className="size-4" />
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align={end ? "end" : "start"}
                className="min-w-48"
                onCloseAutoFocus={(e) => {
                  // Opening the filter: let the popover take focus instead of the trigger.
                  if (openFilterNext.current) {
                    e.preventDefault();
                    openFilterNext.current = false;
                    setFilterOpen(true);
                  }
                }}
              >
                {column.canSort ? (
                  <>
                    <DropdownMenuItem onSelect={() => table.setSortFor(columnId, "asc")}>
                      <ArrowUpIcon /> Sort ascending
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => table.setSortFor(columnId, "desc")}>
                      <ArrowDownIcon /> Sort descending
                    </DropdownMenuItem>
                    {direction ? (
                      <DropdownMenuItem onSelect={() => table.setSortFor(columnId, null)}>
                        <CloseIcon /> Remove sort
                      </DropdownMenuItem>
                    ) : null}
                    <DropdownMenuSeparator />
                  </>
                ) : null}
                {column.canFilter ? (
                  <DropdownMenuItem onSelect={() => (openFilterNext.current = true)}>
                    <FilterIcon /> {filtered ? "Edit filter…" : "Filter…"}
                  </DropdownMenuItem>
                ) : null}
                {column.canGroup ? (
                  <DropdownMenuItem onSelect={() => table.toggleGrouping(columnId)}>
                    <GroupIcon /> {grouped ? "Ungroup" : "Group by this column"}
                  </DropdownMenuItem>
                ) : null}
                {column.canFilter || column.canGroup ? <DropdownMenuSeparator /> : null}
                {column.canPin ? (
                  <>
                    {column.pinned !== "left" ? (
                      <DropdownMenuItem onSelect={() => table.pinColumn(columnId, "left")}>
                        <PinIcon /> Pin to start
                      </DropdownMenuItem>
                    ) : null}
                    {column.pinned !== "right" ? (
                      <DropdownMenuItem onSelect={() => table.pinColumn(columnId, "right")}>
                        <PinIcon /> Pin to end
                      </DropdownMenuItem>
                    ) : null}
                    {column.pinned ? (
                      <DropdownMenuItem onSelect={() => table.pinColumn(columnId, false)}>
                        <CloseIcon /> Unpin
                      </DropdownMenuItem>
                    ) : null}
                  </>
                ) : null}
                {column.canReorder ? (
                  <>
                    <DropdownMenuItem disabled={at <= 0} onSelect={() => table.moveColumn(columnId, -1)}>
                      <ArrowLeftIcon className="rtl:rotate-180" /> Move left
                    </DropdownMenuItem>
                    <DropdownMenuItem disabled={at >= order.length - 1} onSelect={() => table.moveColumn(columnId, 1)}>
                      <ArrowRightIcon className="rtl:rotate-180" /> Move right
                    </DropdownMenuItem>
                  </>
                ) : null}
                {column.canHide ? (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem disabled={table.visibleColumns.length <= 1} onSelect={() => table.setColumnVisible(columnId, false)}>
                      <EyeOffIcon /> Hide column
                    </DropdownMenuItem>
                  </>
                ) : null}
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null}
        </div>
      </PopoverAnchor>
      <PopoverContent align={end ? "end" : "start"} className="w-64 p-2 normal-case" aria-label={`Filter ${column.label}`}>
        <DataTableFilterEditor column={columnId} />
      </PopoverContent>
    </Popover>
  );
}

export interface DataTableColumnResizerProps extends React.ComponentProps<"div"> {
  column: string;
}

/**
 * The drag edge on a header. Also a focusable separator: Left/Right resize by
 * 16 px (Shift: 64), Home/End jump to the limits, Enter or double-click resets.
 */
export function DataTableColumnResizer({ column: columnId, className, ...props }: DataTableColumnResizerProps) {
  const table = useDataTable();
  const column = table.getColumn(columnId);
  const start = React.useRef<{ x: number; w: number; rtl: boolean } | null>(null);
  const [active, setActive] = React.useState(false);
  if (!column?.canResize) return null;
  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
    const step = e.shiftKey ? 64 : 16;
    const grow = rtl ? "ArrowLeft" : "ArrowRight";
    const shrink = rtl ? "ArrowRight" : "ArrowLeft";
    let next: number | null = null;
    if (e.key === grow) next = column.width + step;
    else if (e.key === shrink) next = column.width - step;
    else if (e.key === "Home") next = column.minWidth;
    else if (e.key === "End") next = column.maxWidth;
    else if (e.key === "Enter") {
      e.preventDefault();
      table.resetColumnSize(columnId);
      return;
    }
    if (next !== null) {
      e.preventDefault();
      e.stopPropagation();
      table.resizeColumn(columnId, next);
    }
  };
  return (
    <div
      data-slot="data-table-column-resizer"
      data-state={active ? "active" : "idle"}
      role="separator"
      aria-orientation="vertical"
      aria-label={`Resize ${column.label}`}
      aria-valuenow={column.width}
      aria-valuemin={column.minWidth}
      aria-valuemax={column.maxWidth}
      tabIndex={0}
      onKeyDown={onKeyDown}
      onDoubleClick={() => table.resetColumnSize(columnId)}
      onPointerDown={(e) => {
        e.preventDefault();
        e.currentTarget.setPointerCapture?.(e.pointerId);
        start.current = { x: e.clientX, w: column.width, rtl: getComputedStyle(e.currentTarget).direction === "rtl" };
        setActive(true);
      }}
      onPointerMove={(e) => {
        if (!start.current) return;
        const dx = (e.clientX - start.current.x) * (start.current.rtl ? -1 : 1);
        table.resizeColumn(columnId, start.current.w + dx);
      }}
      onPointerUp={() => {
        start.current = null;
        setActive(false);
      }}
      onPointerCancel={() => {
        start.current = null;
        setActive(false);
      }}
      className={cn(
        "absolute inset-y-0 -right-1.5 z-10 flex w-3 cursor-col-resize touch-none justify-center outline-none rtl:right-auto rtl:-left-1.5",
        "after:h-full after:w-px after:bg-transparent after:transition-colors after:motion-hover",
        "hover:after:bg-border focus-visible:after:w-0.5 focus-visible:after:bg-ring data-[state=active]:after:bg-ring",
        className,
      )}
      {...props}
    />
  );
}
