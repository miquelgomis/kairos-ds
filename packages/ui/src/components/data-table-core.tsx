"use client";

/**
 * The headless engine behind DataTable: column definitions, state, and the row
 * model (filter → sort → group → expand → paginate). No table library; about
 * the size of the features it has. DataTable and the DataTable* pieces read it
 * through context, and you can drive your own markup with `useDataTableEngine`.
 */
import * as React from "react";
import { announce } from "../lib/announce.ts";
import { toCsv as writeCsv } from "../lib/csv.ts";
import {
  formatBytes,
  formatCompact,
  formatCurrency,
  formatDate,
  formatDateTime,
  formatNumber,
  formatPercent,
  formatRelativeTime,
  fromZonedWallTime,
  toIsoDate,
} from "../lib/format.ts";
import { useLocale } from "./locale-provider.tsx";
import { formatHydrationSafeDate, useHydratedNow, useHydrationSafeTimeZone } from "./relative-time.tsx";
import type { DataTableBodyLabels } from "./data-table.tsx";
import type { DataTableBulkActionsLabels } from "./data-table-bulk-actions.tsx";
import type { DataTableColumnHeaderLabels } from "./data-table-column-header.tsx";
import type { DataTableFacetedFilterLabels } from "./data-table-faceted-filter.tsx";
import type { DataTableFilterBuilderLabels } from "./data-table-filter-builder.tsx";
import type { DataTablePaginationLabels } from "./data-table-pagination.tsx";
import type { DataTableToolbarLabels } from "./data-table-toolbar.tsx";
import type { DataTableViewOptionsLabels } from "./data-table-view-options.tsx";

/* ------------------------------------------------------------------------------------------------
 * Labels
 * ----------------------------------------------------------------------------------------------*/

const noLabels: DataTableLabelsInput<DataTableLabels> = {};

/** What the engine itself says: values it formats and what it announces. */
export interface DataTableCoreLabels {
  yes: string;
  no: string;
  /** Group of rows with no value. */
  none: string;
  /** `level` is set for multi-column sorts (Shift+click). */
  sorted: (column: string, direction: "asc" | "desc", level?: number) => string;
  sortRemoved: (column: string) => string;
  moved: (column: string, position: number, total: number) => string;
  pinned: (column: string, side: "left" | "right") => string;
  unpinned: (column: string) => string;
  grouped: (column: string) => string;
  ungrouped: (column: string) => string;
  notSaved: (column: string, message: string) => string;
  /** Used when onCellEdit rejects without a message. */
  couldNotSave: string;
  exported: (rows: number) => string;
}

export const defaultDataTableCoreLabels: DataTableCoreLabels = {
  yes: "Yes",
  no: "No",
  none: "None",
  sorted: (column, direction, level) => `Sorted by ${column}, ${direction === "asc" ? "ascending" : "descending"}${level ? `, level ${level}` : ""}`,
  sortRemoved: (column) => `Sort by ${column} removed`,
  moved: (column, position, total) => `${column} moved to position ${position} of ${total}`,
  pinned: (column, side) => `${column} pinned ${side}`,
  unpinned: (column) => `${column} unpinned`,
  grouped: (column) => `Grouped by ${column}`,
  ungrouped: (column) => `Ungrouped ${column}`,
  notSaved: (column, message) => `${column} was not saved: ${message}`,
  couldNotSave: "Could not save",
  exported: (rows) => `Exported ${rows} ${rows === 1 ? "row" : "rows"}`,
};

/**
 * Every string of DataTable and its pieces, in one flat object: the engine's,
 * the table's, the toolbar's, filters', column menus', view options', bulk bar's
 * and pagination's. Pass any subset as `labels` to DataTable or useDataTableEngine;
 * each piece also takes its own `labels`, which win.
 */
export type DataTableLabels = DataTableCoreLabels &
  DataTableBodyLabels &
  DataTableToolbarLabels &
  DataTableFilterBuilderLabels &
  DataTableColumnHeaderLabels &
  DataTableFacetedFilterLabels &
  DataTableViewOptionsLabels &
  DataTableBulkActionsLabels &
  DataTablePaginationLabels;

/* ------------------------------------------------------------------------------------------------
 * Columns
 * ----------------------------------------------------------------------------------------------*/

export type DataTableValue = string | number | boolean | Date | null | undefined;

/** Drives filtering UI, default sorting, alignment, formatting and editing. */
export type DataTableColumnType = "text" | "number" | "date" | "select" | "boolean";

export type DataTableFormat =
  | "number"
  | "integer"
  | "currency"
  | "percent"
  | "compact"
  | "bytes"
  | "date"
  | "datetime"
  | "relative";

export interface DataTableOption {
  value: string;
  label: string;
}

export type DataTableAggregate = "sum" | "avg" | "count" | "min" | "max" | ((values: DataTableValue[]) => DataTableValue);

export interface DataTableCellContext<TRow> {
  row: TRow;
  /** Row id from getRowId. */
  id: string;
  value: DataTableValue;
  /** The value as text, formatted for the locale. */
  formatted: string;
  /** Nesting depth for sub-rows. */
  depth: number;
  /** Current global search, for highlighting. */
  query: string;
}

export interface DataTableEditable<TRow> {
  /** Editor: defaults from the column type. */
  input?: "text" | "number" | "select";
  /** Return a message to reject the value; null or undefined accepts it. */
  validate?: (value: DataTableValue, row: TRow) => string | null | undefined;
  /** Turn the typed text into the stored value. Default: numbers for number columns. */
  parse?: (text: string) => DataTableValue;
}

export interface DataTableColumn<TRow> {
  /** Stable key, used for sorting, visibility, order and sizing. */
  id: string;
  header: React.ReactNode;
  /** Plain-text name for menus, cards, chips, CSV and announcements. Defaults to header when it is a string. */
  label?: string;
  /** Reads the value used to sort, filter, group, export and edit. */
  accessor?: (row: TRow) => DataTableValue;
  /** Renders the cell. Default: the formatted value, with search matches marked. */
  cell?: (context: DataTableCellContext<TRow>) => React.ReactNode;
  /** Default "text". Number and date columns sort and filter by value, select columns by option. */
  type?: DataTableColumnType;
  /** Values for select columns: filter options, labels and the editor. Derived from data when omitted. */
  options?: readonly DataTableOption[];
  /** Locale-aware formatting of the value. A function receives the value and locale. */
  format?: DataTableFormat | ((value: DataTableValue, locale: string) => string);
  /** ISO 4217 code for format "currency". Default: the LocaleProvider currency. */
  currency?: string;
  /** Default: true when there is an accessor. */
  sortable?: boolean;
  /** Included in the global search. Default: true when there is an accessor. */
  searchable?: boolean;
  /** Has a per-column filter (header menu, faceted filter, builder). Default: true when there is an accessor. */
  filterable?: boolean;
  /** Show a faceted filter button in the toolbar. Default: true for select and boolean columns. */
  facet?: boolean;
  /** Select filters allow several values. Default true. */
  filterMultiple?: boolean;
  /** Can be hidden. Default true. */
  hideable?: boolean;
  /** Can be resized. Default true. */
  resizable?: boolean;
  /** Can be moved. Default true. */
  reorderable?: boolean;
  /** Can be pinned. Default true. */
  pinnable?: boolean;
  /** Can be grouped by. Default: true for select, boolean and text columns with an accessor. */
  groupable?: boolean;
  /** Hidden by default (people can show it from the View menu). */
  hidden?: boolean;
  /** Pinned by default. */
  pin?: "left" | "right";
  /** Width in px. Defaults by type. */
  width?: number;
  minWidth?: number;
  maxWidth?: number;
  /** "end" for numbers. Defaults to "end" for number columns. */
  align?: "start" | "end";
  /**
   * Responsive priority: 1 always shows, 2 hides on phones, 3 hides on tablets
   * and phones. Hidden columns move into the row's detail. Default 2 (the first column 1).
   */
  priority?: 1 | 2 | 3;
  /** The column that names a row: card title in stack mode. Default: the first column. */
  primary?: boolean;
  /** Summary shown on group rows. */
  aggregate?: DataTableAggregate;
  /** Allow inline editing. */
  editable?: boolean | DataTableEditable<TRow>;
  compare?: (a: DataTableValue, b: DataTableValue) => number;
  /** Classes for header and cells. */
  className?: string;
}

/* ------------------------------------------------------------------------------------------------
 * Filters
 * ----------------------------------------------------------------------------------------------*/

export type DataTableFilterOperator =
  | "contains"
  | "notContains"
  | "equals"
  | "notEquals"
  | "startsWith"
  | "gt"
  | "gte"
  | "lt"
  | "lte"
  | "between"
  | "before"
  | "after"
  | "in"
  | "notIn"
  | "isTrue"
  | "isFalse"
  | "isEmpty"
  | "isNotEmpty";

export interface DataTableFilterCondition {
  kind: "condition";
  id: string;
  column: string;
  operator: DataTableFilterOperator;
  /** string, number, ISO date string, [min, max] for between, string[] for in/notIn. */
  value?: unknown;
}

export interface DataTableFilterGroup {
  kind: "group";
  id: string;
  join: "and" | "or";
  children: (DataTableFilterCondition | DataTableFilterGroup)[];
}

export const operatorsByType: Record<DataTableColumnType, readonly DataTableFilterOperator[]> = {
  text: ["contains", "notContains", "equals", "notEquals", "startsWith", "isEmpty", "isNotEmpty"],
  number: ["equals", "notEquals", "gt", "gte", "lt", "lte", "between", "isEmpty", "isNotEmpty"],
  date: ["equals", "before", "after", "between", "isEmpty", "isNotEmpty"],
  select: ["in", "notIn", "isEmpty", "isNotEmpty"],
  boolean: ["isTrue", "isFalse"],
};

export const operatorLabel: Record<DataTableFilterOperator, string> = {
  contains: "contains",
  notContains: "does not contain",
  equals: "is",
  notEquals: "is not",
  startsWith: "starts with",
  gt: ">",
  gte: "≥",
  lt: "<",
  lte: "≤",
  between: "between",
  before: "before",
  after: "after",
  in: "is any of",
  notIn: "is none of",
  isTrue: "is yes",
  isFalse: "is no",
  isEmpty: "is empty",
  isNotEmpty: "is not empty",
};

let filterId = 0;
export const newFilterId = (prefix = "f") => `${prefix}${++filterId}${Math.random().toString(36).slice(2, 6)}`;

export const emptyFilterGroup = (): DataTableFilterGroup => ({ kind: "group", id: "root", join: "and", children: [] });

/** The id of the condition a column's faceted filter owns. */
export const facetId = (columnId: string) => `facet:${columnId}`;

/** A condition with nothing to compare yet is ignored, not "matches nothing". */
export function isConditionActive(c: DataTableFilterCondition): boolean {
  if (c.operator === "isTrue" || c.operator === "isFalse" || c.operator === "isEmpty" || c.operator === "isNotEmpty") return true;
  const v = c.value;
  if (v == null || v === "") return false;
  if (Array.isArray(v)) {
    if (c.operator === "between") return v.some((x) => x != null && x !== "");
    return v.length > 0;
  }
  return true;
}

export function countActiveFilters(group: DataTableFilterGroup): number {
  return group.children.reduce((n, c) => n + (c.kind === "group" ? countActiveFilters(c) : isConditionActive(c) ? 1 : 0), 0);
}

/* ------------------------------------------------------------------------------------------------
 * State
 * ----------------------------------------------------------------------------------------------*/

export interface DataTableSort {
  id: string;
  direction: "asc" | "desc";
}

export type DataTableDensity = "compact" | "comfortable";

export interface DataTableState {
  /** Multi-column sort, in priority order. */
  sort: DataTableSort[];
  /** Column filters and builder conditions, as one AND/OR tree. */
  filters: DataTableFilterGroup;
  /** Global search. */
  search: string;
  columnVisibility: Record<string, boolean>;
  columnOrder: string[];
  columnPinning: { left: string[]; right: string[] };
  /** Widths in px. */
  columnSizing: Record<string, number>;
  /** Selected row ids. */
  selection: string[];
  /** Expanded row ids (sub-rows and detail panels). */
  expanded: string[];
  /** Columns to group by, outermost first. */
  grouping: string[];
  /** Collapsed group ids. */
  collapsedGroups: string[];
  pageIndex: number;
  /** 0 shows every row. */
  pageSize: number;
  density: DataTableDensity;
}

export type DataTableStateUpdate = Partial<DataTableState>;

/** A named snapshot of filters, sort, search, columns and grouping. */
export interface DataTableView {
  id: string;
  name: string;
  state: Partial<Pick<DataTableState, "sort" | "filters" | "search" | "columnVisibility" | "columnOrder" | "columnPinning" | "grouping" | "density">>;
}

export const viewStateKeys = ["sort", "filters", "search", "columnVisibility", "columnOrder", "columnPinning", "grouping", "density"] as const;

/* ------------------------------------------------------------------------------------------------
 * Rows
 * ----------------------------------------------------------------------------------------------*/

export interface DataTableRowEntry<TRow> {
  type: "row";
  key: string;
  id: string;
  original: TRow;
  depth: number;
  parentId?: string;
  hasChildren: boolean;
  expanded: boolean;
  /** 1-based position among all rows of the current view (for aria-rowindex). */
  index: number;
}

export interface DataTableGroupEntry<TRow> {
  type: "group";
  key: string;
  id: string;
  columnId: string;
  value: string;
  label: string;
  depth: number;
  count: number;
  collapsed: boolean;
  aggregates: Record<string, DataTableValue>;
  rows: TRow[];
  index: number;
}

export type DataTableEntry<TRow> = DataTableRowEntry<TRow> | DataTableGroupEntry<TRow>;

interface Node<TRow> {
  id: string;
  original: TRow;
  children: Node<TRow>[];
}

export interface DataTableCellEdit {
  value: DataTableValue;
  /** pending: saving; saved: accepted, shown until the data prop catches up; error: rolled back. */
  status: "pending" | "saved" | "error";
  error?: string;
}

export interface DataTableEditEvent<TRow> {
  row: TRow;
  rowId: string;
  columnId: string;
  value: DataTableValue;
  previous: DataTableValue;
}

/* ------------------------------------------------------------------------------------------------
 * Helpers
 * ----------------------------------------------------------------------------------------------*/

export function columnLabel<T>(c: Pick<DataTableColumn<T>, "label" | "header" | "id">): string {
  return c.label ?? (typeof c.header === "string" ? c.header : c.id);
}

const defaultWidth: Record<DataTableColumnType, number> = { text: 200, number: 120, date: 150, select: 140, boolean: 104 };

export function toComparable(value: DataTableValue): string | number {
  if (value instanceof Date) return value.getTime();
  if (typeof value === "boolean") return value ? 1 : 0;
  if (value == null) return "";
  return value;
}

export function valueToText(value: DataTableValue): string {
  if (value == null) return "";
  if (value instanceof Date) return value.toISOString();
  return String(value);
}

function defaultCompare(a: DataTableValue, b: DataTableValue): number {
  const x = toComparable(a);
  const y = toComparable(b);
  if (typeof x === "number" && typeof y === "number") return x - y;
  return String(x).localeCompare(String(y), undefined, { numeric: true, sensitivity: "base" });
}

const isEmptyValue = (v: DataTableValue) => v == null || v === "" || (typeof v === "number" && Number.isNaN(v));

/** The instant a "YYYY-MM-DD" day starts in `timeZone` (default: the runtime's zone), `offset` days later. */
function dayStartIn(day: string, timeZone: string | undefined, offset = 0): number | undefined {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!m) return undefined;
  return fromZonedWallTime(new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + offset), timeZone).getTime();
}

function toTime(v: unknown, timeZone: string | undefined): number | undefined {
  if (v instanceof Date) return v.getTime();
  if (typeof v === "number") return v;
  if (typeof v === "string" && v) {
    const t = dayStartIn(v, timeZone) ?? Date.parse(v);
    return Number.isNaN(t) ? undefined : t;
  }
  return undefined;
}

function toNumber(v: unknown): number | undefined {
  if (v == null || v === "") return undefined;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isNaN(n) ? undefined : n;
}

/**
 * Does one value satisfy one condition? Date conditions compare calendar days
 * ("2026-01-06") in `timeZone`, the zone the cells print in (default: the runtime's).
 */
export function matchCondition(type: DataTableColumnType, value: DataTableValue, c: DataTableFilterCondition, timeZone?: string): boolean {
  if (!isConditionActive(c)) return true;
  const op = c.operator;
  if (op === "isEmpty") return isEmptyValue(value);
  if (op === "isNotEmpty") return !isEmptyValue(value);
  if (op === "isTrue") return value === true;
  if (op === "isFalse") return value === false || value == null;
  if (op === "in" || op === "notIn") {
    const set = new Set((c.value as unknown[]).map(String));
    const hit = set.has(valueToText(value));
    return op === "in" ? hit : !hit;
  }
  if (type === "number" || type === "date") {
    const conv = type === "date" ? (x: unknown) => toTime(x, timeZone) : toNumber;
    const v = conv(value);
    if (op === "between") {
      const [lo, hi] = (c.value as unknown[]) ?? [];
      const a = conv(lo);
      // A date range includes the whole last day, up to the next day's start in the zone (23 or 25 hours across DST).
      const nextDay = type === "date" && typeof hi === "string" ? dayStartIn(hi, timeZone, 1) : undefined;
      const b = nextDay !== undefined ? nextDay - 1 : conv(hi);
      if (v === undefined) return false;
      return (a === undefined || v >= a) && (b === undefined || v <= b);
    }
    const target = conv(c.value);
    if (v === undefined || target === undefined) return false;
    if (type === "date" && (op === "equals" || op === "notEquals")) {
      const same = toIsoDate(v, timeZone) === toIsoDate(target, timeZone);
      return op === "equals" ? same : !same;
    }
    switch (op) {
      case "equals": return v === target;
      case "notEquals": return v !== target;
      case "gt": case "after": return v > target;
      case "gte": return v >= target;
      case "lt": case "before": return v < target;
      case "lte": return v <= target;
      default: return true;
    }
  }
  const text = valueToText(value).toLowerCase();
  const target = String(c.value).toLowerCase();
  switch (op) {
    case "contains": return text.includes(target);
    case "notContains": return !text.includes(target);
    case "equals": return text === target;
    case "notEquals": return text !== target;
    case "startsWith": return text.startsWith(target);
    default: return true;
  }
}

/** Escape a CSV field. */

/* ------------------------------------------------------------------------------------------------
 * Resolved columns
 * ----------------------------------------------------------------------------------------------*/

export interface DataTableResolvedColumn<TRow> extends DataTableColumn<TRow> {
  label: string;
  type: DataTableColumnType;
  align: "start" | "end";
  priority: 1 | 2 | 3;
  width: number;
  minWidth: number;
  maxWidth: number;
  visible: boolean;
  pinned: "left" | "right" | false;
  canSort: boolean;
  canFilter: boolean;
  canSearch: boolean;
  canHide: boolean;
  canResize: boolean;
  canReorder: boolean;
  canPin: boolean;
  canGroup: boolean;
  isFacet: boolean;
  /** Options, given or derived from the data. */
  resolvedOptions: readonly DataTableOption[];
  editor: DataTableEditable<TRow> | null;
}

/* ------------------------------------------------------------------------------------------------
 * Engine
 * ----------------------------------------------------------------------------------------------*/

export interface DataTableEngineOptions<TRow> {
  columns: readonly DataTableColumn<TRow>[];
  data: readonly TRow[];
  /** Stable id per row. Default: the index path. */
  getRowId?: (row: TRow, index: number, parentId?: string) => string;
  /** Children of a row, for tree rows. */
  getSubRows?: (row: TRow) => readonly TRow[] | undefined;
  /** Plain-text name of a row: checkbox labels, card titles. Default: the primary column's text. */
  getRowLabel?: (row: TRow) => string;
  /** Controlled state, any subset. */
  state?: Partial<DataTableState>;
  defaultState?: Partial<DataTableState>;
  /** Called with the next full state and the keys that changed. */
  onStateChange?: (state: DataTableState, changed: (keyof DataTableState)[]) => void;
  /**
   * Server-side mode: `data` is already the current page, filtered and sorted
   * by you from the state. Pass `rowCount` for pagination.
   */
  manual?: boolean;
  /** Total rows on the server (manual mode). */
  rowCount?: number;
  /** Server-side facet counts: column id → value → count. */
  facetCounts?: Record<string, Record<string, number>>;
  /** Persist an inline edit. Update `data` here; return a promise to show it as pending and roll back on rejection. */
  onCellEdit?: (edit: DataTableEditEvent<TRow>) => void | Promise<void>;
  /** Override the LocaleProvider locale for formatting. */
  locale?: string;
  /**
   * The clock for `format: "relative"` columns. Default: the browser clock, read
   * after hydration (prerendered HTML prints the absolute date instead, so it never
   * mismatches). Pin it for tests and screenshots.
   */
  now?: Date | number;
  /** Every string of the table and its pieces, for translation. Defaults in defaultDataTableLabels. */
  labels?: DataTableLabelsInput<DataTableLabels>;
}

export interface DataTableInstance<TRow> {
  options: DataTableEngineOptions<TRow>;
  state: DataTableState;
  locale: string;
  /** The `labels` passed to the engine (not merged with defaults); pieces read them with useDataTableLabels. */
  labels: DataTableLabelsInput<DataTableLabels>;
  setState: (update: DataTableStateUpdate | ((state: DataTableState) => DataTableStateUpdate)) => void;
  /** All columns in display order (pinned left, center, pinned right), hidden included. */
  columns: DataTableResolvedColumn<TRow>[];
  /** Visible columns in display order. */
  visibleColumns: DataTableResolvedColumn<TRow>[];
  getColumn: (id: string) => DataTableResolvedColumn<TRow> | undefined;
  /** The current page, flattened: group rows, rows and expanded sub-rows. */
  entries: DataTableEntry<TRow>[];
  /** Every row of the current view (all pages), flattened, without groups. */
  viewRows: DataTableRowEntry<TRow>[];
  /** Top-level rows after filtering (all pages); rowCount in manual mode. */
  rowCount: number;
  /** Total rows before filtering. */
  totalCount: number;
  pageCount: number;
  getValue: (row: TRow, columnId: string, rowId?: string) => DataTableValue;
  formatValue: (column: DataTableResolvedColumn<TRow>, value: DataTableValue) => string;
  getRowLabel: (row: TRow) => string;
  /* sorting */
  toggleSort: (columnId: string, multi?: boolean) => void;
  setSortFor: (columnId: string, direction: "asc" | "desc" | null) => void;
  getSortIndex: (columnId: string) => number;
  getSortDirection: (columnId: string) => "asc" | "desc" | undefined;
  /* filtering */
  setSearch: (search: string) => void;
  getColumnFilter: (columnId: string) => DataTableFilterCondition | undefined;
  setColumnFilter: (columnId: string, condition: Omit<DataTableFilterCondition, "kind" | "id" | "column"> | null) => void;
  setFilters: (filters: DataTableFilterGroup) => void;
  removeFilter: (id: string) => void;
  clearFilters: () => void;
  activeFilterCount: number;
  /** value → count for a column, ignoring that column's own filter. A boolean column counts rows with no value under "false", as the isFalse filter ("is no") matches them. */
  getFacets: (columnId: string) => Map<string, number>;
  /* columns */
  setColumnVisible: (columnId: string, visible: boolean) => void;
  moveColumn: (columnId: string, delta: number) => void;
  moveColumnTo: (columnId: string, targetId: string, side?: "before" | "after") => void;
  pinColumn: (columnId: string, side: "left" | "right" | false) => void;
  resizeColumn: (columnId: string, width: number) => void;
  resetColumnSize: (columnId: string) => void;
  resetColumns: () => void;
  /* selection */
  isSelected: (rowId: string) => boolean;
  toggleRowSelected: (rowId: string, selected?: boolean) => void;
  /** Rows on the current page that can be selected. */
  pageRowIds: string[];
  togglePageSelected: (selected: boolean) => void;
  /** Select every row of the current view (all pages). */
  selectAllInView: () => void;
  clearSelection: () => void;
  selectedRows: TRow[];
  /* expansion and grouping */
  isExpanded: (rowId: string) => boolean;
  toggleExpanded: (rowId: string, expanded?: boolean) => void;
  toggleGrouping: (columnId: string) => void;
  toggleGroupCollapsed: (groupId: string) => void;
  /* pagination */
  setPageIndex: (pageIndex: number) => void;
  setPageSize: (pageSize: number) => void;
  /* density */
  setDensity: (density: DataTableDensity) => void;
  /* editing */
  getEdit: (rowId: string, columnId: string) => DataTableCellEdit | undefined;
  commitEdit: (rowId: string, columnId: string, value: DataTableValue) => Promise<boolean>;
  /* export */
  toCsv: () => string;
  exportCsv: (filename?: string) => void;
  /* views */
  applyView: (view: DataTableView) => void;
  /** The parts of the state a view stores. */
  snapshot: () => DataTableView["state"];
}

function resolveColumns<TRow>(columns: readonly DataTableColumn<TRow>[], data: readonly TRow[], state: DataTableState): DataTableResolvedColumn<TRow>[] {
  const resolved = columns.map((c, i): DataTableResolvedColumn<TRow> => {
    const type = c.type ?? "text";
    const has = Boolean(c.accessor);
    let options = c.options;
    if (!options && type === "select" && c.accessor) {
      const seen = new Set<string>();
      for (const row of data) {
        const v = valueToText(c.accessor(row));
        if (v) seen.add(v);
      }
      options = [...seen].sort((a, b) => a.localeCompare(b)).map((v) => ({ value: v, label: v }));
    }
    const editor = c.editable ? (c.editable === true ? {} : c.editable) : null;
    const minWidth = c.minWidth ?? 64;
    const maxWidth = c.maxWidth ?? 800;
    return {
      ...c,
      label: columnLabel(c),
      type,
      align: c.align ?? (type === "number" ? "end" : "start"),
      priority: c.priority ?? (i === 0 ? 1 : 2),
      width: Math.min(maxWidth, Math.max(minWidth, state.columnSizing[c.id] ?? c.width ?? defaultWidth[type])),
      minWidth,
      maxWidth,
      visible: state.columnVisibility[c.id] ?? !c.hidden,
      pinned: state.columnPinning.left.includes(c.id) ? "left" : state.columnPinning.right.includes(c.id) ? "right" : false,
      canSort: c.sortable ?? has,
      canFilter: c.filterable ?? has,
      canSearch: c.searchable ?? has,
      canHide: c.hideable ?? true,
      canResize: c.resizable ?? true,
      canReorder: c.reorderable ?? true,
      canPin: c.pinnable ?? true,
      canGroup: c.groupable ?? (has && type !== "number" && type !== "date"),
      isFacet: (c.facet ?? (type === "select" || type === "boolean")) && has && (c.filterable ?? true),
      resolvedOptions: options ?? [],
      editor: editor && has ? editor : null,
    };
  });
  const byId = new Map(resolved.map((c) => [c.id, c]));
  const order = [...state.columnOrder.filter((id) => byId.has(id)), ...resolved.map((c) => c.id).filter((id) => !state.columnOrder.includes(id))];
  const left = state.columnPinning.left.filter((id) => byId.has(id));
  const right = state.columnPinning.right.filter((id) => byId.has(id));
  const center = order.filter((id) => !left.includes(id) && !right.includes(id));
  return [...left, ...center, ...right].map((id) => byId.get(id)!);
}

export function defaultDataTableState<TRow>(columns: readonly DataTableColumn<TRow>[]): DataTableState {
  return {
    sort: [],
    filters: emptyFilterGroup(),
    search: "",
    columnVisibility: {},
    columnOrder: columns.map((c) => c.id),
    columnPinning: {
      left: columns.filter((c) => c.pin === "left").map((c) => c.id),
      right: columns.filter((c) => c.pin === "right").map((c) => c.id),
    },
    columnSizing: {},
    selection: [],
    expanded: [],
    grouping: [],
    collapsedGroups: [],
    pageIndex: 0,
    pageSize: 20,
    density: "comfortable",
  };
}

/** The table engine. Pure state and derived rows; render them however you like. */
export function useDataTableEngine<TRow>(options: DataTableEngineOptions<TRow>): DataTableInstance<TRow> {
  const { columns, data, getSubRows, manual = false, onStateChange, onCellEdit, getRowId: getRowIdOption, getRowLabel: getRowLabelOption } = options;
  const { locale: contextLocale, currency, timeZone } = useLocale(options.locale);
  const locale = contextLocale;
  const labelsOption = options.labels;
  const yes = labelsOption?.yes ?? defaultDataTableCoreLabels.yes;
  const no = labelsOption?.no ?? defaultDataTableCoreLabels.no;
  const none = labelsOption?.none ?? defaultDataTableCoreLabels.none;
  // Announcements run in handlers: they read the latest labels through a ref.
  const wordingRef = React.useRef<DataTableCoreLabels>(defaultDataTableCoreLabels);
  React.useLayoutEffect(() => {
    wordingRef.current = { ...defaultDataTableCoreLabels, ...labelsOption };
  });
  // Dates and date-times are instants: print them in a zone the server and the hydrating render share.
  const displayZone = useHydrationSafeTimeZone();
  const hasRelative = options.columns.some((c) => c.format === "relative");
  const now = useHydratedNow({ enabled: hasRelative, fixed: options.now });
  const relative = React.useCallback(
    (value: Date | number) => (now === null ? formatHydrationSafeDate(value, locale, timeZone) : formatRelativeTime(value, locale, { now })),
    [now, locale, timeZone],
  );

  const [inner, setInner] = React.useState<DataTableState>(() => ({ ...defaultDataTableState(columns), ...options.defaultState }));
  const controlled = options.state;
  const state = React.useMemo<DataTableState>(() => ({ ...inner, ...controlled }), [inner, controlled]);
  const stateRef = React.useRef(state);
  React.useLayoutEffect(() => {
    stateRef.current = state;
  });

  const setState = React.useCallback(
    (update: DataTableStateUpdate | ((s: DataTableState) => DataTableStateUpdate)) => {
      const patch = typeof update === "function" ? update(stateRef.current) : update;
      const next = { ...stateRef.current, ...patch };
      stateRef.current = next;
      setInner((prev) => ({ ...prev, ...patch }));
      onStateChange?.(next, Object.keys(patch) as (keyof DataTableState)[]);
    },
    [onStateChange],
  );

  // A saved edit remembers the data it was made against (`base`): once data is newer, data is the truth.
  const [edits, setEdits] = React.useState<Map<string, DataTableCellEdit & { base?: readonly TRow[] }>>(() => new Map());
  // New data supersedes accepted edits: the source of truth has caught up.
  const [editsData, setEditsData] = React.useState(data);
  if (data !== editsData) {
    setEditsData(data);
    setEdits((m) => {
      if (![...m.values()].some((e) => e.status === "saved")) return m;
      return new Map([...m].filter(([, e]) => e.status !== "saved"));
    });
  }
  const editKey = (rowId: string, columnId: string) => `${rowId}\u0000${columnId}`;
  // A save that resolves after data already changed (a synchronous onCellEdit that updates, and maybe
  // normalizes, the value) must not leave its typed value over what data now holds.
  const liveEdit = React.useCallback(
    (key: string) => {
      const edit = edits.get(key);
      return edit && edit.status === "saved" && edit.base !== data ? undefined : edit;
    },
    [edits, data],
  );

  const allColumns = React.useMemo(() => resolveColumns(columns, data, state), [columns, data, state]);
  const byId = React.useMemo(() => new Map(allColumns.map((c) => [c.id, c])), [allColumns]);
  const visibleColumns = React.useMemo(() => allColumns.filter((c) => c.visible), [allColumns]);

  const getRowId = React.useCallback(
    (row: TRow, index: number, parentId?: string) => getRowIdOption?.(row, index, parentId) ?? (parentId ? `${parentId}.${index}` : String(index)),
    [getRowIdOption],
  );

  const tree = React.useMemo(() => {
    const build = (rows: readonly TRow[], parentId?: string): Node<TRow>[] =>
      rows.map((row, i) => {
        const id = getRowId(row, i, parentId);
        const sub = getSubRows?.(row);
        return { id, original: row, children: sub?.length ? build(sub, id) : [] };
      });
    return build(data);
  }, [data, getRowId, getSubRows]);

  const getValue = React.useCallback(
    (row: TRow, columnId: string, rowId?: string): DataTableValue => {
      if (rowId !== undefined) {
        const edit = liveEdit(editKey(rowId, columnId));
        if (edit && edit.status !== "error") return edit.value;
      }
      return byId.get(columnId)?.accessor?.(row);
    },
    [byId, liveEdit],
  );

  const formatValue = React.useCallback(
    (column: DataTableResolvedColumn<TRow>, value: DataTableValue): string => {
      if (value == null || value === "") return "";
      const f = column.format;
      if (typeof f === "function") return f(value, locale);
      try {
        if (typeof value === "number") {
          switch (f) {
            case "integer": return formatNumber(value, locale, { maximumFractionDigits: 0 });
            case "currency": return formatCurrency(value, column.currency ?? currency, locale);
            case "percent": return formatPercent(value, locale);
            case "compact": return formatCompact(value, locale);
            case "bytes": return formatBytes(value, locale);
            case "date": return formatDate(value, locale, { style: "medium", timeZone: displayZone });
            case "datetime": return formatDateTime(value, locale, { style: "medium", timeZone: displayZone });
            case "relative": return relative(value);
            default: return column.type === "date" ? formatDate(value, locale, { style: "medium", timeZone: displayZone }) : formatNumber(value, locale);
          }
        }
        if (value instanceof Date) {
          if (f === "datetime") return formatDateTime(value, locale, { style: "medium", timeZone: displayZone });
          if (f === "relative") return relative(value);
          return formatDate(value, locale, { style: "medium", timeZone: displayZone });
        }
      } catch {
        return valueToText(value);
      }
      if (typeof value === "boolean") return value ? yes : no;
      if (column.type === "select") return column.resolvedOptions.find((o) => o.value === value)?.label ?? String(value);
      return String(value);
    },
    [locale, currency, relative, displayZone, yes, no],
  );

  const primary = allColumns.find((c) => c.primary) ?? allColumns[0];
  const getRowLabel = React.useCallback(
    (row: TRow) => getRowLabelOption?.(row) ?? (primary ? valueToText(primary.accessor?.(row)) : ""),
    [getRowLabelOption, primary],
  );

  /* ---- filtering ---- */

  const searchText = React.useCallback(
    (row: TRow, rowId: string) =>
      allColumns
        .filter((c) => c.canSearch && c.accessor)
        .map((c) => {
          const v = getValue(row, c.id, rowId);
          return `${valueToText(v)} ${c.type !== "text" ? formatValue(c, v) : ""}`;
        })
        .join(" \u0000 ")
        .toLowerCase(),
    [allColumns, getValue, formatValue],
  );

  const matchesGroup = React.useCallback(
    (node: Node<TRow>, root: DataTableFilterGroup, skipId?: string): boolean => {
      const matches = (group: DataTableFilterGroup): boolean => {
        const test = (child: DataTableFilterCondition | DataTableFilterGroup): boolean => {
          if (child.kind === "group") return matches(child);
          const column = byId.get(child.column);
          if (!column) return true;
          return matchCondition(column.type, getValue(node.original, column.id, node.id), child, displayZone);
        };
        const live = group.children
          .filter((child) => child.id !== skipId)
          .filter((child) => (child.kind === "group" ? child.children.length > 0 : isConditionActive(child)));
        // Faceted filters always narrow (AND), whatever join the builder set on the rest.
        const facets = live.filter((c) => c.id.startsWith("facet:"));
        const rest = live.filter((c) => !c.id.startsWith("facet:"));
        if (!facets.every(test)) return false;
        if (rest.length === 0) return true;
        return group.join === "and" ? rest.every(test) : rest.some(test);
      };
      return matches(root);
    },
    [byId, getValue, displayZone],
  );

  const query = state.search.trim().toLowerCase();
  const filtering = !manual && (query.length > 0 || countActiveFilters(state.filters) > 0);

  const filterTree = React.useCallback(
    (nodes: Node<TRow>[], skipId?: string): Node<TRow>[] => {
      const walk = (list: Node<TRow>[]): Node<TRow>[] => {
        const out: Node<TRow>[] = [];
        for (const node of list) {
          const children = node.children.length ? walk(node.children) : [];
          const self = (!query || searchText(node.original, node.id).includes(query)) && matchesGroup(node, state.filters, skipId);
          if (self || children.length) out.push({ ...node, children });
        }
        return out;
      };
      return walk(nodes);
    },
    [query, searchText, matchesGroup, state.filters],
  );

  const filtered = React.useMemo(() => (filtering ? filterTree(tree) : tree), [filtering, filterTree, tree]);

  /* ---- sorting ---- */

  const sorted = React.useMemo(() => {
    if (manual || state.sort.length === 0) return filtered;
    const rules = state.sort
      .map((s) => ({ s, c: byId.get(s.id) }))
      .filter((r): r is { s: DataTableSort; c: DataTableResolvedColumn<TRow> } => Boolean(r.c?.accessor));
    if (!rules.length) return filtered;
    const cmp = (a: Node<TRow>, b: Node<TRow>) => {
      for (const { s, c } of rules) {
        const x = getValue(a.original, c.id, a.id);
        const y = getValue(b.original, c.id, b.id);
        // Empty values sort last in both directions.
        const ex = isEmptyValue(x);
        const ey = isEmptyValue(y);
        if (ex || ey) {
          if (ex && ey) continue;
          return ex ? 1 : -1;
        }
        const r = c.compare ? c.compare(x, y) : c.type === "select" ? defaultCompare(formatValue(c, x), formatValue(c, y)) : defaultCompare(x, y);
        if (r !== 0) return s.direction === "asc" ? r : -r;
      }
      return 0;
    };
    const sortNodes = (nodes: Node<TRow>[]): Node<TRow>[] =>
      [...nodes].sort(cmp).map((n) => (n.children.length ? { ...n, children: sortNodes(n.children) } : n));
    return sortNodes(filtered);
  }, [manual, state.sort, filtered, byId, getValue, formatValue]);

  /* ---- grouping and flattening ---- */

  type Top = { kind: "group"; entry: Omit<DataTableGroupEntry<TRow>, "index">; children: Top[] } | { kind: "row"; node: Node<TRow> };

  const grouped = React.useMemo((): Top[] => {
    const groupCols = state.grouping.map((id) => byId.get(id)).filter((c): c is DataTableResolvedColumn<TRow> => Boolean(c?.accessor));
    const build = (nodes: Node<TRow>[], level: number, prefix: string): Top[] => {
      const column = groupCols[level];
      if (!column) return nodes.map((node) => ({ kind: "row" as const, node }));
      const buckets = new Map<string, Node<TRow>[]>();
      for (const node of nodes) {
        const key = valueToText(getValue(node.original, column.id, node.id));
        const list = buckets.get(key);
        if (list) list.push(node);
        else buckets.set(key, [node]);
      }
      const dir = state.sort.find((s) => s.id === column.id)?.direction ?? "asc";
      const keys = [...buckets.keys()].sort((a, b) => (dir === "asc" ? 1 : -1) * defaultCompare(a, b));
      return keys.map((key) => {
        const members = buckets.get(key)!;
        const id = `${prefix}${column.id}:${key}`;
        const rows = members.map((m) => m.original);
        const aggregates: Record<string, DataTableValue> = {};
        for (const c of allColumns) {
          if (!c.aggregate || !c.accessor) continue;
          const values = members.map((m) => getValue(m.original, c.id, m.id));
          const nums = values.map(toComparable).filter((v): v is number => typeof v === "number");
          aggregates[c.id] =
            typeof c.aggregate === "function"
              ? c.aggregate(values)
              : c.aggregate === "count"
                ? values.length
                : c.aggregate === "sum"
                  ? nums.reduce((s, n) => s + n, 0)
                  : c.aggregate === "avg"
                    ? nums.length ? nums.reduce((s, n) => s + n, 0) / nums.length : null
                    : c.aggregate === "min"
                      ? nums.length ? Math.min(...nums) : null
                      : nums.length ? Math.max(...nums) : null;
        }
        const sample = members[0]!;
        const raw = getValue(sample.original, column.id, sample.id);
        return {
          kind: "group" as const,
          entry: {
            type: "group" as const,
            key: `group:${id}`,
            id,
            columnId: column.id,
            value: key,
            label: key === "" ? none : formatValue(column, raw),
            depth: level,
            count: members.length,
            collapsed: state.collapsedGroups.includes(id),
            aggregates,
            rows,
          },
          children: build(members, level + 1, `${id}/`),
        };
      });
    };
    return build(sorted, 0, "");
  }, [sorted, state.grouping, state.collapsedGroups, state.sort, byId, allColumns, getValue, formatValue, none]);

  const pageSize = state.pageSize;
  const topCount = manual ? (options.rowCount ?? data.length) : grouped.length;
  const pageCount = pageSize > 0 ? Math.max(1, Math.ceil(topCount / pageSize)) : 1;
  const pageIndex = Math.min(state.pageIndex, pageCount - 1);
  const forceExpand = filtering;

  const { entries, viewRows } = React.useMemo(() => {
    const all: DataTableEntry<TRow>[] = [];
    const rowsOnly: DataTableRowEntry<TRow>[] = [];
    const tops: number[] = [];
    let index = 0;
    const pushNode = (node: Node<TRow>, depth: number, top: number, parentId?: string) => {
      // While filtering, ancestors of matches open so the matches can be seen.
      const expanded = state.expanded.includes(node.id) || (forceExpand && node.children.length > 0);
      const entry: DataTableRowEntry<TRow> = {
        type: "row",
        key: node.id,
        id: node.id,
        original: node.original,
        depth,
        parentId,
        hasChildren: node.children.length > 0,
        expanded,
        index: ++index,
      };
      all.push(entry);
      tops.push(top);
      rowsOnly.push(entry);
      if (expanded) for (const child of node.children) pushNode(child, depth + 1, top, node.id);
    };
    const pushTop = (item: Top, top: number) => {
      if (item.kind === "row") return pushNode(item.node, 0, top);
      all.push({ ...item.entry, index: ++index });
      tops.push(top);
      if (!item.entry.collapsed) for (const child of item.children) pushTop(child, top);
    };
    grouped.forEach((item, i) => pushTop(item, i));
    if (manual || pageSize <= 0) return { entries: all, viewRows: rowsOnly };
    const from = pageIndex * pageSize;
    const to = from + pageSize;
    return { entries: all.filter((_, i) => tops[i]! >= from && tops[i]! < to), viewRows: rowsOnly };
  }, [grouped, state.expanded, forceExpand, manual, pageSize, pageIndex]);

  const totalCount = manual ? (options.rowCount ?? data.length) : tree.length;

  /* ---- facets ---- */

  const getFacets = React.useCallback(
    (columnId: string) => {
      const counts = new Map<string, number>();
      const server = options.facetCounts?.[columnId];
      if (server) {
        for (const [k, v] of Object.entries(server)) counts.set(k, v);
        return counts;
      }
      const column = byId.get(columnId);
      if (!column?.accessor) return counts;
      const base = manual ? tree : filterTree(tree, facetId(columnId));
      // A boolean with no value counts as "No", as the isFalse filter matches it.
      const keyOf = (v: DataTableValue) => (column.type === "boolean" && v == null ? "false" : valueToText(v));
      const walk = (nodes: Node<TRow>[]) => {
        for (const n of nodes) {
          const key = keyOf(getValue(n.original, columnId, n.id));
          counts.set(key, (counts.get(key) ?? 0) + 1);
          if (n.children.length) walk(n.children);
        }
      };
      walk(base);
      return counts;
    },
    [options.facetCounts, byId, manual, tree, filterTree, getValue],
  );

  /* ---- actions ---- */

  const toggleSort = (columnId: string, multi = false) => {
    const current = stateRef.current.sort;
    const existing = current.find((s) => s.id === columnId);
    const nextDir: "asc" | "desc" | null = !existing ? "asc" : existing.direction === "asc" ? "desc" : null;
    let next: DataTableSort[];
    if (multi) {
      next = nextDir === null ? current.filter((s) => s.id !== columnId) : existing ? current.map((s) => (s.id === columnId ? { id: columnId, direction: nextDir } : s)) : [...current, { id: columnId, direction: nextDir }];
    } else {
      next = nextDir === null ? [] : [{ id: columnId, direction: nextDir }];
    }
    setState({ sort: next, pageIndex: 0 });
    const label = byId.get(columnId)?.label ?? columnId;
    const w = wordingRef.current;
    announce(nextDir ? w.sorted(label, nextDir, next.length > 1 ? next.findIndex((s) => s.id === columnId) + 1 : undefined) : w.sortRemoved(label));
  };

  const setSortFor = (columnId: string, direction: "asc" | "desc" | null) => {
    const current = stateRef.current.sort;
    const others = current.filter((s) => s.id !== columnId);
    setState({ sort: direction ? (current.length > 1 ? [...others, { id: columnId, direction }] : [{ id: columnId, direction }]) : others, pageIndex: 0 });
    const label = byId.get(columnId)?.label ?? columnId;
    announce(direction ? wordingRef.current.sorted(label, direction) : wordingRef.current.sortRemoved(label));
  };

  const getColumnFilter = (columnId: string) =>
    state.filters.children.find((c): c is DataTableFilterCondition => c.kind === "condition" && c.id === facetId(columnId));

  const setColumnFilter: DataTableInstance<TRow>["setColumnFilter"] = (columnId, condition) => {
    const root = stateRef.current.filters;
    const id = facetId(columnId);
    const without = root.children.filter((c) => c.id !== id);
    const children = condition ? [...without, { kind: "condition" as const, id, column: columnId, ...condition }] : without;
    // Faceted filters live at the root; matchesGroup always ANDs them.
    setState({ filters: { ...root, children }, pageIndex: 0 });
  };

  const removeFilterFrom = (group: DataTableFilterGroup, id: string): DataTableFilterGroup => ({
    ...group,
    children: group.children.filter((c) => c.id !== id).map((c) => (c.kind === "group" ? removeFilterFrom(c, id) : c)),
  });

  const moveColumnTo = (columnId: string, targetId: string, side: "before" | "after" = "before") => {
    if (columnId === targetId) return;
    const order = allColumns.map((c) => c.id).filter((id) => id !== columnId);
    const at = order.indexOf(targetId);
    if (at < 0) return;
    order.splice(side === "before" ? at : at + 1, 0, columnId);
    // Moving across a pinned edge takes the column's pin side.
    const target = byId.get(targetId);
    const pinning = stateRef.current.columnPinning;
    const strip = { left: pinning.left.filter((id) => id !== columnId), right: pinning.right.filter((id) => id !== columnId) };
    if (target?.pinned === "left") strip.left = order.filter((id) => id === columnId || strip.left.includes(id));
    if (target?.pinned === "right") strip.right = order.filter((id) => id === columnId || strip.right.includes(id));
    setState({ columnOrder: order, columnPinning: strip });
    const label = byId.get(columnId)?.label ?? columnId;
    announce(wordingRef.current.moved(label, order.indexOf(columnId) + 1, order.length));
  };

  const pageRowIds = entries.filter((e): e is DataTableRowEntry<TRow> => e.type === "row").map((e) => e.id);
  const selectionSet = new Set(state.selection);

  const allNodes = React.useMemo(() => {
    const map = new Map<string, TRow>();
    const walk = (nodes: Node<TRow>[]) => {
      for (const n of nodes) {
        map.set(n.id, n.original);
        if (n.children.length) walk(n.children);
      }
    };
    walk(tree);
    return map;
  }, [tree]);

  const viewColumnsForCsv = visibleColumns.filter((c) => c.accessor);
  // lib/csv writes it: quoting, and cells a spreadsheet would run as formulas get an apostrophe.
  // Numbers stay numbers (a negative amount is not a formula).
  const toCsv = () =>
    writeCsv([
      viewColumnsForCsv.map((c) => c.label),
      ...viewRows.map((r) =>
        viewColumnsForCsv.map((c) => {
          const v = getValue(r.original, c.id, r.id);
          return typeof v === "number" && Number.isFinite(v) ? v : valueToText(v);
        }),
      ),
    ]);

  const instance: DataTableInstance<TRow> = {
    options,
    state: { ...state, pageIndex },
    locale,
    labels: labelsOption ?? noLabels,
    setState,
    columns: allColumns,
    visibleColumns,
    getColumn: (id) => byId.get(id),
    entries,
    viewRows,
    rowCount: topCount,
    totalCount,
    pageCount,
    getValue,
    formatValue,
    getRowLabel,
    toggleSort,
    setSortFor,
    getSortIndex: (id) => state.sort.findIndex((s) => s.id === id),
    getSortDirection: (id) => state.sort.find((s) => s.id === id)?.direction,
    setSearch: (search) => setState({ search, pageIndex: 0 }),
    getColumnFilter,
    setColumnFilter,
    setFilters: (filters) => setState({ filters, pageIndex: 0 }),
    removeFilter: (id) => setState((s) => ({ filters: removeFilterFrom(s.filters, id), pageIndex: 0 })),
    clearFilters: () => setState({ filters: emptyFilterGroup(), search: "", pageIndex: 0 }),
    activeFilterCount: countActiveFilters(state.filters),
    getFacets,
    setColumnVisible: (id, visible) => {
      // Never hide the last visible column: an empty table explains nothing.
      if (!visible && visibleColumns.length <= 1) return;
      setState((s) => ({ columnVisibility: { ...s.columnVisibility, [id]: visible } }));
    },
    moveColumn: (id, delta) => {
      const order = allColumns.map((c) => c.id);
      const at = order.indexOf(id);
      const target = order[at + delta];
      if (target) moveColumnTo(id, target, delta > 0 ? "after" : "before");
    },
    moveColumnTo,
    pinColumn: (id, side) => {
      setState((s) => {
        const left = s.columnPinning.left.filter((x) => x !== id);
        const right = s.columnPinning.right.filter((x) => x !== id);
        if (side === "left") left.push(id);
        if (side === "right") right.unshift(id);
        return { columnPinning: { left, right } };
      });
      const label = byId.get(id)?.label ?? id;
      announce(side ? wordingRef.current.pinned(label, side) : wordingRef.current.unpinned(label));
    },
    resizeColumn: (id, width) => {
      const c = byId.get(id);
      if (!c) return;
      const w = Math.round(Math.min(c.maxWidth, Math.max(c.minWidth, width)));
      setState((s) => ({ columnSizing: { ...s.columnSizing, [id]: w } }));
    },
    resetColumnSize: (id) =>
      setState((s) => {
        const columnSizing = { ...s.columnSizing };
        delete columnSizing[id];
        return { columnSizing };
      }),
    resetColumns: () => {
      const d = defaultDataTableState(columns);
      setState({ columnVisibility: {}, columnOrder: d.columnOrder, columnPinning: d.columnPinning, columnSizing: {} });
    },
    isSelected: (id) => selectionSet.has(id),
    toggleRowSelected: (id, selected) => {
      const set = new Set(stateRef.current.selection);
      const on = selected ?? !set.has(id);
      if (on) set.add(id);
      else set.delete(id);
      setState({ selection: [...set] });
    },
    pageRowIds,
    togglePageSelected: (selected) => {
      const set = new Set(stateRef.current.selection);
      for (const id of pageRowIds) {
        if (selected) set.add(id);
        else set.delete(id);
      }
      setState({ selection: [...set] });
    },
    selectAllInView: () => setState({ selection: viewRows.map((r) => r.id) }),
    clearSelection: () => setState({ selection: [] }),
    selectedRows: state.selection.map((id) => allNodes.get(id)).filter((r): r is TRow => r !== undefined),
    isExpanded: (id) => state.expanded.includes(id),
    toggleExpanded: (id, expanded) => {
      const set = new Set(stateRef.current.expanded);
      const on = expanded ?? !set.has(id);
      if (on) set.add(id);
      else set.delete(id);
      setState({ expanded: [...set] });
    },
    toggleGrouping: (id) => {
      const g = stateRef.current.grouping;
      const next = g.includes(id) ? g.filter((x) => x !== id) : [...g, id];
      setState({ grouping: next, collapsedGroups: [], pageIndex: 0 });
      const label = byId.get(id)?.label ?? id;
      announce(g.includes(id) ? wordingRef.current.ungrouped(label) : wordingRef.current.grouped(label));
    },
    toggleGroupCollapsed: (id) => {
      const c = stateRef.current.collapsedGroups;
      setState({ collapsedGroups: c.includes(id) ? c.filter((x) => x !== id) : [...c, id] });
    },
    setPageIndex: (i) => setState({ pageIndex: Math.max(0, Math.min(i, pageCount - 1)) }),
    setPageSize: (size) => setState({ pageSize: size, pageIndex: 0 }),
    setDensity: (density) => setState({ density }),
    getEdit: (rowId, columnId) => liveEdit(editKey(rowId, columnId)),
    commitEdit: async (rowId, columnId, value) => {
      const row = allNodes.get(rowId);
      const column = byId.get(columnId);
      if (row === undefined || !column) return false;
      const previous = column.accessor?.(row);
      const key = editKey(rowId, columnId);
      const base = data;
      const set = (edit: (DataTableCellEdit & { base?: readonly TRow[] }) | null) =>
        setEdits((m) => {
          const next = new Map(m);
          if (edit) next.set(key, edit);
          else next.delete(key);
          return next;
        });
      set({ value, status: "pending" });
      try {
        await onCellEdit?.({ row, rowId, columnId, value, previous });
        set({ value, status: "saved", base });
        return true;
      } catch (error) {
        const message = error instanceof Error ? error.message : wordingRef.current.couldNotSave;
        set({ value: previous, status: "error", error: message });
        announce(wordingRef.current.notSaved(column.label, message), "assertive");
        return false;
      }
    },
    toCsv,
    exportCsv: (filename = "table.csv") => {
      if (typeof document === "undefined") return;
      const blob = new Blob([`﻿${toCsv()}`], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      announce(wordingRef.current.exported(viewRows.length));
    },
    applyView: (view) => setState({ ...view.state, pageIndex: 0 }),
    snapshot: () => {
      const s = stateRef.current;
      return { sort: s.sort, filters: s.filters, search: s.search, columnVisibility: s.columnVisibility, columnOrder: s.columnOrder, columnPinning: s.columnPinning, grouping: s.grouping, density: s.density };
    },
  };
  return instance;
}

/* ------------------------------------------------------------------------------------------------
 * Context
 * ----------------------------------------------------------------------------------------------*/

// The row type is erased here and restored by the hooks below, which the caller types.
const DataTableContext = React.createContext<DataTableInstance<unknown> | null>(null);

/** Share an engine with the DataTable* pieces (toolbar, filters, pagination…). */
export function DataTableProvider<TRow>({ table, children }: { table: DataTableInstance<TRow>; children?: React.ReactNode }) {
  return <DataTableContext value={table as DataTableInstance<unknown>}>{children}</DataTableContext>;
}

/** The nearest DataTable's engine. */
export function useDataTable<TRow = unknown>(): DataTableInstance<TRow> {
  const table = React.use(DataTableContext);
  if (!table) throw new Error("useDataTable must be used inside <DataTable> or <DataTableProvider>");
  return table as DataTableInstance<TRow>;
}

/** The engine if there is one; for pieces that also work on their own. */
export function useOptionalDataTable<TRow = unknown>(): DataTableInstance<TRow> | null {
  return React.use(DataTableContext) as DataTableInstance<TRow> | null;
}

/** Labels as passed in: any key may be left out, and so may any entry of a nested record (aggregate, operators, densities…). */
export type DataTableLabelsInput<T> = {
  [K in keyof T]?: T[K] extends (...args: never[]) => unknown ? T[K] : T[K] extends Record<string, unknown> ? Partial<T[K]> : T[K];
};

/** A piece's labels: its defaults, then the table's `labels`, then its own `labels` prop. Nested records merge entry by entry. */
export function useDataTableLabels<T extends object>(defaults: T, own?: DataTableLabelsInput<T>): T {
  const table = React.use(DataTableContext);
  const shared = table?.labels as DataTableLabelsInput<T> | undefined;
  const merged = { ...defaults, ...shared, ...own } as Record<string, unknown>;
  for (const [key, value] of Object.entries(defaults)) {
    if (value && typeof value === "object" && !Array.isArray(value)) {
      merged[key] = { ...value, ...(shared?.[key as keyof T] as object | undefined), ...(own?.[key as keyof T] as object | undefined) };
    }
  }
  return merged as T;
}

/** Marks every occurrence of `query` in `text` with <mark>, for search results. */
export function highlightMatches(text: string, query: string): React.ReactNode {
  const q = query.trim();
  if (!q || !text) return text;
  const lower = text.toLowerCase();
  const needle = q.toLowerCase();
  const parts: React.ReactNode[] = [];
  let at = 0;
  let i = lower.indexOf(needle);
  if (i < 0) return text;
  while (i >= 0) {
    if (i > at) parts.push(text.slice(at, i));
    parts.push(
      <mark key={i} data-slot="data-table-match" className="rounded-xs bg-primary/20 px-[0.05em] text-foreground">
        {text.slice(i, i + needle.length)}
      </mark>,
    );
    at = i + needle.length;
    i = lower.indexOf(needle, at);
  }
  if (at < text.length) parts.push(text.slice(at));
  return parts;
}
