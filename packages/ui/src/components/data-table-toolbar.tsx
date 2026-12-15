"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { ArrowDownIcon, ArrowUpIcon, BookmarkIcon, CheckIcon, ChevronsUpDownIcon, CloseIcon, FilterIcon, SearchIcon } from "../lib/icons.tsx";
import { Button } from "./button.tsx";
import { Input } from "./input.tsx";
import { Popover, PopoverContent, PopoverTrigger } from "./popover.tsx";
import { Sheet, SheetBody, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from "./sheet.tsx";
import { useDataTable, viewStateKeys, type DataTableView } from "./data-table-core.tsx";
import { DataTableFacetedFilter, DataTableFilterEditor } from "./data-table-faceted-filter.tsx";
import { DataTableFilterBuilder, DataTableFilterBuilderPanel, DataTableFilterChips } from "./data-table-filter-builder.tsx";
import { DataTableViewOptions } from "./data-table-view-options.tsx";

const sectionLabel = "text-caption font-medium text-muted-foreground";

export interface DataTableSearchProps extends Omit<React.ComponentProps<"input">, "value" | "onChange"> {
  /** Accessible name. Default "Search rows". */
  label?: string;
}

/** Global search across searchable columns. Matches are marked in the cells. */
export function DataTableSearch({ label = "Search rows", placeholder = "Search…", className, ...props }: DataTableSearchProps) {
  const table = useDataTable();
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
        aria-label={label}
        placeholder={placeholder}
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
export function DataTableSortMenu({ className, ...props }: Omit<React.ComponentProps<typeof Button>, "children">) {
  const table = useDataTable();
  const sortable = table.columns.filter((c) => c.canSort);
  const current = table.state.sort[0];
  const currentLabel = current ? table.getColumn(current.id)?.label : undefined;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button data-slot="data-table-sort-menu" variant="outline" size="sm" className={cn("pointer-coarse:h-11", className)} {...props}>
          <ChevronsUpDownIcon />
          {currentLabel ? <span className="max-w-28 truncate">{currentLabel}</span> : "Sort"}
          {current ? current.direction === "asc" ? <ArrowUpIcon className="size-3" /> : <ArrowDownIcon className="size-3" /> : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="grid w-60 gap-2 p-2">
        <span className={cn(sectionLabel, "px-1")}>Sort by</span>
        <div role="radiogroup" aria-label="Sort by" className="grid">
          <button
            type="button"
            role="radio"
            aria-checked={!current}
            onClick={() => table.setState({ sort: [], pageIndex: 0 })}
            className="flex min-h-8 items-center gap-2 rounded-md px-2.5 text-left text-body-sm transition-colors motion-hover hover:bg-accent hover:text-accent-foreground focus-ring aria-checked:font-semibold pointer-coarse:min-h-11"
          >
            <CheckIcon className={cn("size-3.5", current && "invisible")} /> Default order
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
          <div role="radiogroup" aria-label="Direction" className="grid grid-cols-2 gap-1 rounded-full bg-foreground/10 p-1">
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
                {d === "asc" ? "Ascending" : "Descending"}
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
}

const sameView = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Saved views: named filters, sort, columns and grouping, applied in one click. */
export function DataTableViews({ views, activeViewId, onActiveViewChange, onSaveView, onDeleteView, className, ...props }: DataTableViewsProps) {
  const table = useDataTable();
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
          <span className="max-w-32 truncate">{active?.name ?? "Views"}</span>
          {modified ? (
            <span className="text-caption font-medium text-muted-foreground" aria-label="modified">
              ·
            </span>
          ) : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="grid w-72 gap-2 p-2">
        <span className={cn(sectionLabel, "px-1")}>Saved views</span>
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
                {view.id === activeViewId && modified ? <span className="text-caption font-medium text-muted-foreground">modified</span> : null}
              </button>
              {onDeleteView ? (
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Delete view ${view.name}`}
                  onClick={() => onDeleteView(view.id)}
                  className="size-7 opacity-0 group-hover/view:opacity-100 focus-visible:opacity-100 pointer-coarse:size-11 pointer-coarse:opacity-100"
                >
                  <CloseIcon className="size-3.5" />
                </Button>
              ) : null}
            </li>
          ))}
          {views.length === 0 ? <li className="px-2 py-1 text-body-sm text-muted-foreground">No saved views yet.</li> : null}
        </ul>
        {onSaveView ? (
          <>
            {active && modified ? (
              <Button variant="outline" size="sm" onClick={() => onSaveView({ ...active, state: table.snapshot() })}>
                Save changes to {active.name}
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
                New view name
              </label>
              <Input id={nameId} value={name} onChange={(e) => setName(e.target.value)} placeholder="Save current as…" className="h-8 pointer-coarse:h-11" />
              <Button type="submit" size="sm" variant="secondary" className="pointer-coarse:h-11" aria-disabled={!name.trim() || undefined}>
                Save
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
}

/** On phones, every filter in one bottom sheet instead of a row of popovers. */
export function DataTableFiltersSheet({ columns, builder = true, className, ...props }: DataTableFiltersSheetProps) {
  const table = useDataTable();
  const ids = columns ?? table.columns.filter((c) => c.isFacet).map((c) => c.id);
  const count = table.activeFilterCount;
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button data-slot="data-table-filters-sheet" variant="outline" size="sm" className={cn("pointer-coarse:h-11", className)} {...props}>
          <FilterIcon />
          Filters
          {count ? <span className="grid h-5 min-w-5 place-content-center rounded-full bg-foreground px-1.5 text-caption font-semibold tabular-nums text-background animate-snap-in">{count}</span> : null}
        </Button>
      </SheetTrigger>
      <SheetContent side="bottom" className="max-h-[88dvh]">
        <SheetHeader>
          <SheetTitle>Filters</SheetTitle>
          <SheetDescription>
            {table.rowCount} {table.rowCount === 1 ? "row matches" : "rows match"}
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
            <section aria-label="Conditions" className="grid gap-2 border-t border-border pt-4">
              <h3 className={sectionLabel}>Conditions</h3>
              <DataTableFilterBuilderPanel />
            </section>
          ) : null}
        </SheetBody>
        <SheetFooter className="sticky bottom-0 flex-row bg-popover pt-3">
          <Button variant="ghost" className="h-11 flex-1" onClick={table.clearFilters}>
            Clear all
          </Button>
          <SheetClose asChild>
            <Button className="h-11 flex-1">Show {table.rowCount} rows</Button>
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
