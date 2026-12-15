import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  "name": "DataTablePagination",
  "slug": "data-table-pagination",
  "kind": "core",
  "group": "Data display",
  "summary": "Rows-per-page select, \"1–20 of 1,284\" range and first/previous/next/last buttons, from DataTable context or controlled props.",
  "use": [
    "Under a DataTable",
    "Any paged list with a known total"
  ],
  "avoid": [
    "Infinite feeds: use onLoadMore",
    "Page links that are real URLs: use Pagination"
  ],
  "parts": [
    {
      "name": "DataTablePagination",
      "slot": "data-table-pagination",
      "description": "nav root; @container/pg."
    },
    {
      "name": "(range)",
      "slot": "data-table-pagination-range",
      "description": "Locale-formatted range text."
    }
  ],
  "variants": [],
  "props": [
    {
      "name": "pageIndex / pageSize / rowCount",
      "type": "number",
      "description": "Controlled mode, outside a DataTable."
    },
    {
      "name": "onPageChange / onPageSizeChange",
      "type": "(n) => void",
      "description": "Controlled callbacks."
    },
    {
      "name": "pageSizeOptions",
      "type": "number[]",
      "description": "default [10, 20, 50, 100]."
    },
    {
      "name": "label",
      "type": "string",
      "description": "default \"Pagination\"."
    },
    {
      "name": "showFirstLast",
      "type": "boolean",
      "description": "default true; hidden on narrow containers."
    },
    {
      "name": "labels",
      "type": "Partial<DataTablePaginationLabels>",
      "description": "Every string, for translation: range, rows per page, page, first/previous/next/last. The label prop wins for the landmark; the table's labels apply too. Defaults in defaultDataTablePaginationLabels."
    }
  ],
  "states": [
    "aria-disabled (buttons at the ends)"
  ],
  "tokens": [
    "foreground",
    "muted-foreground",
    "border",
    "ring",
    "text-body-sm"
  ],
  "motion": [
    "hover"
  ],
  "accessibility": {
    "role": "navigation",
    "keyboard": [
      {
        "keys": "Tab",
        "action": "Moves through the select and buttons"
      },
      {
        "keys": "Enter / Space",
        "action": "Changes page"
      }
    ],
    "notes": [
      "Buttons at the ends use aria-disabled, so focus is never dropped.",
      "Numbers follow the locale."
    ]
  },
  "registryDependencies": [
    "utils",
    "icons",
    "format",
    "locale-provider",
    "button",
    "input",
    "data-table-core"
  ],
  "dependencies": [],
  "example": "<DataTablePagination pageIndex={page} pageSize={20} rowCount={1284} onPageChange={setPage} />"
});
