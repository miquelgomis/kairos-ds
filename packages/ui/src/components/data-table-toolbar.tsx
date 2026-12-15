"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { ArrowDownIcon, ArrowUpIcon, BookmarkIcon, CheckIcon, ChevronsUpDownIcon, CloseIcon, FilterIcon, SearchIcon } from "../lib/icons.tsx";
import { Button } from "./button.tsx";
import { Input } from "./input.tsx";
import { Popover, PopoverContent, PopoverTrigger } from "./popover.tsx";
import { Sheet, SheetBody, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from "./sheet.tsx";
import { formatNumber } from "../lib/format.ts";
import { useDataTable, useDataTableLabels, viewStateKeys, type DataTableView } from "./data-table-core.tsx";
import { DataTableFacetedFilter, DataTableFilterEditor } from "./data-table-faceted-filter.tsx";
import { DataTableFilterBuilder, DataTableFilterBuilderPanel, DataTableFilterChips } from "./data-table-filter-builder.tsx";
import { DataTableViewOptions } from "./data-table-view-options.tsx";

const sectionLabel = "text-caption font-medium text-muted-foreground";

/** Strings of the toolbar pieces: search, sort menu, saved views and the filters sheet. */
export interface DataTableToolbarLabels {
  searchRows: string;
  searchPlaceholder: string;
  sort: string;
  sortBy: string;
  defaultOrder: string;
  direction: string;
  ascending: string;
  descending: string;
  views: string;
  /** Marks a saved view whose state changed since it was applied. */
  modified: string;
  savedViews: string;
  deleteView: (name: string) => string;
  noSavedViews: string;
  saveChangesTo: (name: string) => string;
  newViewName: string;
  saveCurrentAs: string;
  save: string;
  filters: string;
  /** `count` is formatted; `n` decides the plural. */
  rowsMatch: (count: string, n: number) => string;
  conditions: string;
  clearAll: string;
  showRows: (count: string, n: number) => string;
}

export const defaultDataTableToolbarLabels: DataTableToolbarLabels = {
  searchRows: "Search rows",
  searchPlaceholder: "Search…",
  sort: "Sort",
  sortBy: "Sort by",
  defaultOrder: "Default order",
  direction: "Direction",
  ascending: "Ascending",
  descending: "Descending",
  views: "Views",
  modified: "modified",
  savedViews: "Saved views",
  deleteView: (name) => `Delete view ${name}`,
  noSavedViews: "No saved views yet.",
  saveChangesTo: (name) => `Save changes to ${name}`,
  newViewName: "New view name",
  saveCurrentAs: "Save current as…",
  save: "Save",
  filters: "Filters",
  rowsMatch: (count, n) => `${count} ${n === 1 ? "row matches" : "rows match"}`,
  conditions: "Conditions",
  clearAll: "Clear all",
  showRows: (count) => `Show ${count} rows`,
};

export interface DataTableSearchProps extends Omit<React.ComponentProps<"input">, "value" | "onChange"> {
  /** Accessible name. Default labels.searchRows ("Search rows"). */
  label?: string;
  /** Strings, for translation; the table's `labels` apply too. */
  labels?: Partial<DataTableToolbarLabels>;
}

/** Global search across searchable columns. Matches are marked in the cells. */
export function DataTableSearch({ label, placeholder, labels, className, ...props }: DataTableSearchProps) {
  const table = useDataTable();
  const t = useDataTableLabels(defaultDataTableToolbarLabels, labels);
  const [value, setValue] = React.useState(table.state.search);
  // Keep in sync when the search changes elsewhere (chips, views).
  const [syncedSearch, setSyncedSearch] = React.useState(table.state.search);
  if (table.state.search !== syncedSearch) {
    setSyncedSearch(table.state.search);
    setValue(table.state.search);
  }
  // The table instance is new on every render; the pause below restarts only when the text changes.
  const latestTable = React.useRef(table);
  React.useLayoutEffect(() => {
    latestTable.current = table;
  });
  // Filter after a short pause so typing stays fluid on large tables.
  React.useEffect(() => {
    if (value === latestTable.current.state.search) return;
    const id = window.setTimeout(() => latestTable.current.setSearch(value), 150);
    return () => window.clearTimeout(id);
  }, [value]);
  return (
    <div data-slot="data-table-search" className={cn("relative min-w-0", className)}>
      <SearchIcon className="pointer-events-none absolute inset-y-0 start-3 my-auto size-4 text-muted-foreground" />
      <Input
        type="search"
        aria-label={label ?? t.searchRows}
        placeholder={placeholder ?? t.searchPlaceholder}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") table.setSearch(value);
          if (e.key === "Escape" && value) {
            e.preventDefault();
            setValue("");
            table.setSearch("");
          }
        }}
        className="h-9 rounded-full ps-9 pointer-coarse:h-11"
        {...props}
      />
    </div>
  );
}

/** Sorting when headers are not on screen (stacked cards, narrow toolbars). */
export function DataTableSortMenu({ labels, className, ...props }: Omit<React.ComponentProps<typeof Button>, "children"> & { labels?: Partial<DataTableToolbarLabels> }) {
  const table = useDataTable();
  const t = useDataTableLabels(defaultDataTableToolbarLabels, labels);
  const sortable = table.columns.filter((c) => c.canSort);
  const current = table.state.sort[0];
  const currentLabel = current ? table.getColumn(current.id)?.label : undefined;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button data-slot="data-table-sort-menu" variant="outline" size="sm" className={cn("pointer-coarse:h-11", className)} {...props}>
          <ChevronsUpDownIcon />
          {currentLabel ? <span className="max-w-28 truncate">{currentLabel}</span> : t.sort}
          {current ? current.direction === "asc" ? <ArrowUpIcon className="size-3" /> : <ArrowDownIcon className="size-3" /> : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="grid w-60 gap-2 p-2">
        <span className={cn(sectionLabel, "px-1")}>{t.sortBy}</span>
        <div role="radiogroup" aria-label={t.sortBy} className="grid">
          <button
            type="button"
            role="radio"
            aria-checked={!current}
            onClick={() => table.setState({ sort: [], pageIndex: 0 })}
            className="flex min-h-8 items-center gap-2 rounded-md px-2.5 text-left text-body-sm transition-colors motion-hover hover:bg-accent hover:text-accent-foreground focus-ring aria-checked:font-semibold pointer-coarse:min-h-11"
          >
            <CheckIcon className={cn("size-3.5", current && "invisible")} /> {t.defaultOrder}
          </button>
          {sortable.map((c) => (
            <button
              key={c.id}
              type="button"
              role="radio"
              aria-checked={current?.id === c.id}
              onClick={() => table.setSortFor(c.id, current?.id === c.id ? current.direction : "asc")}
              className="flex min-h-8 items-center gap-2 rounded-md px-2.5 text-left text-body-sm transition-colors motion-hover hover:bg-accent hover:text-accent-foreground focus-ring aria-checked:font-semibold pointer-coarse:min-h-11"
            >
              <CheckIcon className={cn("size-3.5", current?.id !== c.id && "invisible")} /> {c.label}
            </button>
          ))}
        </div>
        {current ? (
          <div role="radiogroup" aria-label={t.direction} className="grid grid-cols-2 gap-1 rounded-full bg-foreground/10 p-1">
            {(["asc", "desc"] as const).map((d) => (
              <button
                key={d}
                type="button"
                role="radio"
                aria-checked={current.direction === d}
                onClick={() => table.setSortFor(current.id, d)}
                className="inline-flex h-7 items-center justify-center gap-1 rounded-full text-label text-muted-foreground transition-colors motion-hover hover:text-foreground aria-checked:bg-background aria-checked:text-foreground aria-checked:shadow-sm pressable focus-ring pointer-coarse:h-10"
              >
                {d === "asc" ? <ArrowUpIcon className="size-3" /> : <ArrowDownIcon className="size-3" />}
                {d === "asc" ? t.ascending : t.descending}
              </button>
            ))}
          </div>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}

export interface DataTableViewsProps extends Omit<React.ComponentProps<typeof Button>, "children" | "onChange"> {
  views: readonly DataTableView[];
  /** The applied view, if any. */
  activeViewId?: string | null;
  onActiveViewChange?: (id: string | null) => void;
  /** Save the current state as a new view, or update one (`id` set). Add it to `views` yourself. */
  onSaveView?: (view: DataTableView) => void;
  onDeleteView?: (id: string) => void;
  /** Strings, for translation; the table's `labels` apply too. */
  labels?: Partial<DataTableToolbarLabels>;
}

const sameView = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Saved views: named filters, sort, columns and grouping, applied in one click. */
export function DataTableViews({ views, activeViewId, onActiveViewChange, onSaveView, onDeleteView, labels, className, ...props }: DataTableViewsProps) {
  const table = useDataTable();
  const t = useDataTableLabels(defaultDataTableToolbarLabels, labels);
  const [name, setName] = React.useState("");
  const active = views.find((v) => v.id === activeViewId);
  const snapshot = table.snapshot();
  const modified = active ? viewStateKeys.some((k) => k in active.state && !sameView(active.state[k], snapshot[k])) : false;
  const nameId = React.useId();
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button data-slot="data-table-views" variant="outline" size="sm" className={cn("pointer-coarse:h-11", className)} {...props}>
          <BookmarkIcon />
          <span className="max-w-32 truncate">{active?.name ?? t.views}</span>
          {modified ? (
            <span className="text-caption font-medium text-muted-foreground" aria-label={t.modified}>
              ·
            </span>
          ) : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="grid w-72 gap-2 p-2">
        <span className={cn(sectionLabel, "px-1")}>{t.savedViews}</span>
        <ul role="list" className="grid">
          {views.map((view) => (
            <li key={view.id} className="group/view flex items-center gap-1">
              <button
                type="button"
                aria-pressed={view.id === activeViewId}
                onClick={() => {
                  table.applyView(view);
                  onActiveViewChange?.(view.id);
                }}
                className="flex min-h-8 flex-1 items-center gap-2 rounded-md px-2.5 text-left text-body-sm transition-colors motion-hover hover:bg-accent hover:text-accent-foreground focus-ring aria-pressed:font-semibold pointer-coarse:min-h-11"
              >
                <CheckIcon className={cn("size-3.5", view.id !== activeViewId && "invisible")} />
                <span className="min-w-0 flex-1 truncate">{view.name}</span>
                {view.id === activeViewId && modified ? <span className="text-caption font-medium text-muted-foreground">{t.modified}</span> : null}
              </button>
              {onDeleteView ? (
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={t.deleteView(view.name)}
                  onClick={() => onDeleteView(view.id)}
                  className="size-7 opacity-0 group-hover/view:opacity-100 focus-visible:opacity-100 pointer-coarse:size-11 pointer-coarse:opacity-100"
                >
                  <CloseIcon className="size-3.5" />
                </Button>
              ) : null}
            </li>
          ))}
          {views.length === 0 ? <li className="px-2 py-1 text-body-sm text-muted-foreground">{t.noSavedViews}</li> : null}
        </ul>
        {onSaveView ? (
          <>
            {active && modified ? (
              <Button variant="outline" size="sm" onClick={() => onSaveView({ ...active, state: table.snapshot() })}>
                {t.saveChangesTo(active.name)}
              </Button>
            ) : null}
            <form
              className="grid grid-cols-[1fr_auto] gap-1.5 border-t border-border pt-2"
              onSubmit={(e) => {
                e.preventDefault();
                const n = name.trim();
                if (!n) return;
                const view = { id: `view-${Date.now().toString(36)}`, name: n, state: table.snapshot() };
                onSaveView(view);
                onActiveViewChange?.(view.id);
                setName("");
              }}
            >
              <label htmlFor={nameId} className="sr-only">
                {t.newViewName}
              </label>
              <Input id={nameId} value={name} onChange={(e) => setName(e.target.value)} placeholder={t.saveCurrentAs} className="h-8 pointer-coarse:h-11" />
              <Button type="submit" size="sm" variant="secondary" className="pointer-coarse:h-11" aria-disabled={!name.trim() || undefined}>
                {t.save}
              </Button>
            </form>
          </>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}

export interface DataTableFiltersSheetProps extends Omit<React.ComponentProps<typeof Button>, "children"> {
  /** Column ids to offer. Default: every faceted column. */
  columns?: readonly string[];
  /** Include the condition builder. Default true. */
  builder?: boolean;
  /** Strings, for translation; the table's `labels` apply too. */
  labels?: Partial<DataTableToolbarLabels>;
}

/** On phones, every filter in one bottom sheet instead of a row of popovers. */
export function DataTableFiltersSheet({ columns, builder = true, labels, className, ...props }: DataTableFiltersSheetProps) {
  const table = useDataTable();
  const t = useDataTableLabels(defaultDataTableToolbarLabels, labels);
  const rowCount = formatNumber(table.rowCount, table.locale);
  const ids = columns ?? table.columns.filter((c) => c.isFacet).map((c) => c.id);
  const count = table.activeFilterCount;
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button data-slot="data-table-filters-sheet" variant="outline" size="sm" className={cn("pointer-coarse:h-11", className)} {...props}>
          <FilterIcon />
          {t.filters}
          {count ? <span className="grid h-5 min-w-5 place-content-center rounded-full bg-foreground px-1.5 text-caption font-semibold tabular-nums text-background animate-snap-in">{count}</span> : null}
        </Button>
      </SheetTrigger>
      <SheetContent side="bottom" className="max-h-[88dvh]">
        <SheetHeader>
          <SheetTitle>{t.filters}</SheetTitle>
          <SheetDescription>
            {t.rowsMatch(rowCount, table.rowCount)}
          </SheetDescription>
        </SheetHeader>
        <SheetBody className="gap-5">
          {ids.map((id) => {
            const column = table.getColumn(id);
            if (!column) return null;
            return (
              <section key={id} aria-label={column.label} className="grid gap-2">
                <h3 className={sectionLabel}>{column.label}</h3>
                <DataTableFilterEditor column={id} />
              </section>
            );
          })}
          {builder ? (
            <section aria-label={t.conditions} className="grid gap-2 border-t border-border pt-4">
              <h3 className={sectionLabel}>{t.conditions}</h3>
              <DataTableFilterBuilderPanel />
            </section>
          ) : null}
        </SheetBody>
        <SheetFooter className="sticky bottom-0 flex-row bg-popover pt-3">
          <Button variant="ghost" className="h-11 flex-1" onClick={table.clearFilters}>
            {t.clearAll}
          </Button>
          <SheetClose asChild>
            <Button className="h-11 flex-1">{t.showRows(rowCount, table.rowCount)}</Button>
          </SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

export interface DataTableToolbarProps extends React.ComponentProps<"div"> {
  /** Global search. Default true. */
  search?: boolean;
  searchPlaceholder?: string;
  /** Faceted filter buttons: true for every faceted column, or a list of column ids. Default true. */
  facets?: boolean | readonly string[];
  /** The AND/OR condition builder. Default true. */
  builder?: boolean;
  /** The View menu (columns, grouping, density, export). Default true. */
  viewOptions?: boolean | Omit<React.ComponentProps<typeof DataTableViewOptions>, "children">;
  /** Saved views. */
  views?: DataTableViewsProps;
  /** Show the sort menu even on wide screens (headers hidden, e.g. stacked cards). */
  sortMenu?: boolean;
  /** Filter chips under the toolbar. Default true. */
  chips?: boolean;
  /** Your actions, at the end of the toolbar. */
  actions?: React.ReactNode;
}

/**
 * Search, filters, views and the View menu. On narrow containers the search
 * takes the full width and filters move into a bottom sheet.
 */
export function DataTableToolbar({
  search = true,
  searchPlaceholder,
  facets = true,
  builder = true,
  viewOptions = true,
  views,
  sortMenu = false,
  chips = true,
  actions,
  className,
  children,
  ...props
}: DataTableToolbarProps) {
  const table = useDataTable();
  const facetIds = facets === true ? table.columns.filter((c) => c.isFacet).map((c) => c.id) : facets === false ? [] : facets;
  const hasFilters = facetIds.length > 0 || builder;
  return (
    <div data-slot="data-table-toolbar" className={cn("@container/tb grid gap-2", className)} {...props}>
      <div className="flex flex-wrap items-center gap-2">
        {search ? <DataTableSearch placeholder={searchPlaceholder} className="basis-full @2xl/tb:max-w-72 @2xl/tb:flex-1 @2xl/tb:basis-auto" /> : null}
        <div className="hidden flex-wrap items-center gap-2 @2xl/tb:flex">
          {facetIds.map((id) => (
            <DataTableFacetedFilter key={id} column={id} />
          ))}
          {builder ? <DataTableFilterBuilder /> : null}
        </div>
        {hasFilters ? <DataTableFiltersSheet columns={facetIds} builder={builder} className="@2xl/tb:hidden" /> : null}
        {children}
        {/* On narrow containers these join the wrapping row; from @2xl they sit at the end. */}
        <div className="contents @2xl/tb:ms-auto @2xl/tb:flex @2xl/tb:items-center @2xl/tb:gap-2">
          {actions}
          {views ? <DataTableViews {...views} /> : null}
          <DataTableSortMenu className={cn(!sortMenu && "@2xl/tb:hidden")} />
          {viewOptions ? <DataTableViewOptions {...(viewOptions === true ? {} : viewOptions)} /> : null}
        </div>
      </div>
      {chips ? <DataTableFilterChips /> : null}
    </div>
  );
}
