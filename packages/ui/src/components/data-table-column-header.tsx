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
import { useLocale } from "./locale-provider.tsx";
import { isConditionActive, useDataTable, useDataTableLabels } from "./data-table-core.tsx";
import { DataTableFilterEditor } from "./data-table-faceted-filter.tsx";

/** Strings of a column heading, its menu and its resize handle. */
export interface DataTableColumnHeaderLabels {
  sortHint: string;
  sortLevel: (level: number) => string;
  filtered: string;
  pinnedIcon: (side: "left" | "right") => string;
  columnOptions: (column: string) => string;
  sortAscending: string;
  sortDescending: string;
  removeSort: string;
  editFilter: string;
  filterMenu: string;
  ungroup: string;
  groupBy: string;
  pinStart: string;
  pinEnd: string;
  unpin: string;
  moveLeft: string;
  moveRight: string;
  hideColumn: string;
  filterColumn: (column: string) => string;
  resize: (column: string) => string;
}

export const defaultDataTableColumnHeaderLabels: DataTableColumnHeaderLabels = {
  sortHint: "Click to sort, Shift+click to add a sort level",
  sortLevel: (level) => `, sort level ${level}`,
  filtered: "Filtered",
  pinnedIcon: (side) => `Pinned ${side}`,
  columnOptions: (column) => `${column} column options`,
  sortAscending: "Sort ascending",
  sortDescending: "Sort descending",
  removeSort: "Remove sort",
  editFilter: "Edit filter…",
  filterMenu: "Filter…",
  ungroup: "Ungroup",
  groupBy: "Group by this column",
  pinStart: "Pin to start",
  pinEnd: "Pin to end",
  unpin: "Unpin",
  moveLeft: "Move left",
  moveRight: "Move right",
  hideColumn: "Hide column",
  filterColumn: (column) => `Filter ${column}`,
  resize: (column) => `Resize ${column}`,
};

export interface DataTableColumnHeaderProps extends React.ComponentProps<"div"> {
  /** The column id. */
  column: string;
  /** Show the column menu (sort, filter, pin, move, group, hide). Default true. */
  menu?: boolean;
  /** Strings, for translation; the table's `labels` apply too. */
  labels?: Partial<DataTableColumnHeaderLabels>;
}

/**
 * A column heading that sorts on click (Shift+click adds a sort level), with
 * a menu for everything else. Multi-level sorts show their order as 1, 2, 3.
 */
export function DataTableColumnHeader({ column: columnId, menu = true, labels, className, ...props }: DataTableColumnHeaderProps) {
  const table = useDataTable();
  const t = useDataTableLabels(defaultDataTableColumnHeaderLabels, labels);
  // moveLeft / moveRight name the visual side: in right-to-left text the column moves toward the start on the right.
  const rtl = useLocale().dir === "rtl";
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
              title={t.sortHint}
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
                  <span className="sr-only">{t.sortLevel(sortIndex + 1)}</span>
                </span>
              ) : null}
            </button>
          ) : (
            <span className="inline-flex min-w-0 items-center">{label}</span>
          )}
          {filtered ? <FilterIcon aria-label={t.filtered} role="img" className="size-3 shrink-0 text-foreground" /> : null}
          {column.pinned ? <PinIcon aria-label={t.pinnedIcon(column.pinned)} role="img" className="size-3 shrink-0 text-muted-foreground" /> : null}
          {menu ? (
            <DropdownMenu>
              <DropdownMenuTrigger
                data-slot="data-table-column-menu"
                aria-label={t.columnOptions(column.label)}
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
                      <ArrowUpIcon /> {t.sortAscending}
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => table.setSortFor(columnId, "desc")}>
                      <ArrowDownIcon /> {t.sortDescending}
                    </DropdownMenuItem>
                    {direction ? (
                      <DropdownMenuItem onSelect={() => table.setSortFor(columnId, null)}>
                        <CloseIcon /> {t.removeSort}
                      </DropdownMenuItem>
                    ) : null}
                    <DropdownMenuSeparator />
                  </>
                ) : null}
                {column.canFilter ? (
                  <DropdownMenuItem onSelect={() => (openFilterNext.current = true)}>
                    <FilterIcon /> {filtered ? t.editFilter : t.filterMenu}
                  </DropdownMenuItem>
                ) : null}
                {column.canGroup ? (
                  <DropdownMenuItem onSelect={() => table.toggleGrouping(columnId)}>
                    <GroupIcon /> {grouped ? t.ungroup : t.groupBy}
                  </DropdownMenuItem>
                ) : null}
                {column.canFilter || column.canGroup ? <DropdownMenuSeparator /> : null}
                {column.canPin ? (
                  <>
                    {column.pinned !== "left" ? (
                      <DropdownMenuItem onSelect={() => table.pinColumn(columnId, "left")}>
                        <PinIcon /> {t.pinStart}
                      </DropdownMenuItem>
                    ) : null}
                    {column.pinned !== "right" ? (
                      <DropdownMenuItem onSelect={() => table.pinColumn(columnId, "right")}>
                        <PinIcon /> {t.pinEnd}
                      </DropdownMenuItem>
                    ) : null}
                    {column.pinned ? (
                      <DropdownMenuItem onSelect={() => table.pinColumn(columnId, false)}>
                        <CloseIcon /> {t.unpin}
                      </DropdownMenuItem>
                    ) : null}
                  </>
                ) : null}
                {column.canReorder ? (
                  <>
                    <DropdownMenuItem disabled={at <= 0} onSelect={() => table.moveColumn(columnId, -1)}>
                      <ArrowLeftIcon className="rtl:rotate-180" /> {rtl ? t.moveRight : t.moveLeft}
                    </DropdownMenuItem>
                    <DropdownMenuItem disabled={at >= order.length - 1} onSelect={() => table.moveColumn(columnId, 1)}>
                      <ArrowRightIcon className="rtl:rotate-180" /> {rtl ? t.moveLeft : t.moveRight}
                    </DropdownMenuItem>
                  </>
                ) : null}
                {column.canHide ? (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem disabled={table.visibleColumns.length <= 1} onSelect={() => table.setColumnVisible(columnId, false)}>
                      <EyeOffIcon /> {t.hideColumn}
                    </DropdownMenuItem>
                  </>
                ) : null}
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null}
        </div>
      </PopoverAnchor>
      <PopoverContent align={end ? "end" : "start"} className="w-64 p-2 normal-case" aria-label={t.filterColumn(column.label)}>
        <DataTableFilterEditor column={columnId} />
      </PopoverContent>
    </Popover>
  );
}

export interface DataTableColumnResizerProps extends React.ComponentProps<"div"> {
  column: string;
  /** Strings, for translation; the table's `labels` apply too. */
  labels?: Partial<DataTableColumnHeaderLabels>;
}

/**
 * The drag edge on a header. Also a focusable separator: Left/Right resize by
 * 16 px (Shift: 64), Home/End jump to the limits, Enter or double-click resets.
 */
export function DataTableColumnResizer({ column: columnId, labels, className, ...props }: DataTableColumnResizerProps) {
  const table = useDataTable();
  const t = useDataTableLabels(defaultDataTableColumnHeaderLabels, labels);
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
      aria-label={t.resize(column.label)}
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
