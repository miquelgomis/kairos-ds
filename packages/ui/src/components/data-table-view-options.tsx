"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { ChevronDownIcon, ChevronUpIcon, DownloadIcon, GripIcon, PinIcon, SlidersIcon } from "../lib/icons.tsx";
import { Button } from "./button.tsx";
import { Checkbox } from "./checkbox.tsx";
import { controlClasses } from "./input.tsx";
import { Popover, PopoverContent, PopoverTrigger } from "./popover.tsx";
import { formatNumber } from "../lib/format.ts";
import { useDataTable, useDataTableLabels, type DataTableDensity, type DataTableLabelsInput } from "./data-table-core.tsx";

const sectionLabel = "text-caption font-medium text-muted-foreground";

/** Strings of the View menu. */
export interface DataTableViewOptionsLabels {
  view: string;
  /** `count` is formatted. */
  hiddenCount: (count: string) => string;
  columns: string;
  reset: string;
  pinnedIcon: (side: "left" | "right") => string;
  moveUp: (column: string) => string;
  moveDown: (column: string) => string;
  groupBySelect: string;
  noGrouping: string;
  density: string;
  densities: Record<DataTableDensity, string>;
  /** `count` is formatted; `n` decides the plural. */
  exportRows: (count: string, n: number) => string;
}

export const defaultDataTableViewOptionsLabels: DataTableViewOptionsLabels = {
  view: "View",
  hiddenCount: (count) => `${count} hidden`,
  columns: "Columns",
  reset: "Reset",
  pinnedIcon: (side) => `Pinned ${side}`,
  moveUp: (column) => `Move ${column} up`,
  moveDown: (column) => `Move ${column} down`,
  groupBySelect: "Group by",
  noGrouping: "No grouping",
  density: "Density",
  densities: { comfortable: "comfortable", compact: "compact" },
  exportRows: (count) => `Export ${count} rows as CSV`,
};

export interface DataTableViewOptionsProps extends Omit<React.ComponentProps<typeof Button>, "children"> {
  /** Show "Export CSV". Default true. */
  exportable?: boolean;
  /** File name for the export. */
  exportFilename?: string;
  /** Show the "Group by" select. Default true when a column can be grouped. */
  groupable?: boolean;
  /** Strings, for translation; the table's `labels` apply too. */
  labels?: DataTableLabelsInput<DataTableViewOptionsLabels>;
}

/**
 * The "View" menu: show, hide and reorder columns (drag, or the arrow
 * buttons), group rows, change density, export what is on screen as CSV.
 */
export function DataTableViewOptions({ exportable = true, exportFilename, groupable, labels, className, ...props }: DataTableViewOptionsProps) {
  const table = useDataTable();
  const t = useDataTableLabels(defaultDataTableViewOptionsLabels, labels);
  const [dragging, setDragging] = React.useState<string | null>(null);
  const [over, setOver] = React.useState<string | null>(null);
  const columns = table.columns.filter((c) => c.canHide || c.canReorder);
  const groupColumns = table.columns.filter((c) => c.canGroup);
  const showGroup = (groupable ?? true) && groupColumns.length > 0;
  const densityId = React.useId();
  const hiddenCount = table.columns.filter((c) => !c.visible).length;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button data-slot="data-table-view-options" variant="outline" size="sm" className={cn("pointer-coarse:h-11", className)} {...props}>
          <SlidersIcon />
          {t.view}
          {hiddenCount ? <span className="text-caption font-medium tabular-nums text-muted-foreground">{t.hiddenCount(formatNumber(hiddenCount, table.locale))}</span> : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="grid w-72 gap-3 p-3">
        <section aria-label={t.columns} className="grid gap-1">
          <div className="flex items-center justify-between">
            <span className={sectionLabel}>{t.columns}</span>
            <Button variant="link" size="sm" className="text-caption" onClick={table.resetColumns}>
              {t.reset}
            </Button>
          </div>
          <ul className="grid max-h-72 overflow-y-auto">
            {columns.map((column, i) => {
              const id = `view-${column.id}`;
              const last = table.visibleColumns.length <= 1 && column.visible;
              return (
                <li
                  key={column.id}
                  data-slot="data-table-view-column"
                  data-dragging={dragging === column.id || undefined}
                  data-over={(over === column.id && dragging !== column.id) || undefined}
                  draggable={column.canReorder}
                  onDragStart={(e) => {
                    setDragging(column.id);
                    e.dataTransfer.effectAllowed = "move";
                    e.dataTransfer.setData("text/plain", column.id);
                  }}
                  onDragOver={(e) => {
                    if (!dragging) return;
                    e.preventDefault();
                    setOver(column.id);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (dragging) table.moveColumnTo(dragging, column.id, columns.findIndex((c) => c.id === dragging) < i ? "after" : "before");
                    setDragging(null);
                    setOver(null);
                  }}
                  onDragEnd={() => {
                    setDragging(null);
                    setOver(null);
                  }}
                  className={cn(
                    "group/col relative flex min-h-8 items-center gap-2 rounded-md px-1.5 transition-colors motion-hover hover:bg-accent pointer-coarse:min-h-11",
                    // the drop line: a 2px ring-coloured bar above the row being hovered
                    "data-dragging:opacity-40 data-over:before:absolute data-over:before:inset-x-1 data-over:before:-top-px data-over:before:h-0.5 data-over:before:rounded-full data-over:before:bg-ring data-over:before:content-['']",
                  )}
                >
                  {column.canReorder ? <GripIcon className="size-3.5 shrink-0 cursor-grab text-muted-foreground" /> : <span className="w-3.5" />}
                  <Checkbox
                    id={id}
                    checked={column.visible}
                    disabled={!column.canHide || last}
                    onCheckedChange={(on) => table.setColumnVisible(column.id, on === true)}
                  />
                  <label htmlFor={id} className="min-w-0 flex-1 truncate text-body-sm">
                    {column.label}
                  </label>
                  {column.pinned ? (
                    <span className="inline-flex items-center gap-0.5 text-caption font-medium text-muted-foreground" title={t.pinnedIcon(column.pinned)}>
                      <PinIcon className="size-3" />
                      <span className="sr-only">{t.pinnedIcon(column.pinned)}</span>
                    </span>
                  ) : null}
                  {column.canReorder ? (
                    <span className="flex opacity-60 group-hover/col:opacity-100 group-focus-within/col:opacity-100 pointer-coarse:opacity-100">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-6 pointer-coarse:size-9 aria-disabled:opacity-30"
                        aria-label={t.moveUp(column.label)}
                        aria-disabled={i === 0 || undefined}
                        onClick={() => i > 0 && table.moveColumn(column.id, -1)}
                      >
                        <ChevronUpIcon className="size-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-6 pointer-coarse:size-9 aria-disabled:opacity-30"
                        aria-label={t.moveDown(column.label)}
                        aria-disabled={i === columns.length - 1 || undefined}
                        onClick={() => i < columns.length - 1 && table.moveColumn(column.id, 1)}
                      >
                        <ChevronDownIcon className="size-3.5" />
                      </Button>
                    </span>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </section>
        {showGroup ? (
          <label className="grid gap-1">
            <span className={sectionLabel}>{t.groupBySelect}</span>
            <select
              value={table.state.grouping[0] ?? ""}
              onChange={(e) => table.setState({ grouping: e.target.value ? [e.target.value] : [], collapsedGroups: [], pageIndex: 0 })}
              className={cn(controlClasses, "h-9 px-2.5 pointer-coarse:h-11")}
            >
              <option value="">{t.noGrouping}</option>
              {groupColumns.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        <div className="grid gap-1">
          <span className={sectionLabel} id={densityId}>{t.density}</span>
          <div role="radiogroup" aria-labelledby={densityId} className="grid grid-cols-2 gap-1 rounded-full bg-foreground/10 p-1">
            {(["comfortable", "compact"] as DataTableDensity[]).map((d) => (
              <button
                key={d}
                type="button"
                role="radio"
                aria-checked={table.state.density === d}
                onClick={() => table.setDensity(d)}
                className={cn(
                  "h-7 rounded-full text-label text-muted-foreground transition-colors motion-hover hover:text-foreground pointer-coarse:h-10",
                  "aria-checked:bg-background aria-checked:text-foreground aria-checked:shadow-sm pressable focus-ring",
                )}
              >
                {t.densities[d]}
              </button>
            ))}
          </div>
        </div>
        {exportable ? (
          <Button variant="outline" size="sm" onClick={() => table.exportCsv(exportFilename)}>
            <DownloadIcon />
            {t.exportRows(formatNumber(table.viewRows.length, table.locale), table.viewRows.length)}
          </Button>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}
