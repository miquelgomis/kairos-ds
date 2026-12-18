import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  "name": "DataTableToolbar",
  "slug": "data-table-toolbar",
  "kind": "core",
  "group": "Data display",
  "summary": "The bar above a DataTable: debounced search, faceted filters (inline on wide containers, a bottom Sheet on narrow ones), filter builder, sort menu, saved views, view options and filter chips.",
  "use": [
    "Inside DataTable (via its toolbar prop) or with your own engine inside DataTableProvider"
  ],
  "avoid": [
    "A page-level search unrelated to a table: use Input or SearchField"
  ],
  "parts": [
    {
      "name": "DataTableToolbar",
      "slot": "data-table-toolbar",
      "description": "Root; @container/tb."
    },
    {
      "name": "DataTableSearch",
      "slot": "data-table-search",
      "description": "Search input, 150ms debounce, Escape clears."
    },
    {
      "name": "DataTableSortMenu",
      "slot": "data-table-sort-menu",
      "description": "Popover to add, reorder and remove sort levels."
    },
    {
      "name": "DataTableViews",
      "slot": "data-table-views",
      "description": "Saved views menu; marks a view as modified."
    },
    {
      "name": "DataTableFiltersSheet",
      "slot": "data-table-filters-sheet",
      "description": "Bottom Sheet with every facet editor plus the builder, for narrow screens."
    }
  ],
  "variants": [],
  "props": [
    {
      "name": "search / searchPlaceholder",
      "type": "boolean / string",
      "description": "default true"
    },
    {
      "name": "facets",
      "type": "boolean | string[]",
      "description": "Which column facets to show; true = every column with facet."
    },
    {
      "name": "builder",
      "type": "boolean",
      "description": "Advanced AND/OR builder."
    },
    {
      "name": "sortMenu",
      "type": "boolean",
      "description": "Multi-sort editor."
    },
    {
      "name": "chips",
      "type": "boolean",
      "description": "Active filters as removable chips."
    },
    {
      "name": "viewOptions",
      "type": "boolean | props",
      "description": "Columns, grouping, density, export."
    },
    {
      "name": "views",
      "type": "DataTableViewsProps",
      "description": "{ views, activeViewId, onActiveViewChange, onSaveView, onDeleteView }."
    },
    {
      "name": "actions",
      "type": "ReactNode",
      "description": "Your buttons at the end."
    },
    {
      "name": "labels",
      "type": "Partial<DataTableToolbarLabels>",
      "description": "Every string, for translation: search, sort menu, saved views, filters sheet. Taken by DataTableSearch, DataTableSortMenu, DataTableViews and DataTableFiltersSheet; the table's labels apply too. Defaults in defaultDataTableToolbarLabels."
    }
  ],
  "states": [
    "data-state=open|closed (popover triggers, via Radix)"
  ],
  "tokens": [
    "background",
    "foreground",
    "raised",
    "muted-foreground",
    "border",
    "ring",
    "primary",
    "text-body-sm",
    "text-caption"
  ],
  "motion": [
    "hover"
  ],
  "accessibility": {
    "role": "toolbar",
    "keyboard": [
      {
        "keys": "Tab",
        "action": "Moves through the controls"
      },
      {
        "keys": "Escape (search)",
        "action": "Clears the search"
      },
      {
        "keys": "Enter / Space",
        "action": "Opens a popover or the filters sheet"
      }
    ],
    "notes": [
      "The search announces the result count once typing pauses.",
      "Popovers return focus to their trigger on close.",
      "On narrow containers facets collapse into one Filters button with a count; the search goes full width; buttons are 44px on coarse pointers."
    ]
  },
  "registryDependencies": [
    "utils",
    "icons",
    "button",
    "input",
    "popover",
    "sheet",
    "data-table-core",
    "data-table-faceted-filter",
    "data-table-filter-builder",
    "data-table-view-options"
  ],
  "dependencies": [],
  "example": "const table = useDataTableEngine({ columns, data, getRowId: (r) => r.id });\n\n<DataTableProvider table={table}>\n  <DataTableToolbar facets builder chips actions={<Button size=\"sm\">New order</Button>} />\n</DataTableProvider>"
});
