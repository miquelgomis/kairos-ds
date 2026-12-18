import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  "name": "DataTableFacetedFilter",
  "slug": "data-table-faceted-filter",
  "kind": "core",
  "group": "Data display",
  "summary": "A per-column filter button whose editor matches the column type: options with counts, yes/no, number and date ranges, or text with an operator.",
  "use": [
    "Quick filters in a DataTable toolbar",
    "The Filter… item of a column menu (DataTableFilterEditor)"
  ],
  "avoid": [
    "Combining conditions with OR: use DataTableFilterBuilder"
  ],
  "parts": [
    {
      "name": "DataTableFacetedFilter",
      "slot": "data-table-faceted-filter",
      "description": "Dashed trigger with a value summary."
    },
    {
      "name": "DataTableFilterEditor",
      "slot": "data-table-filter-editor",
      "description": "The editor alone."
    },
    {
      "name": "(option)",
      "slot": "data-table-facet-option",
      "description": "Checkbox option with its count."
    }
  ],
  "variants": [],
  "props": [
    {
      "name": "column",
      "type": "string",
      "description": "Column id."
    },
    {
      "name": "title",
      "type": "ReactNode",
      "description": "Trigger label; defaults to the column label."
    },
    {
      "name": "labels",
      "type": "Partial<DataTableFacetedFilterLabels>",
      "description": "Every string, for translation: option search, Any/Yes/No, range, text match, clear, and the summary words (also taken by describeCondition). Also on DataTableFilterEditor; the table's labels apply too. Defaults in defaultDataTableFacetedFilterLabels."
    }
  ],
  "states": [
    "data-state=active|inactive (trigger)",
    "data-state=checked|unchecked (option)"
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
    "hover"
  ],
  "accessibility": {
    "role": "dialog",
    "keyboard": [
      {
        "keys": "Enter / Space",
        "action": "Opens the editor"
      },
      {
        "keys": "Tab",
        "action": "Moves through the inputs"
      },
      {
        "keys": "Space",
        "action": "Toggles an option"
      },
      {
        "keys": "Escape",
        "action": "Closes and returns focus"
      }
    ],
    "notes": [
      "Counts are computed against the other active filters, so they show what each option would leave.",
      "With more than seven options a search field appears."
    ]
  },
  "registryDependencies": [
    "utils",
    "icons",
    "format",
    "button",
    "checkbox",
    "input",
    "popover",
    "data-table-core"
  ],
  "dependencies": [],
  "example": "const table = useDataTableEngine({ columns, data, getRowId: (r) => r.id });\n\n<DataTableProvider table={table}>\n  <DataTableFacetedFilter column=\"status\" />\n</DataTableProvider>"
});
