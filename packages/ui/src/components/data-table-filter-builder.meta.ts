import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  "name": "DataTableFilterBuilder",
  "slug": "data-table-filter-builder",
  "kind": "core",
  "group": "Data display",
  "summary": "An advanced filter editor: conditions joined by AND or OR, one level of nested groups, plus removable filter chips.",
  "use": [
    "Power users building precise queries over many columns",
    "Saved views that need OR logic"
  ],
  "avoid": [
    "One or two simple filters: use DataTableFacetedFilter"
  ],
  "parts": [
    {
      "name": "DataTableFilterBuilder",
      "slot": "data-table-filter-builder-trigger",
      "description": "Button with the active count, opening the panel."
    },
    {
      "name": "DataTableFilterBuilderPanel",
      "slot": "data-table-filter-builder",
      "description": "The editor alone."
    },
    {
      "name": "(group)",
      "slot": "data-table-filter-group",
      "description": "A nested group."
    },
    {
      "name": "(condition)",
      "slot": "data-table-filter-condition",
      "description": "Column, operator, value, remove."
    },
    {
      "name": "DataTableFilterChips",
      "slot": "data-table-filter-chips",
      "description": "Active filters as chips (data-table-filter-chip) and Clear all."
    }
  ],
  "variants": [],
  "props": [
    {
      "name": "(none)",
      "type": "—",
      "description": "Reads and writes the DataTable context."
    },
    {
      "name": "labels",
      "type": "Partial<DataTableFilterBuilderLabels>",
      "description": "Every string, for translation: operators, joins, buttons, chips. Taken by the panel, the button and the chips; the table's labels apply too. Defaults in defaultDataTableFilterBuilderLabels."
    }
  ],
  "states": [
    "(none beyond data-slot)"
  ],
  "tokens": [
    "foreground",
    "raised",
    "muted-foreground",
    "border",
    "ring",
    "popover",
    "text-caption"
  ],
  "motion": [
    "hover",
    "layout"
  ],
  "accessibility": {
    "role": "group",
    "keyboard": [
      {
        "keys": "Tab",
        "action": "Moves through the selects, inputs and buttons"
      },
      {
        "keys": "Enter / Space",
        "action": "Adds a condition or group, removes one"
      }
    ],
    "notes": [
      "Every select and input has an accessible name that includes the column (\"Total from\", \"Remove condition on Status\").",
      "Facet filters are kept out of the builder and always ANDed, so OR in the builder cannot widen them."
    ]
  },
  "registryDependencies": [
    "utils",
    "icons",
    "button",
    "input",
    "popover",
    "data-table-core",
    "data-table-faceted-filter"
  ],
  "dependencies": [],
  "example": "const table = useDataTableEngine({ columns, data, getRowId: (r) => r.id });\n\n<DataTableProvider table={table}>\n  <DataTableFilterBuilder />\n  <DataTableFilterChips />\n</DataTableProvider>"
});
