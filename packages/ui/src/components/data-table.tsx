"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { revealPastStickyStart } from "../lib/sticky-focus.ts";
import { announce } from "../lib/announce.ts";
import { formatNumber, formatNumberInput, fromZonedWallTime, parseNumberInput, toIsoDate } from "../lib/format.ts";
import { useHydrationSafeTimeZone } from "./relative-time.tsx";
import { CheckIcon, ChevronRightIcon, MinusIcon, MoreHorizontalIcon, TriangleAlertIcon } from "../lib/icons.tsx";
import { Button } from "./button.tsx";
import { Checkbox } from "./checkbox.tsx";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuShortcut, DropdownMenuTrigger } from "./dropdown-menu.tsx";
import { controlClasses } from "./input.tsx";
import { Skeleton } from "./skeleton.tsx";
import {
  DataTableProvider,
  defaultDataTableCoreLabels,
  highlightMatches,
  useDataTableEngine,
  valueToText,
  type DataTableEngineOptions,
  type DataTableEntry,
  type DataTableGroupEntry,
  type DataTableCoreLabels,
  type DataTableInstance,
  type DataTableLabels,
  type DataTableResolvedColumn,
  type DataTableRowEntry,
  type DataTableValue,
  type DataTableLabelsInput,
} from "./data-table-core.tsx";
import { DataTableBulkActions, defaultDataTableBulkActionsLabels } from "./data-table-bulk-actions.tsx";
import { DataTableColumnHeader, DataTableColumnResizer, defaultDataTableColumnHeaderLabels } from "./data-table-column-header.tsx";
import { defaultDataTableFacetedFilterLabels } from "./data-table-faceted-filter.tsx";
import { defaultDataTableFilterBuilderLabels } from "./data-table-filter-builder.tsx";
import { DataTablePagination, defaultDataTablePaginationLabels } from "./data-table-pagination.tsx";
import { DataTableToolbar, defaultDataTableToolbarLabels, type DataTableToolbarProps, type DataTableViewsProps } from "./data-table-toolbar.tsx";
import { defaultDataTableViewOptionsLabels } from "./data-table-view-options.tsx";

export interface DataTableRowAction<TRow> {
  label: string;
  onSelect: (row: TRow) => void;
  icon?: React.ReactNode;
  variant?: "default" | "destructive";
  disabled?: boolean;
  shortcut?: string;
}

export type DataTableResponsive = "scroll" | "stack" | "priority";

/** What the table body says: cells, row controls, the empty state and the status line. */
export interface DataTableBodyLabels {
  rowActions: (row: string) => string;
  /** The edit button of a cell; `value` is "" when the cell is empty. */
  editCell: (column: string, value: string) => string;
  editing: (column: string) => string;
  enterNumber: string;
  /** Screen reader text next to a cell whose edit failed. */
  cellNotSaved: (error: string) => string;
  selectRow: (row: string) => string;
  showDetails: (row: string) => string;
  hideDetails: (row: string) => string;
  /** Prefix of a group's aggregate ("Σ 1,200"). */
  aggregate: Record<"sum" | "avg" | "min" | "max" | "count", string>;
  moreDetails: string;
  fewerDetails: string;
  noRowsYet: string;
  /** `query` is the styled search text, or undefined when filters (not search) hide every row. */
  noRowsMatch: (query?: React.ReactNode) => React.ReactNode;
  clearFilters: string;
  selectColumn: string;
  detailsColumn: string;
  actionsColumn: string;
  selectPage: string;
  deselectPage: string;
  loadingMoreRows: string;
  loadMore: string;
  /** Name of the pagination, from the table's label. */
  pagesLabel: (table: string) => string;
  loadingRows: string;
  /** Status line without pagination; numbers are formatted, `total` is set while filtering. */
  rowsStatus: (shown: string, total?: string) => string;
  loadingMoreSuffix: string;
}

export const defaultDataTableBodyLabels: DataTableBodyLabels = {
  rowActions: (row) => `Actions for ${row}`,
  editCell: (column, value) => `${column}: ${value || "empty"}. Edit`,
  editing: (column) => `${column}, editing`,
  enterNumber: "Enter a number",
  cellNotSaved: (error) => `Not saved: ${error}`,
  selectRow: (row) => `Select ${row}`,
  showDetails: (row) => `Show details for ${row}`,
  hideDetails: (row) => `Hide details for ${row}`,
  aggregate: { sum: "Σ", avg: "avg", min: "min", max: "max", count: "n" },
  moreDetails: "More details",
  fewerDetails: "Fewer details",
  noRowsYet: "No rows yet.",
  noRowsMatch: (query) => (query ? <>No rows match {query}.</> : "No rows match these filters."),
  clearFilters: "Clear filters",
  selectColumn: "Select",
  detailsColumn: "Details",
  actionsColumn: "Actions",
  selectPage: "Select all rows on this page",
  deselectPage: "Deselect all rows on this page",
  loadingMoreRows: "Loading more rows…",
  loadMore: "Load more",
  pagesLabel: (table) => `${table} pages`,
  loadingRows: "Loading rows…",
  rowsStatus: (shown, total) => `${shown}${total ? ` of ${total}` : ""} rows`,
  loadingMoreSuffix: " · loading more",
};

/** Every default string of DataTable and its pieces, in the flat shape `labels` takes. */
export const defaultDataTableLabels: DataTableLabels = {
  ...defaultDataTableCoreLabels,
  ...defaultDataTableBodyLabels,
  ...defaultDataTableToolbarLabels,
  ...defaultDataTableFilterBuilderLabels,
  ...defaultDataTableColumnHeaderLabels,
  ...defaultDataTableFacetedFilterLabels,
  ...defaultDataTableViewOptionsLabels,
  ...defaultDataTableBulkActionsLabels,
  ...defaultDataTablePaginationLabels,
};

type BodyLabels = DataTableCoreLabels & DataTableBodyLabels;

function bodyLabels(labels: DataTableLabelsInput<DataTableLabels>): BodyLabels {
  return { ...defaultDataTableCoreLabels, ...defaultDataTableBodyLabels, ...labels, aggregate: { ...defaultDataTableBodyLabels.aggregate, ...labels.aggregate } };
}

export interface DataTableProps<TRow>
  extends DataTableEngineOptions<TRow>,
    Omit<React.ComponentProps<"div">, "children" | "onChange" | "defaultValue"> {
  /** Accessible name of the table (required): how people and agents find it. */
  label: string;
  /** Visible description under the table. */
  caption?: React.ReactNode;
  /** The toolbar; pass props to configure it or false to hide it. Default true. */
  toolbar?: boolean | Omit<DataTableToolbarProps, "views">;
  /** Saved views in the toolbar. */
  views?: DataTableViewsProps;
  /** Checkbox column and selection. */
  selectable?: boolean;
  /** Actions for the selection, shown in a bar when rows are selected. */
  bulkActions?: (selected: TRow[], clear: () => void) => React.ReactNode;
  /** An expandable detail panel per row. */
  renderDetail?: (row: TRow) => React.ReactNode;
  /** A ⋯ menu per row. */
  rowActions?: (row: TRow) => readonly DataTableRowAction<TRow>[];
  /** Paginate. Default true, unless virtualized or loading more on scroll. */
  pagination?: boolean;
  pageSizeOptions?: readonly number[];
  /** Render only the rows in view: use for thousands of rows. Needs maxHeight. */
  virtualize?: boolean | { rowHeight?: number; overscan?: number };
  /** Max height of the scrolling area, e.g. "32rem". Enables the sticky header. */
  maxHeight?: string;
  /** Infinite scroll: called when the end comes into view. */
  onLoadMore?: () => void;
  hasMore?: boolean;
  loadingMore?: boolean;
  /** Rows are loading. With no data, skeleton rows hold the layout. */
  loading?: boolean;
  /** The rows shown are out of date and a refresh is in flight (server mode). */
  stale?: boolean;
  /** Shown when there is no data at all. */
  empty?: React.ReactNode;
  /** Keep the header visible while scrolling. Default: true when maxHeight is set. */
  stickyHeader?: boolean;
  /** Keep the first column visible while scrolling sideways. */
  stickyFirstColumn?: boolean;
  striped?: boolean;
  bordered?: boolean;
  /**
   * How the table fits narrow containers. "scroll": sideways, with the first
   * column sticky and edge shadows. "stack": each row becomes a card.
   * "priority": low-priority columns hide and move into the row detail.
   */
  responsive?: DataTableResponsive;
  /** Container width (px) under which "stack" turns rows into cards. Default 640. */
  stackBelow?: number;
  /** "grid" makes cells focusable with arrow keys (spreadsheet-like). Default: "grid" when a column is editable. */
  navigation?: "table" | "grid";
  /** File name for CSV export. */
  exportFilename?: string;
}

/* ------------------------------------------------------------------------------------------------
 * Hooks
 * ----------------------------------------------------------------------------------------------*/

const useIsoLayoutEffect = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;

function useWidth(ref: React.RefObject<HTMLElement | null>) {
  const [width, setWidth] = React.useState(0);
  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setWidth(el.getBoundingClientRect().width);
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return width;
}

/** A small windowing hook: measured row heights, prefix offsets, binary search. */
function useVirtualRows(options: {
  enabled: boolean;
  keys: readonly string[];
  estimate: number;
  overscan: number;
  scrollRef: React.RefObject<HTMLElement | null>;
  headerRef: React.RefObject<HTMLElement | null>;
}) {
  const { enabled, keys, estimate, overscan, scrollRef, headerRef } = options;
  // Measured heights collect in a ref and are published to state once per frame.
  const sizes = React.useRef(new Map<string, number>());
  const [measured, setMeasured] = React.useState<ReadonlyMap<string, number>>(() => new Map());
  const [scroll, setScroll] = React.useState({ top: 0, height: 0, header: 0 });
  const frame = React.useRef(0);

  React.useEffect(() => {
    const el = scrollRef.current;
    if (!enabled || !el) return;
    const update = () => {
      cancelAnimationFrame(frame.current);
      frame.current = requestAnimationFrame(() => setScroll({ top: el.scrollTop, height: el.clientHeight, header: headerRef.current?.offsetHeight ?? 0 }));
    };
    setScroll({ top: el.scrollTop, height: el.clientHeight, header: headerRef.current?.offsetHeight ?? 0 });
    el.addEventListener("scroll", update, { passive: true });
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
    ro?.observe(el);
    if (headerRef.current) ro?.observe(headerRef.current);
    return () => {
      el.removeEventListener("scroll", update);
      ro?.disconnect();
      cancelAnimationFrame(frame.current);
    };
  }, [enabled, scrollRef, headerRef]);

  const offsets = React.useMemo(() => {
    const out = new Float64Array(keys.length + 1);
    for (let i = 0; i < keys.length; i++) out[i + 1] = out[i]! + (measured.get(keys[i]!) ?? estimate);
    return out;
  }, [keys, estimate, measured]);

  if (!enabled) return { start: 0, end: keys.length, before: 0, after: 0, measure: undefined, total: offsets[keys.length]! };

  const headerHeight = scroll.header;
  const viewport = scroll.height || 640;
  const top = Math.max(0, scroll.top - headerHeight);
  const find = (y: number) => {
    let lo = 0;
    let hi = keys.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (offsets[mid + 1]! <= y) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  };
  const start = Math.max(0, find(top) - overscan);
  const end = Math.min(keys.length, find(top + viewport) + 1 + overscan);
  const total = offsets[keys.length]!;
  const measure = (key: string) => (el: HTMLElement | null) => {
    if (!el) return;
    const h = el.offsetHeight;
    if (h > 0 && sizes.current.get(key) !== h) {
      sizes.current.set(key, h);
      cancelAnimationFrame(frame.current);
      frame.current = requestAnimationFrame(() => setMeasured(new Map(sizes.current)));
    }
  };
  return { start, end, before: offsets[start]!, after: total - offsets[end]!, measure, total };
}

/* ------------------------------------------------------------------------------------------------
 * Cells
 * ----------------------------------------------------------------------------------------------*/

// Row fills are painted on the cells through --row-bg so pinned cells (which must be opaque) tint with their row.
// Important, because the row's [&>td] fill (transparent by default) is more specific than a plain class and would
// otherwise let scrolled cells show through the pinned ones.
const stickyBase = "sticky z-[1] bg-[var(--row-bg,var(--color-card))]!";
const cellFocus = "outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-ring";
const rowButton = "rounded-full text-muted-foreground pressable focus-ring hover:bg-accent hover:text-foreground";

function BooleanValue({ value, t }: { value: DataTableValue; t: BodyLabels }) {
  return value ? (
    <span className="inline-flex items-center text-foreground">
      <CheckIcon className="size-4" />
      <span className="sr-only">{t.yes}</span>
    </span>
  ) : (
    <span className="inline-flex items-center text-muted-foreground">
      <MinusIcon className="size-4" />
      <span className="sr-only">{t.no}</span>
    </span>
  );
}

function CellContent<TRow>({ table, column, entry }: { table: DataTableInstance<TRow>; column: DataTableResolvedColumn<TRow>; entry: DataTableRowEntry<TRow> }) {
  const value = table.getValue(entry.original, column.id, entry.id);
  const formatted = table.formatValue(column, value);
  const query = table.state.search;
  if (column.cell) return <>{column.cell({ row: entry.original, id: entry.id, value, formatted, depth: entry.depth, query })}</>;
  if (column.type === "boolean") return <BooleanValue value={value} t={bodyLabels(table.labels)} />;
  return <>{query && column.canSearch ? highlightMatches(formatted, query) : formatted}</>;
}

function CellEditor<TRow>({
  table,
  column,
  entry,
  onDone,
}: {
  table: DataTableInstance<TRow>;
  column: DataTableResolvedColumn<TRow>;
  entry: DataTableRowEntry<TRow>;
  onDone: (committed: boolean) => void;
}) {
  const editor = column.editor!;
  const t = bodyLabels(table.labels);
  const initial = table.getValue(entry.original, column.id, entry.id);
  const kind = editor.input ?? (column.type === "number" ? "number" : column.type === "select" ? "select" : "text");
  // Dates are edited as the calendar day the cell shows (its zone), not the UTC day of the instant.
  const zone = useHydrationSafeTimeZone();
  // Numbers are edited as the table's locale writes them ("1,5" in de-DE) and parsed back the same way.
  const [text, setText] = React.useState(
    initial instanceof Date ? toIsoDate(initial, zone) : kind === "number" && typeof initial === "number" ? formatNumberInput(initial, table.locale) : valueToText(initial),
  );
  const [error, setError] = React.useState<string | null>(null);
  const errorId = React.useId();
  const done = React.useRef(false);
  const parseDay = (s: string): DataTableValue => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s.trim());
    if (!m) return s.trim() === "" ? null : s;
    return fromZonedWallTime(new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])), zone);
  };
  const parse = (s: string): DataTableValue =>
    editor.parse
      ? editor.parse(s)
      : kind === "number"
        ? s.trim() === "" ? null : (parseNumberInput(s, table.locale) ?? Number.NaN)
        : initial instanceof Date || column.type === "date"
          ? parseDay(s)
          : s;

  const commit = () => {
    if (done.current) return;
    const value = parse(text);
    if (kind === "number" && typeof value === "number" && Number.isNaN(value)) {
      setError(t.enterNumber);
      return false;
    }
    const message = editor.validate?.(value, entry.original);
    if (message) {
      setError(message);
      announce(message, "assertive");
      return false;
    }
    done.current = true;
    const same = value instanceof Date && initial instanceof Date ? value.getTime() === initial.getTime() : value === initial;
    if (!same) void table.commitEdit(entry.id, column.id, value);
    onDone(true);
    return true;
  };
  const cancel = () => {
    done.current = true;
    onDone(false);
  };
  const common = {
    "data-slot": "data-table-cell-editor",
    "aria-label": t.editing(column.label),
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error ? errorId : undefined,
    autoFocus: true,
    onKeyDown: (e: React.KeyboardEvent) => {
      e.stopPropagation();
      if (e.key === "Enter") {
        e.preventDefault();
        commit();
      } else if (e.key === "Escape") {
        e.preventDefault();
        cancel();
      }
    },
    onBlur: () => {
      if (!done.current && !commit()) cancel();
    },
    className: cn(controlClasses, "h-8 w-full px-2 text-body-sm", column.align === "end" && "text-end tabular-nums"),
  };
  return (
    <div className="relative">
      {kind === "select" ? (
        <select {...common} value={text} onChange={(e) => setText(e.target.value)}>
          {column.resolvedOptions.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      ) : (
        <input
          {...common}
          type="text"
          inputMode={kind === "number" ? "decimal" : undefined}
          value={text}
          onFocus={(e) => e.currentTarget.select()}
          onChange={(e) => {
            setText(e.target.value);
            setError(null);
          }}
        />
      )}
      {error ? (
        <p id={errorId} role="alert" className="absolute top-full start-0 z-20 mt-1 w-max max-w-64 rounded-md border border-destructive/40 bg-popover px-2.5 py-1.5 text-caption text-destructive shadow-md animate-snap-in">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function RowActions<TRow>({ row, label, actions, t }: { row: TRow; label: string; actions: readonly DataTableRowAction<TRow>[]; t: BodyLabels }) {
  if (actions.length === 0) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          data-slot="data-table-row-actions"
          variant="ghost"
          size="icon"
          aria-label={t.rowActions(label)}
          className="size-8 text-muted-foreground pointer-coarse:size-11"
        >
          <MoreHorizontalIcon />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {actions.map((a) => (
          <DropdownMenuItem key={a.label} variant={a.variant} disabled={a.disabled} onSelect={() => a.onSelect(row)}>
            {a.icon}
            {a.label}
            {a.shortcut ? <DropdownMenuShortcut>{a.shortcut}</DropdownMenuShortcut> : null}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/* ------------------------------------------------------------------------------------------------
 * DataTable
 * ----------------------------------------------------------------------------------------------*/

type Item<TRow> = { kind: "entry"; key: string; entry: DataTableEntry<TRow> } | { kind: "detail"; key: string; entry: DataTableRowEntry<TRow> };

const SELECT_W = 44;
const EXPAND_W = 40;
const ACTIONS_W = 52;

let warnedUnpaged = false;

/**
 * A table for real datasets. Sort (Shift+click for more levels), filter by
 * column or with AND/OR conditions, search, save views, hide, pin, resize and
 * reorder columns, select rows for bulk actions, expand details or sub-rows,
 * group with totals, edit cells in place, export CSV, page or virtualize
 * thousands of rows, and fit phones by scrolling, stacking or prioritising.
 */
export function DataTable<TRow>(props: DataTableProps<TRow>) {
  const {
    columns,
    data,
    getRowId,
    getSubRows,
    getRowLabel,
    state,
    defaultState,
    onStateChange,
    manual,
    rowCount,
    facetCounts,
    onCellEdit,
    locale,
    now,
    label,
    caption,
    toolbar = true,
    views,
    selectable = false,
    bulkActions,
    renderDetail,
    rowActions,
    pagination,
    pageSizeOptions,
    virtualize = false,
    maxHeight,
    onLoadMore,
    hasMore = false,
    loadingMore = false,
    loading = false,
    stale = false,
    empty,
    stickyHeader,
    stickyFirstColumn = false,
    striped = false,
    bordered = false,
    responsive = "scroll",
    stackBelow = 640,
    navigation,
    exportFilename,
    labels: labelsProp,
    className,
    ...rest
  } = props;
  const t = bodyLabels(labelsProp ?? {});

  const virtual = Boolean(virtualize);
  const paginate = pagination ?? (!virtual && !onLoadMore);
  // Development hint: every row renders (and hydrates) at once.
  const unpagedRows = !paginate && !virtual ? data.length : 0;
  React.useEffect(() => {
    const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.NODE_ENV;
    if (env === undefined || env === "production" || unpagedRows <= 1000 || warnedUnpaged) return;
    warnedUnpaged = true;
    console.warn(
      `[kairos] DataTable renders ${unpagedRows} rows without pagination or virtualize: every row is in the DOM and hydrates at once. Paginate, or pass virtualize for thousands of rows.`,
    );
  }, [unpagedRows]);
  // Only the first render's defaults matter.
  const [engineDefault] = React.useState(() => ({ ...(paginate ? {} : { pageSize: 0 }), ...defaultState }));
  const table = useDataTableEngine<TRow>({
    columns,
    data,
    getRowId,
    getSubRows,
    getRowLabel,
    state: paginate ? state : { ...state, pageSize: 0 },
    defaultState: engineDefault,
    onStateChange,
    manual,
    rowCount,
    facetCounts,
    onCellEdit,
    locale,
    now,
    labels: labelsProp,
  });

  const rootRef = React.useRef<HTMLDivElement>(null);
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const tableRef = React.useRef<HTMLTableElement>(null);
  const headRef = React.useRef<HTMLTableSectionElement>(null);
  const width = useWidth(rootRef);
  const measured = width > 0;
  const stacked = responsive === "stack" && measured && width < stackBelow;
  const narrow = measured && width < 768;
  const priorityLimit = responsive === "priority" && measured ? (width < 480 ? 1 : width < 768 ? 2 : 3) : 3;

  const displayColumns = table.visibleColumns.filter((c) => c.priority <= priorityLimit);
  const hiddenByPriority = table.visibleColumns.filter((c) => c.priority > priorityLimit && c.accessor);
  const hasDetail = Boolean(renderDetail) || hiddenByPriority.length > 0;
  const hasActions = Boolean(rowActions);
  const editable = table.visibleColumns.some((c) => c.editor);
  const grid = (navigation ?? (editable ? "grid" : "table")) === "grid";
  const sticky = stickyHeader ?? Boolean(maxHeight);
  const density = table.state.density;
  const cellY = density === "compact" ? "py-1.5" : "py-2.5";
  const query = table.state.search.trim();

  /* ---- pinned offsets ---- */
  const firstSticky = stickyFirstColumn || (responsive === "scroll" && narrow);
  const leftData = displayColumns.filter((c, i) => c.pinned === "left" || (firstSticky && i === 0 && c.pinned !== "right"));
  const rightData = displayColumns.filter((c) => c.pinned === "right");
  const anyLeft = leftData.length > 0;
  // On a phone, pinned columns may take at most ~60% of the width so there is always room to scroll the rest.
  const leadW = anyLeft ? (selectable ? SELECT_W : 0) + (hasDetail ? EXPAND_W : 0) : 0;
  const pinBudget = narrow && leftData.length ? Math.max(120, Math.round((width * 0.62 - leadW) / leftData.length)) : Infinity;
  const colW = (c: DataTableResolvedColumn<TRow>) => (leftData.includes(c) ? Math.min(c.width, pinBudget) : c.width);
  const offsets = new Map<string, { side: "left" | "right"; at: number; edge: boolean }>();
  {
    let at = 0;
    if (anyLeft) {
      if (selectable) {
        offsets.set("__select", { side: "left", at, edge: false });
        at += SELECT_W;
      }
      if (hasDetail) {
        offsets.set("__expand", { side: "left", at, edge: false });
        at += EXPAND_W;
      }
    }
    leftData.forEach((c, i) => {
      offsets.set(c.id, { side: "left", at, edge: i === leftData.length - 1 });
      at += colW(c);
    });
    let right = 0;
    if (hasActions) {
      offsets.set("__actions", { side: "right", at: 0, edge: rightData.length === 0 });
      right += ACTIONS_W;
    }
    [...rightData].reverse().forEach((c, i) => {
      offsets.set(c.id, { side: "right", at: right, edge: i === rightData.length - 1 });
      right += c.width;
    });
  }
  const stickyStyle = (id: string): React.CSSProperties | undefined => {
    const o = offsets.get(id);
    if (!o) return undefined;
    return o.side === "left" ? { insetInlineStart: o.at } : { insetInlineEnd: o.at };
  };
  const stickyClass = (id: string, header = false) => {
    const o = offsets.get(id);
    if (!o) return undefined;
    return cn(
      stickyBase,
      header && "z-[3] bg-card",
      // the pinned edge gets a rule once content scrolls under it
      o.edge && "transition-[border-color] motion-hover",
      o.edge && o.side === "left" && "border-e border-e-transparent group-data-[scrolled-start=false]/scroller:border-e-rule",
      o.edge && o.side === "right" && "border-s border-s-transparent group-data-[scrolled-end=false]/scroller:border-s-rule",
    );
  };

  /* ---- scroll edges ---- */
  React.useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const update = () => {
      const rtl = getComputedStyle(el).direction === "rtl";
      const x = Math.abs(el.scrollLeft);
      el.dataset.scrolledStart = String(x <= 1);
      el.dataset.scrolledEnd = String(x + el.clientWidth >= el.scrollWidth - 1);
      el.dataset.dir = rtl ? "rtl" : "ltr";
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
    ro?.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      ro?.disconnect();
    };
  });

  /* ---- items (entries + detail rows) ---- */
  const items = React.useMemo(() => {
    const out: Item<TRow>[] = [];
    for (const entry of table.entries) {
      out.push({ kind: "entry", key: entry.key, entry });
      if (entry.type === "row" && hasDetail && table.state.expanded.includes(entry.id)) out.push({ kind: "detail", key: `detail:${entry.key}`, entry });
    }
    return out;
  }, [table.entries, table.state.expanded, hasDetail]);
  const itemKeys = React.useMemo(() => items.map((i) => i.key), [items]);
  const v = typeof virtualize === "object" ? virtualize : {};
  const win = useVirtualRows({
    enabled: virtual && !stacked,
    keys: itemKeys,
    estimate: v.rowHeight ?? (density === "compact" ? 33 : 41),
    overscan: v.overscan ?? 8,
    scrollRef,
    headerRef: headRef,
  });
  const visibleItems = items.slice(win.start, win.end);

  /* ---- infinite scroll ---- */
  const sentinelRef = React.useRef<HTMLElement | null>(null);
  const loadMoreRef = React.useRef(onLoadMore);
  React.useLayoutEffect(() => {
    loadMoreRef.current = onLoadMore;
  });
  React.useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !hasMore || loadingMore || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (records) => {
        if (records.some((r) => r.isIntersecting)) loadMoreRef.current?.();
      },
      { root: maxHeight ? scrollRef.current : null, rootMargin: "240px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [hasMore, loadingMore, maxHeight, items.length, stacked]);

  /* ---- editing ---- */
  const [editing, setEditing] = React.useState<{ row: string; col: string } | null>(null);
  const cellKey = (rowKey: string, colId: string) => `${rowKey}::${colId}`;
  const [active, setActive] = React.useState<string | null>(null);
  const focusCell = (key: string) => {
    requestAnimationFrame(() => {
      const el = tableRef.current?.querySelector<HTMLElement>(`[data-cell-key="${CSS.escape(key)}"]`);
      el?.focus();
    });
  };
  const startEdit = (entry: DataTableRowEntry<TRow>, column: DataTableResolvedColumn<TRow>) => {
    if (!column.editor) return;
    setEditing({ row: entry.id, col: column.id });
    setActive(cellKey(entry.key, column.id));
  };
  const endEdit = (entry: DataTableRowEntry<TRow>, column: DataTableResolvedColumn<TRow>) => {
    setEditing(null);
    focusCell(cellKey(entry.key, column.id));
  };

  /* ---- grid navigation ---- */
  const headerKey = (colId: string) => `__header::${colId}`;
  const firstKey = displayColumns[0] ? headerKey(displayColumns[0].id) : null;
  const activeKey = active ?? firstKey;
  React.useEffect(() => {
    if (!grid || !tableRef.current) return;
    // Widgets inside cells leave the tab order: the grid has one tab stop, Enter goes in, Escape comes out.
    tableRef.current
      .querySelectorAll<HTMLElement>("[data-cell] :is(a[href],button,input,select,textarea,[tabindex]):not([data-cell-editor-root] *)")
      .forEach((el) => {
        if (el.getAttribute("data-slot") !== "data-table-cell-editor") el.tabIndex = -1;
      });
  });
  // The active cell can leave the DOM (row removed, page or window moved, column hidden, layout
  // stacked): fall back to the first header so the grid keeps its tab stop. The dependencies are
  // what decides which cells render.
  React.useEffect(() => {
    if (!grid || !active || !tableRef.current) return;
    if (!tableRef.current.querySelector(`[data-cell-key="${CSS.escape(active)}"]`)) setActive(null);
  }, [grid, active, stacked, loading, data.length, items, win.start, win.end, table.visibleColumns, priorityLimit, selectable, hasDetail, hasActions]);

  const onGridKeyDown = (e: React.KeyboardEvent<HTMLTableElement>) => {
    if (!grid) return;
    const target = e.target as HTMLElement;
    const cell = target.closest<HTMLElement>("[data-cell]");
    if (!cell || !tableRef.current) return;
    const inside = target !== cell;
    if (inside) {
      if (e.key === "Escape") {
        e.preventDefault();
        cell.focus();
        return;
      }
      if (e.key === "Tab") {
        const focusables = [...cell.querySelectorAll<HTMLElement>("a[href],button,input,select,textarea,[tabindex]")].filter((x) => !x.hasAttribute("disabled"));
        const i = focusables.indexOf(target);
        const next = focusables[i + (e.shiftKey ? -1 : 1)];
        if (next) {
          e.preventDefault();
          next.focus();
        }
      }
      return;
    }
    const rows = [...tableRef.current.querySelectorAll<HTMLElement>("tr[data-nav-row]")];
    const row = cell.closest<HTMLElement>("tr[data-nav-row]")!;
    const r = rows.indexOf(row);
    const cells = (tr: HTMLElement) => [...tr.querySelectorAll<HTMLElement>("[data-cell]")];
    const rowCells = cells(row);
    const c = rowCells.indexOf(cell);
    const rtl = getComputedStyle(cell).direction === "rtl";
    let target2: HTMLElement | undefined;
    const pick = (ri: number, ci: number) => {
      const tr = rows[Math.max(0, Math.min(rows.length - 1, ri))];
      if (!tr) return undefined;
      const cs = cells(tr);
      return cs[Math.max(0, Math.min(cs.length - 1, ci))];
    };
    switch (e.key) {
      case "ArrowDown": target2 = pick(r + 1, c); break;
      case "ArrowUp": target2 = pick(r - 1, c); break;
      case "ArrowRight": target2 = rowCells[c + (rtl ? -1 : 1)]; break;
      case "ArrowLeft": target2 = rowCells[c + (rtl ? 1 : -1)]; break;
      case "Home": target2 = e.ctrlKey || e.metaKey ? pick(0, 0) : rowCells[0]; break;
      case "End": target2 = e.ctrlKey || e.metaKey ? pick(rows.length - 1, Infinity) : rowCells[rowCells.length - 1]; break;
      case "PageDown": target2 = pick(r + 10, c); break;
      case "PageUp": target2 = pick(r - 10, c); break;
      case "Enter":
      case "F2": {
        e.preventDefault();
        if (cell.dataset.editable === "true") {
          cell.dispatchEvent(new CustomEvent("kairos-edit", { bubbles: false }));
          return;
        }
        cell.querySelector<HTMLElement>("a[href],button,input,select,textarea,[tabindex]")?.focus();
        return;
      }
      case " ": {
        const box = cell.querySelector<HTMLElement>("[role=checkbox]");
        if (box) {
          e.preventDefault();
          box.click();
        }
        return;
      }
      default:
        return;
    }
    if (target2) {
      e.preventDefault();
      setActive(target2.dataset.cellKey ?? null);
      target2.focus();
      target2.scrollIntoView?.({ block: "nearest", inline: "nearest" });
    }
  };

  const cellNav = (key: string, extra?: Record<string, unknown>) =>
    grid ? { role: "gridcell", "data-cell": "", "data-cell-key": key, tabIndex: activeKey === key ? 0 : -1, onFocus: () => setActive(key), ...extra } : {};

  /* ---- header drag & drop reorder ---- */
  const [drag, setDrag] = React.useState<{ id: string; over?: string; side?: "before" | "after" } | null>(null);

  /* ---- rendering helpers ---- */
  const leading = (selectable ? 1 : 0) + (hasDetail ? 1 : 0);
  const colSpan = leading + displayColumns.length + 1 + (hasActions ? 1 : 0);
  const fillerIndex = displayColumns.findIndex((c) => c.pinned === "right");
  const centerCols = fillerIndex < 0 ? displayColumns : displayColumns.slice(0, fillerIndex);
  const rightCols = fillerIndex < 0 ? [] : displayColumns.slice(fillerIndex);
  const totalWidth = (selectable ? SELECT_W : 0) + (hasDetail ? EXPAND_W : 0) + displayColumns.reduce((s, c) => s + colW(c), 0) + (hasActions ? ACTIONS_W : 0);
  const filtering = table.activeFilterCount > 0 || query.length > 0;
  const showSkeleton = loading && data.length === 0;
  const busy = loading || stale;
  const firstColumnId = displayColumns[0]?.id;
  const treeGrid = grid && Boolean(getSubRows);

  const renderDataCell = (entry: DataTableRowEntry<TRow>, column: DataTableResolvedColumn<TRow>) => {
    const key = cellKey(entry.key, column.id);
    const isEditing = editing?.row === entry.id && editing.col === column.id;
    const edit = table.getEdit(entry.id, column.id);
    const isFirst = column.id === firstColumnId;
    const end = column.align === "end";
    const content = <CellContent table={table} column={column} entry={entry} />;
    const canEdit = Boolean(column.editor);
    return (
      <td
        key={column.id}
        data-slot="data-table-cell"
        data-column={column.id}
        data-pinned={offsets.get(column.id)?.side}
        data-editable={canEdit || undefined}
        data-pending={edit?.status === "pending" || undefined}
        data-invalid={edit?.status === "error" || undefined}
        style={stickyStyle(column.id)}
        ref={
          canEdit
            ? (el) => {
                if (!el) return;
                const handler = () => startEdit(entry, column);
                el.addEventListener("kairos-edit", handler);
                return () => el.removeEventListener("kairos-edit", handler);
              }
            : undefined
        }
        onDoubleClick={canEdit ? () => startEdit(entry, column) : undefined}
        {...cellNav(key)}
        className={cn(
          "px-3 align-middle",
          cellY,
          end && "text-end tabular-nums",
          bordered && "border-x border-border",
          stickyClass(column.id),
          grid && cellFocus,
          canEdit && "cursor-text",
          "data-pending:opacity-60 data-invalid:shadow-[inset_0_-2px_0_var(--color-destructive)]",
          column.className,
        )}
      >
        <div
          className={cn("flex min-w-0 items-center gap-1.5", end && "justify-end")}
          style={isFirst && (entry.depth > 0 || getSubRows) ? { paddingInlineStart: entry.depth * 20 } : undefined}
        >
          {isFirst && getSubRows ? (
            entry.hasChildren ? (
              <button
                type="button"
                data-slot="data-table-subrow-toggle"
                aria-expanded={entry.expanded}
                aria-label={`${entry.expanded ? "Collapse" : "Expand"} ${table.getRowLabel(entry.original)}`}
                onClick={() => table.toggleExpanded(entry.id)}
                className={cn("-ml-1 grid size-6 shrink-0 place-content-center pointer-coarse:size-11", rowButton)}
              >
                <ChevronRightIcon className={cn("size-3.5 transition-transform motion-press rtl:rotate-180", entry.expanded && "rotate-90 rtl:rotate-90")} />
              </button>
            ) : (
              <span className="w-5 shrink-0" aria-hidden="true" />
            )
          ) : null}
          {isEditing ? (
            <div data-cell-editor-root className="min-w-0 flex-1">
              <CellEditor table={table} column={column} entry={entry} onDone={() => endEdit(entry, column)} />
            </div>
          ) : canEdit && !grid ? (
            <button
              type="button"
              data-slot="data-table-cell-edit"
              onClick={() => startEdit(entry, column)}
              aria-label={t.editCell(column.label, table.formatValue(column, table.getValue(entry.original, column.id, entry.id)))}
              className={cn(
                "-mx-1 min-w-0 flex-1 truncate rounded-xs px-1 py-0.5 text-start decoration-input decoration-dashed underline-offset-4 hover:underline",
                "focus-ring",
                end && "text-end",
              )}
            >
              {content}
            </button>
          ) : (
            <div className={cn("min-w-0", end ? "text-end" : "flex-1 truncate")}>{content}</div>
          )}
          {edit?.status === "error" && !isEditing ? (
            <span title={edit.error} className="inline-flex shrink-0 text-destructive">
              <TriangleAlertIcon className="size-3.5" />
              <span className="sr-only">{t.cellNotSaved(edit.error ?? "")}</span>
            </span>
          ) : null}
        </div>
      </td>
    );
  };

  const renderRow = (item: Item<TRow>) => {
    if (item.kind === "detail") {
      const entry = item.entry;
      return (
        <tr
          key={item.key}
          ref={win.measure?.(item.key)}
          id={`${rootId}-detail-${entry.id}`}
          data-slot="data-table-detail-row"
          className="[&>td]:border-b [&>td]:border-border [&>td]:bg-raised/60"
        >
          <td colSpan={colSpan} className="p-0">
            <div className={cn("grid gap-3 px-4 py-3", anyLeft && "sticky start-0 max-w-[min(100%,var(--dt-width))]")} style={{ ["--dt-width" as string]: `${width}px` }}>
              {hiddenByPriority.length ? (
                <dl className="grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-x-4 gap-y-2">
                  {hiddenByPriority.map((column) => (
                    <div key={column.id} className="grid gap-0.5">
                      <dt className="text-caption font-medium text-muted-foreground">{column.label}</dt>
                      <dd className="text-body-sm">
                        <CellContent table={table} column={column} entry={entry} />
                      </dd>
                    </div>
                  ))}
                </dl>
              ) : null}
              {renderDetail?.(entry.original)}
            </div>
          </td>
        </tr>
      );
    }
    const entry = item.entry;
    if (entry.type === "group") return renderGroup(entry, item.key);
    const selected = table.isSelected(entry.id);
    const label = table.getRowLabel(entry.original);
    const expanded = table.state.expanded.includes(entry.id);
    return (
      <tr
        key={item.key}
        ref={win.measure?.(item.key)}
        data-slot="data-table-row"
        data-row-id={entry.id}
        data-state={selected ? "selected" : undefined}
        data-depth={entry.depth || undefined}
        data-nav-row={grid ? "" : undefined}
        aria-rowindex={entry.index + 1}
        aria-level={treeGrid ? entry.depth + 1 : undefined}
        aria-expanded={treeGrid && entry.hasChildren ? entry.expanded : undefined}
        aria-selected={grid && selectable ? selected : undefined}
        className={cn(
          "group/row [&>td]:border-b [&>td]:border-border [&>td]:bg-[var(--row-bg,transparent)] [&>td]:transition-colors [&>td]:motion-hover",
          striped && "even:[--row-bg:color-mix(in_oklab,var(--color-foreground)_4%,var(--color-card))]",
          entry.depth > 0 && "[--row-bg:color-mix(in_oklab,var(--color-foreground)_2%,var(--color-card))]",
          "hover:[--row-bg:var(--color-raised)]",
          "data-[state=selected]:[--row-bg:color-mix(in_oklab,var(--color-foreground)_9%,var(--color-card))]",
          "forced-colors:data-[state=selected]:[&>td]:forced-color-adjust-none forced-colors:data-[state=selected]:[&>td]:bg-[Highlight] forced-colors:data-[state=selected]:[&>td]:text-[HighlightText]",
        )}
      >
        {selectable ? (
          <td
            data-slot="data-table-select-cell"
            style={stickyStyle("__select")}
            {...cellNav(cellKey(entry.key, "__select"))}
            className={cn(
              "relative w-11 px-3 align-middle",
              // the selected row carries the pink mark on its leading edge
              "before:absolute before:inset-y-1.5 before:start-0 before:w-[3px] before:scale-y-0 before:rounded-full before:bg-primary before:transition-[scale] before:motion-release before:content-[''] group-data-[state=selected]/row:before:scale-y-100",
              cellY,
              stickyClass("__select"),
              grid && cellFocus,
            )}
          >
            <span className="relative grid place-content-center pointer-coarse:after:absolute pointer-coarse:after:-inset-3.5">
              <Checkbox
                data-slot="data-table-select-row"
                aria-label={t.selectRow(label)}
                checked={selected}
                onCheckedChange={(on) => table.toggleRowSelected(entry.id, on === true)}
              />
            </span>
          </td>
        ) : null}
        {hasDetail ? (
          <td
            style={stickyStyle("__expand")}
            {...cellNav(cellKey(entry.key, "__expand"))}
            className={cn("w-10 px-1 align-middle", cellY, stickyClass("__expand"), grid && cellFocus)}
          >
            <button
              type="button"
              data-slot="data-table-expand"
              aria-expanded={expanded}
              aria-controls={expanded ? `${rootId}-detail-${entry.id}` : undefined}
              aria-label={expanded ? t.hideDetails(label) : t.showDetails(label)}
              onClick={() => table.toggleExpanded(entry.id)}
              className={cn("grid size-7 place-content-center pointer-coarse:size-11", rowButton)}
            >
              <ChevronRightIcon className={cn("size-4 transition-transform motion-press rtl:rotate-180", expanded && "rotate-90 rtl:rotate-90")} />
            </button>
          </td>
        ) : null}
        {centerCols.map((column) => renderDataCell(entry, column))}
        <td aria-hidden="true" className="p-0" />
        {rightCols.map((column) => renderDataCell(entry, column))}
        {hasActions ? (
          <td
            data-slot="data-table-actions-cell"
            style={stickyStyle("__actions")}
            {...cellNav(cellKey(entry.key, "__actions"))}
            className={cn("w-13 px-1 text-end align-middle", cellY, stickyClass("__actions"), grid && cellFocus)}
          >
            <RowActions row={entry.original} label={label} actions={rowActions!(entry.original)} t={t} />
          </td>
        ) : null}
      </tr>
    );
  };

  const renderGroup = (entry: DataTableGroupEntry<TRow>, key: string) => {
    const column = table.getColumn(entry.columnId);
    const headSpan = leading + 1;
    const rest = displayColumns.slice(1);
    const toggle = (
      <button
        type="button"
        data-slot="data-table-group-toggle"
        aria-expanded={!entry.collapsed}
        onClick={() => table.toggleGroupCollapsed(entry.id)}
        className="inline-flex min-h-7 items-center gap-1.5 rounded-full pe-2 text-start pressable focus-ring hover:text-foreground pointer-coarse:min-h-11"
        style={{ paddingInlineStart: entry.depth * 20 }}
      >
        <ChevronRightIcon className={cn("size-3.5 shrink-0 transition-transform motion-press rtl:rotate-180", !entry.collapsed && "rotate-90 rtl:rotate-90")} />
        <span className="text-caption font-medium text-muted-foreground">{column?.label}</span>
        <span className="font-medium text-foreground">{entry.label}</span>
        <span className="text-caption font-medium tabular-nums text-muted-foreground">{formatNumber(entry.count, table.locale)}</span>
      </button>
    );
    return (
      <tr
        key={key}
        ref={win.measure?.(key)}
        data-slot="data-table-group-row"
        data-state={entry.collapsed ? "collapsed" : "expanded"}
        data-nav-row={grid ? "" : undefined}
        aria-rowindex={entry.index + 1}
        className="[&>td]:border-b [&>td]:border-border [&>td]:bg-raised"
      >
        <td colSpan={headSpan} {...cellNav(`${key}::head`)} className={cn("px-3 py-1.5 text-body-sm", anyLeft && "sticky start-0 z-[1]", grid && cellFocus)}>
          {toggle}
        </td>
        {rest.map((c) => {
          const agg = entry.aggregates[c.id];
          const kind = typeof c.aggregate === "string" ? c.aggregate : "";
          return (
            <td key={c.id} className={cn("px-3 py-1.5 text-caption font-medium tabular-nums text-muted-foreground", c.align === "end" && "text-end")}>
              {agg != null ? (
                <>
                  <span>{kind ? `${t.aggregate[kind]} ` : ""}</span>
                  <span className="text-foreground">{kind === "count" ? formatNumber(agg as number, table.locale) : table.formatValue(c, agg)}</span>
                </>
              ) : null}
            </td>
          );
        })}
        <td aria-hidden="true" className="p-0" />
        {hasActions ? <td aria-hidden="true" className="p-0" /> : null}
      </tr>
    );
  };

  const rootId = React.useId().replace(/:/g, "");

  /* ---- stacked cards ---- */
  const renderCards = () => {
    const primary = displayColumns.find((c) => c.primary) ?? table.visibleColumns[0];
    const others = table.visibleColumns.filter((c) => c !== primary);
    const shown = others.filter((c) => c.priority <= 2).slice(0, 4);
    const more = others.filter((c) => !shown.includes(c));
    return (
      <ul role="list" aria-label={label} aria-busy={busy || undefined} data-slot="data-table-cards" className="grid gap-2">
        {showSkeleton
          ? Array.from({ length: 4 }, (_, i) => (
              <li key={i} className="grid gap-2 rounded-2xl border border-border bg-card p-4">
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-3 w-1/2" />
              </li>
            ))
          : table.entries.map((entry) => {
              if (entry.type === "group") {
                return (
                  <li key={entry.key} data-slot="data-table-card-group" className="pt-2">
                    {/* Groups head their cards; the toggle collapses them. */}
                    <button
                      type="button"
                      aria-expanded={!entry.collapsed}
                      onClick={() => table.toggleGroupCollapsed(entry.id)}
                      className="flex min-h-11 w-full items-center gap-2 rounded-full px-1 text-start text-body-sm pressable focus-ring"
                    >
                      <ChevronRightIcon className={cn("size-4 transition-transform rtl:rotate-180", !entry.collapsed && "rotate-90 rtl:rotate-90")} />
                      <span className="font-display text-heading-4">{entry.label}</span>
                      <span className="text-caption font-medium tabular-nums text-muted-foreground">{formatNumber(entry.count, table.locale)}</span>
                    </button>
                  </li>
                );
              }
              const selected = table.isSelected(entry.id);
              const rowLabel = table.getRowLabel(entry.original);
              const open = table.state.expanded.includes(entry.id);
              const detailId = `${rootId}-card-${entry.id}`;
              return (
                <li
                  key={entry.key}
                  data-slot="data-table-card"
                  data-state={selected ? "selected" : undefined}
                  className={cn(
                    "grid gap-3 rounded-2xl border border-border bg-card p-4 text-card-foreground transition-[border-color,background-color] motion-hover",
                    // a selected card: a 2px foreground outline (the checkbox carries the pink)
                    "data-[state=selected]:border-foreground data-[state=selected]:outline data-[state=selected]:-outline-offset-2 data-[state=selected]:outline-foreground",
                  )}
                  style={entry.depth ? { marginInlineStart: entry.depth * 16 } : undefined}
                >
                  <div className="flex items-start gap-2">
                    {selectable ? (
                      <span className="-m-1 grid size-11 shrink-0 place-content-center">
                        <Checkbox aria-label={t.selectRow(rowLabel)} checked={selected} onCheckedChange={(on) => table.toggleRowSelected(entry.id, on === true)} />
                      </span>
                    ) : null}
                    <div className="grid min-w-0 flex-1 gap-0.5 pt-1.5">
                      <div data-slot="data-table-card-title" className="min-w-0 text-body font-semibold">
                        {primary ? <CellContent table={table} column={primary} entry={entry} /> : rowLabel}
                      </div>
                    </div>
                    {getSubRows && entry.hasChildren ? (
                      <Button variant="ghost" size="icon" className="size-11" aria-expanded={entry.expanded} aria-label={`${entry.expanded ? "Collapse" : "Expand"} ${rowLabel}`} onClick={() => table.toggleExpanded(entry.id)}>
                        <ChevronRightIcon className={cn("transition-transform rtl:rotate-180", entry.expanded && "rotate-90 rtl:rotate-90")} />
                      </Button>
                    ) : null}
                    {rowActions ? <RowActions row={entry.original} label={rowLabel} actions={rowActions(entry.original)} t={t} /> : null}
                  </div>
                  {shown.length ? (
                    <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5">
                      {shown.map((c) => (
                        <div key={c.id} data-column={c.id} className="grid min-w-0 gap-0.5">
                          <dt className="text-caption font-medium text-muted-foreground">{c.label}</dt>
                          <dd className="min-w-0 truncate text-body-sm">
                            <CellContent table={table} column={c} entry={entry} />
                          </dd>
                        </div>
                      ))}
                    </dl>
                  ) : null}
                  {more.length || renderDetail ? (
                    <div className="grid gap-2">
                      <button
                        type="button"
                        data-slot="data-table-card-more"
                        aria-expanded={open}
                        aria-controls={detailId}
                        onClick={() => table.toggleExpanded(entry.id)}
                        className="-mx-2 inline-flex min-h-11 w-fit items-center gap-1 rounded-full px-2 text-label text-muted-foreground pressable focus-ring hover:bg-accent hover:text-foreground"
                      >
                        <ChevronRightIcon className={cn("size-4 transition-transform rtl:rotate-180", open && "rotate-90 rtl:rotate-90")} />
                        {open ? t.fewerDetails : t.moreDetails}
                      </button>
                      {open ? (
                        <div id={detailId} className="grid gap-3 border-t border-border pt-3">
                          {more.length ? (
                            <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5">
                              {more.map((c) => (
                                <div key={c.id} className="grid min-w-0 gap-0.5">
                                  <dt className="text-caption font-medium text-muted-foreground">{c.label}</dt>
                                  <dd className="min-w-0 text-body-sm">
                                    <CellContent table={table} column={c} entry={entry} />
                                  </dd>
                                </div>
                              ))}
                            </dl>
                          ) : null}
                          {renderDetail?.(entry.original)}
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </li>
              );
            })}
        {hasMore ? <li ref={(el) => void (sentinelRef.current = el)} aria-hidden="true" className="h-px" /> : null}
      </ul>
    );
  };

  /* ---- empty ---- */
  const emptyContent =
    data.length === 0 && !filtering ? (
      empty ?? <span className="text-muted-foreground">{t.noRowsYet}</span>
    ) : (
      <div className="grid justify-items-center gap-2">
        <span className="text-muted-foreground">
          {t.noRowsMatch(query ? <span className="font-medium text-foreground">“{query}”</span> : undefined)}
        </span>
        <Button variant="outline" size="sm" onClick={table.clearFilters}>
          {t.clearFilters}
        </Button>
      </div>
    );

  const tableSelectState: boolean | "indeterminate" = (() => {
    const ids = table.pageRowIds;
    const n = ids.filter((id) => table.isSelected(id)).length;
    return ids.length > 0 && n === ids.length ? true : n > 0 ? "indeterminate" : false;
  })();

  // Header cells keep their implicit columnheader role.
  const headerCellNav = (id: string) => cellNav(headerKey(id), { role: undefined });

  return (
    <DataTableProvider table={table}>
      <div
        ref={rootRef}
        data-slot="data-table"
        data-density={density}
        data-layout={stacked ? "stack" : "table"}
        data-responsive={responsive}
        data-loading={loading || undefined}
        data-stale={stale || undefined}
        className={cn("@container/dt grid min-w-0 gap-3", className)}
        {...rest}
      >
        {toolbar ? <DataTableToolbar {...(toolbar === true ? {} : toolbar)} sortMenu={stacked || (toolbar !== true && toolbar.sortMenu)} views={views} viewOptions={toolbar === true || toolbar.viewOptions === undefined ? { exportFilename } : toolbar.viewOptions} /> : null}

        {stacked ? (
          table.entries.length === 0 && !showSkeleton ? (
            <div data-slot="data-table-empty" className="rounded-2xl border-2 border-dashed border-border px-4 py-10 text-center text-body-sm">
              {emptyContent}
            </div>
          ) : (
            renderCards()
          )
        ) : (
          <div className="relative min-w-0 overflow-hidden rounded-2xl border border-border bg-card text-card-foreground">
            {busy && !showSkeleton ? (
              <div role="presentation" className="absolute inset-x-0 top-0 z-[5] h-0.5 overflow-hidden">
                <div className="h-full w-1/3 animate-progress bg-foreground/50" />
              </div>
            ) : null}
            <div
              ref={scrollRef}
              data-slot="data-table-scroller"
              data-scrolled-start="true"
              data-scrolled-end="true"
              role={maxHeight ? "region" : undefined}
              aria-label={maxHeight ? label : undefined}
              tabIndex={maxHeight && !grid ? 0 : undefined}
              style={maxHeight ? { maxHeight } : undefined}
              onFocus={revealPastStickyStart}
              className={cn(
                "group/scroller relative w-full overflow-x-auto overscroll-x-contain outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-ring",
                maxHeight && "overflow-y-auto",
              )}
            >
              <table
                ref={tableRef}
                id={`${rootId}-table`}
                role={grid ? (treeGrid ? "treegrid" : "grid") : undefined}
                aria-label={label}
                aria-busy={busy || undefined}
                aria-rowcount={(manual ? (rowCount ?? data.length) : table.viewRows.length + table.entries.filter((e) => e.type === "group").length) + 1}
                aria-multiselectable={grid && selectable ? true : undefined}
                aria-readonly={grid && !editable ? true : undefined}
                onKeyDown={onGridKeyDown}
                className={cn("table-fixed border-separate border-spacing-0 text-body-sm", busy && !showSkeleton && "[&_tbody]:opacity-60 [&_tbody]:transition-opacity")}
                style={{ width: `max(100%, ${totalWidth}px)` }}
              >
                <colgroup>
                  {selectable ? <col style={{ width: SELECT_W }} /> : null}
                  {hasDetail ? <col style={{ width: EXPAND_W }} /> : null}
                  {centerCols.map((c) => (
                    <col key={c.id} style={{ width: colW(c) }} />
                  ))}
                  <col />
                  {rightCols.map((c) => (
                    <col key={c.id} style={{ width: colW(c) }} />
                  ))}
                  {hasActions ? <col style={{ width: ACTIONS_W }} /> : null}
                </colgroup>
                <thead ref={headRef} data-slot="data-table-header" className={cn(sticky && "sticky top-0 z-[2]", "[&_th]:border-b [&_th]:border-border")}>
                  <tr data-nav-row={grid ? "" : undefined} aria-rowindex={1}>
                    {selectable ? (
                      <th
                        scope="col"
                        style={stickyStyle("__select")}
                        {...headerCellNav("__select")}
                        className={cn("h-11 bg-card px-3 align-middle", stickyClass("__select", true), grid && cellFocus)}
                      >
                        <span className="sr-only">{t.selectColumn}</span>
                        <span className="relative grid place-content-center pointer-coarse:after:absolute pointer-coarse:after:-inset-3.5">
                          <Checkbox
                            data-slot="data-table-select-page"
                            aria-label={tableSelectState === true ? t.deselectPage : t.selectPage}
                            checked={tableSelectState}
                            disabled={table.pageRowIds.length === 0}
                            onCheckedChange={(on) => table.togglePageSelected(on === true)}
                          />
                        </span>
                      </th>
                    ) : null}
                    {hasDetail ? (
                      <th scope="col" style={stickyStyle("__expand")} {...headerCellNav("__expand")} className={cn("h-11 bg-card", stickyClass("__expand", true), grid && cellFocus)}>
                        <span className="sr-only">{t.detailsColumn}</span>
                      </th>
                    ) : null}
                    {[...centerCols, null, ...rightCols].map((column) => {
                      if (!column) return <th key="__filler" aria-hidden="true" className="h-11 bg-card p-0" />;
                      const direction = table.getSortDirection(column.id);
                      const over = drag?.over === column.id && drag.id !== column.id ? drag.side : undefined;
                      return (
                        <th
                          key={column.id}
                          scope="col"
                          data-column={column.id}
                          data-pinned={offsets.get(column.id)?.side}
                          data-drop={over}
                          data-dragging={drag?.id === column.id || undefined}
                          aria-sort={direction === "asc" ? "ascending" : direction === "desc" ? "descending" : column.canSort ? "none" : undefined}
                          style={stickyStyle(column.id)}
                          draggable={column.canReorder && !narrow}
                          onDragStart={(e) => {
                            if ((e.target as HTMLElement).closest("[data-slot=data-table-column-resizer]")) return e.preventDefault();
                            e.dataTransfer.effectAllowed = "move";
                            e.dataTransfer.setData("text/plain", column.id);
                            setDrag({ id: column.id });
                          }}
                          onDragOver={(e) => {
                            if (!drag) return;
                            e.preventDefault();
                            const rect = e.currentTarget.getBoundingClientRect();
                            const side = e.clientX < rect.left + rect.width / 2 ? "before" : "after";
                            if (drag.over !== column.id || drag.side !== side) setDrag({ ...drag, over: column.id, side });
                          }}
                          onDrop={(e) => {
                            e.preventDefault();
                            if (drag && drag.id !== column.id) table.moveColumnTo(drag.id, column.id, drag.side ?? "before");
                            setDrag(null);
                          }}
                          onDragEnd={() => setDrag(null)}
                          {...headerCellNav(column.id)}
                          className={cn(
                            "relative h-11 bg-card px-3 text-start align-middle text-caption font-semibold whitespace-nowrap text-muted-foreground",
                            column.align === "end" && "text-end",
                            bordered && "border-x border-border",
                            stickyClass(column.id, true),
                            "data-dragging:opacity-50",
                            "data-[drop=before]:shadow-[inset_2px_0_0_var(--color-ring)] data-[drop=after]:shadow-[inset_-2px_0_0_var(--color-ring)]",
                            grid && cellFocus,
                            column.className,
                          )}
                        >
                          <DataTableColumnHeader column={column.id} />
                          <DataTableColumnResizer column={column.id} />
                        </th>
                      );
                    })}
                    {hasActions ? (
                      <th scope="col" style={stickyStyle("__actions")} {...headerCellNav("__actions")} className={cn("h-11 bg-card", stickyClass("__actions", true), grid && cellFocus)}>
                        <span className="sr-only">{t.actionsColumn}</span>
                      </th>
                    ) : null}
                  </tr>
                </thead>
                <tbody data-slot="data-table-body" className="[&>tr:last-child>td]:border-b-0">
                  {showSkeleton ? (
                    Array.from({ length: 5 }, (_, i) => (
                      <tr key={`skeleton-${i}`} data-slot="data-table-skeleton-row" className="[&>td]:border-b [&>td]:border-border">
                        {Array.from({ length: colSpan }, (_, c) => (
                          <td key={c} className={cn("px-3", cellY)}>
                            {c >= leading && c < leading + displayColumns.length ? <Skeleton className={cn("h-3.5", c === leading ? "w-2/3" : "w-1/2")} /> : null}
                          </td>
                        ))}
                      </tr>
                    ))
                  ) : items.length === 0 ? (
                    <tr>
                      <td colSpan={colSpan} data-slot="data-table-empty" className="px-4 py-10 text-center">
                        <div className="sticky start-0 mx-auto w-fit max-w-full">{emptyContent}</div>
                      </td>
                    </tr>
                  ) : (
                    <>
                      {win.before > 0 ? <tr aria-hidden="true" data-slot="data-table-spacer" style={{ height: win.before }} /> : null}
                      {visibleItems.map(renderRow)}
                      {win.after > 0 ? <tr aria-hidden="true" data-slot="data-table-spacer" style={{ height: win.after }} /> : null}
                    </>
                  )}
                  {hasMore || loadingMore ? (
                    <tr ref={(el) => void (sentinelRef.current = el)} data-slot="data-table-load-more">
                      <td colSpan={colSpan} className="px-4 py-3 text-center text-caption font-medium text-muted-foreground">
                        {loadingMore ? t.loadingMoreRows : hasMore ? (
                          <Button variant="ghost" size="sm" onClick={() => onLoadMore?.()}>
                            {t.loadMore}
                          </Button>
                        ) : null}
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {caption ? <p className="text-body-sm text-muted-foreground">{caption}</p> : null}

        {paginate && !manual ? (
          <DataTablePagination pageSizeOptions={pageSizeOptions} label={t.pagesLabel(label)} />
        ) : paginate && manual ? (
          <DataTablePagination pageSizeOptions={pageSizeOptions} rowCount={rowCount ?? data.length} label={t.pagesLabel(label)} />
        ) : (
          <p data-slot="data-table-status" className="text-caption font-medium tabular-nums text-muted-foreground" aria-live="polite">
            {showSkeleton ? t.loadingRows : t.rowsStatus(formatNumber(table.viewRows.length, table.locale), filtering ? formatNumber(table.totalCount, table.locale) : undefined)}
            {loadingMore ? t.loadingMoreSuffix : ""}
          </p>
        )}

        {selectable && bulkActions ? <DataTableBulkActions<TRow>>{bulkActions}</DataTableBulkActions> : null}
      </div>
    </DataTableProvider>
  );
}
