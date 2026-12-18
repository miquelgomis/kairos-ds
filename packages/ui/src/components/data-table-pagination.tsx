"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { formatNumber } from "../lib/format.ts";
import { ChevronLeftIcon, ChevronRightIcon, ChevronsLeftIcon, ChevronsRightIcon } from "../lib/icons.tsx";
import { Button } from "./button.tsx";
import { controlClasses } from "./input.tsx";
import { useLocale } from "./locale-provider.tsx";
import { useDataTableLabels, useOptionalDataTable } from "./data-table-core.tsx";

/** Strings of the pagination bar. */
export interface DataTablePaginationLabels {
  /** The landmark's name; the `label` prop wins. */
  pagination: string;
  /** `shown` is the styled "21–40"; `total` is formatted. */
  pageRange: (shown: React.ReactNode, total: string) => React.ReactNode;
  rowsPerPage: string;
  /** Numbers are formatted. */
  page: (page: string, pageCount: string) => string;
  firstPage: string;
  previousPage: string;
  nextPage: string;
  lastPage: string;
}

export const defaultDataTablePaginationLabels: DataTablePaginationLabels = {
  pagination: "Pagination",
  pageRange: (shown, total) => (
    <>
      {shown} of {total}
    </>
  ),
  rowsPerPage: "Rows",
  page: (page, pageCount) => `Page ${page} of ${pageCount}`,
  firstPage: "First page",
  previousPage: "Previous page",
  nextPage: "Next page",
  lastPage: "Last page",
};

export interface DataTablePaginationProps extends Omit<React.ComponentProps<"nav">, "onChange"> {
  /** Zero-based page. Read from the surrounding DataTable when omitted. */
  pageIndex?: number;
  pageSize?: number;
  /** Total rows across all pages. */
  rowCount?: number;
  onPageChange?: (pageIndex: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
  /** Choices for rows per page. Pass [] to hide the select. */
  pageSizeOptions?: readonly number[];
  /** Name for the navigation landmark. Default labels.pagination ("Pagination"). */
  label?: string;
  /** Show first/last page buttons. Default true. */
  showFirstLast?: boolean;
  /** Strings, for translation; the table's `labels` apply too. */
  labels?: Partial<DataTablePaginationLabels>;
}

/**
 * "21–40 of 1,284", rows per page, and first/previous/next/last. Works inside
 * a DataTable or on its own with controlled props (e.g. server pagination).
 */
export function DataTablePagination({
  pageIndex: pageIndexProp,
  pageSize: pageSizeProp,
  rowCount: rowCountProp,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 20, 50, 100],
  label,
  showFirstLast = true,
  labels,
  className,
  ...props
}: DataTablePaginationProps) {
  const table = useOptionalDataTable();
  const t = useDataTableLabels(defaultDataTablePaginationLabels, labels);
  const { locale } = useLocale();
  // Impossible counts (NaN, Infinity, negatives) never reach the live range text: a page size falls back
  // to the table's or 20, a row count to 0, as a stale pageIndex already does.
  const tableSize = table?.state.pageSize;
  const rawSize = pageSizeProp ?? tableSize ?? 20;
  const pageSize = Number.isFinite(rawSize) && rawSize > 0 ? Math.trunc(rawSize) || 1 : tableSize && Number.isFinite(tableSize) && tableSize > 0 ? tableSize : 20;
  const rawCount = rowCountProp ?? table?.rowCount ?? 0;
  const rowCount = Number.isFinite(rawCount) && rawCount > 0 ? Math.trunc(rawCount) : 0;
  const pageCount = pageSize > 0 ? Math.max(1, Math.ceil(rowCount / pageSize)) : 1;
  // A page past the end (rows deleted, a stale index) is shown as the last page, never "1,981–30 of 30".
  const rawIndex = pageIndexProp ?? table?.state.pageIndex ?? 0;
  const pageIndex = Number.isFinite(rawIndex) ? Math.max(0, Math.min(Math.trunc(rawIndex), pageCount - 1)) : 0;
  const setPage = (i: number) => {
    const next = Math.max(0, Math.min(i, pageCount - 1));
    if (onPageChange) onPageChange(next);
    else table?.setPageIndex(next);
  };
  const setSize = (n: number) => {
    if (onPageSizeChange) onPageSizeChange(n);
    else table?.setPageSize(n);
  };
  const first = rowCount === 0 ? 0 : pageIndex * pageSize + 1;
  const last = pageSize > 0 ? Math.min(rowCount, (pageIndex + 1) * pageSize) : rowCount;
  const n = (v: number) => formatNumber(v, locale);
  const atStart = pageIndex <= 0;
  const atEnd = pageIndex >= pageCount - 1;
  const selectId = React.useId();

  const nav = (text: string, disabled: boolean, go: () => void, icon: React.ReactNode, extra?: string) => (
    <Button
      variant="outline"
      size="icon"
      aria-label={text}
      aria-disabled={disabled || undefined}
      onClick={() => !disabled && go()}
      className={cn("size-8 pointer-coarse:size-11 aria-disabled:pointer-events-none aria-disabled:opacity-40", extra)}
    >
      {icon}
    </Button>
  );

  return (
    <nav
      data-slot="data-table-pagination"
      aria-label={label ?? t.pagination}
      className={cn("@container/pg flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-caption font-medium tabular-nums text-muted-foreground", className)}
      {...props}
    >
      <span data-slot="data-table-pagination-range" aria-live="polite" aria-atomic="true">
        {t.pageRange(
          <span className="text-foreground">
            {n(first)}–{n(last)}
          </span>,
          n(rowCount),
        )}
      </span>
      <div className="flex items-center gap-3">
        {pageSizeOptions.length > 0 ? (
          <label htmlFor={selectId} className="hidden items-center gap-2 @lg/pg:flex">
            <span>{t.rowsPerPage}</span>
            <select
              id={selectId}
              value={pageSize}
              onChange={(e) => setSize(Number(e.target.value))}
              className={cn(controlClasses, "h-8 w-auto py-0 ps-2.5 pe-7 tabular-nums")}
            >
              {pageSizeOptions.map((o) => (
                <option key={o} value={o}>
                  {n(o)}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        <span className="hidden @md/pg:inline">
          {t.page(n(pageIndex + 1), n(pageCount))}
        </span>
        <div className="flex items-center gap-1">
          {showFirstLast ? nav(t.firstPage, atStart, () => setPage(0), <ChevronsLeftIcon className="rtl:rotate-180" />, "hidden @md/pg:inline-flex") : null}
          {nav(t.previousPage, atStart, () => setPage(pageIndex - 1), <ChevronLeftIcon className="rtl:rotate-180" />)}
          {nav(t.nextPage, atEnd, () => setPage(pageIndex + 1), <ChevronRightIcon className="rtl:rotate-180" />)}
          {showFirstLast ? nav(t.lastPage, atEnd, () => setPage(pageCount - 1), <ChevronsRightIcon className="rtl:rotate-180" />, "hidden @md/pg:inline-flex") : null}
        </div>
      </div>
    </nav>
  );
}
