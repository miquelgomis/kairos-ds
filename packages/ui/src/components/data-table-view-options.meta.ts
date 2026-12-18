import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  "name": "DataTableViewOptions",
  "slug": "data-table-view-options",
  "kind": "core",
  "group": "Data display",
  "summary": "A popover to show, hide and reorder columns, group rows, change density, export CSV and reset the layout.",
  "use": [
    "The View button of a DataTable toolbar"
  ],
  "avoid": [
    "Per-column actions: use the column header menu"
  ],
  "parts": [
    {
      "name": "DataTableViewOptions",
      "slot": "data-table-view-options",
      "description": "Trigger and popover."
    },
    {
      "name": "(column)",
      "slot": "data-table-view-column",
      "description": "One column row: checkbox, move buttons, drag handle."
    }
  ],
  "variants": [],
  "props": [
    {
      "name": "exportable",
      "type": "boolean",
      "description": "default true; Export CSV."
    },
    {
      "name": "exportFilename",
      "type": "string",
      "description": "CSV file name."
    },
    {
      "name": "groupable",
      "type": "boolean",
      "description": "Show the Group by select."
    },
    {
      "name": "labels",
      "type": "Partial<DataTableViewOptionsLabels>",
      "description": "Every string, for translation: columns, grouping, density names, export. The table's labels apply too. Defaults in defaultDataTableViewOptionsLabels."
    }
  ],
  "states": [
    "data-dragging / data-over (column)"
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
    "role": "dialog",
    "keyboard": [
      {
        "keys": "Tab",
        "action": "Moves through the checkboxes, move buttons and options"
      },
      {
        "keys": "Space",
        "action": "Toggles a column"
      },
      {
        "keys": "Move up / Move down buttons",
        "action": "Reorders without dragging"
      }
    ],
    "notes": [
      "The last visible column cannot be hidden.",
      "Popovers return focus to their trigger on close.",
      "Reordering is announced."
    ]
  },
  "registryDependencies": [
    "utils",
    "icons",
    "button",
    "checkbox",
    "input",
    "popover",
    "data-table-core"
  ],
  "dependencies": [],
  "example": "const table = useDataTableEngine({ columns, data, getRowId: (r) => r.id });\n\n<DataTableProvider table={table}>\n  <DataTableViewOptions groupable exportFilename=\"orders.csv\" />\n</DataTableProvider>"
});
