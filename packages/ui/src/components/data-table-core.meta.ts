import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  "name": "DataTable core",
  "slug": "data-table-core",
  "kind": "core",
  "group": "Data display",
  "summary": "The headless engine behind DataTable: state (sort, filters, columns, selection, grouping, paging, density), row model, facets, CSV, and the context the composable pieces read.",
  "use": [
    "Building your own table markup or card list on the DataTable state model",
    "Reading table state in custom toolbar pieces via useDataTable()"
  ],
  "avoid": [
    "Ordinary tables: use DataTable, which wraps this"
  ],
  "parts": [
    {
      "name": "useDataTableEngine",
      "slot": "data-table-engine",
      "description": "Hook: options in, DataTableInstance out. Renders nothing."
    },
    {
      "name": "DataTableProvider",
      "slot": "data-table-provider",
      "description": "Context provider for the instance; renders no element."
    },
    {
      "name": "highlightMatches",
      "slot": "data-table-match",
      "description": "Wraps search matches in <mark>."
    }
  ],
  "variants": [],
  "props": [
    {
      "name": "columns / data / getRowId / getSubRows / getRowLabel",
      "type": "see DataTable",
      "description": "Inputs to the row model."
    },
    {
      "name": "state / defaultState / onStateChange",
      "type": "Partial<DataTableState>",
      "description": "Every state key can be controlled or not."
    },
    {
      "name": "manual / rowCount / facetCounts",
      "type": "server mode",
      "description": "Skip client sort/filter/paging; supply totals and facet counts."
    },
    {
      "name": "onCellEdit",
      "type": "(edit) => void | Promise<void>",
      "description": "Optimistic edits with rollback."
    },
    {
      "name": "locale",
      "type": "string",
      "description": "Formatting locale; defaults to LocaleProvider."
    },
    {
      "name": "labels",
      "type": "Partial<DataTableLabels>",
      "description": "Option of useDataTableEngine: every string, for translation (the engine's own: Yes/No, None, sort/pin/group/export announcements; pieces read the rest with useDataTableLabels). Defaults in defaultDataTableCoreLabels and defaultDataTableLabels."
    }
  ],
  "states": [
    "(headless)"
  ],
  "tokens": [
    "primary"
  ],
  "motion": [],
  "accessibility": {
    "keyboard": [],
    "notes": [
      "Announces sort, filter, page and selection changes and edit failures through announce(); never moves focus.",
      "Facet filters are always ANDed with the builder's tree so a root OR cannot widen them."
    ]
  },
  "registryDependencies": [
    "announce",
    "format",
    "locale-provider"
  ],
  "dependencies": [],
  "example": "const table = useDataTableEngine({ columns, data, getRowId: (r) => r.id });\n\n<DataTableProvider table={table}>\n  <DataTableToolbar />\n  {table.entries.map((entry) => /* your markup */ null)}\n  <DataTablePagination />\n</DataTableProvider>"
});
