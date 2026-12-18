import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  "name": "DataTableColumnHeader",
  "slug": "data-table-column-header",
  "kind": "core",
  "group": "Data display",
  "summary": "A sortable column header with a menu (sort, filter, group, pin, move, hide), a multi-sort index badge, and a keyboard-operable resize handle.",
  "use": [
    "Headers of DataTable, or custom tables on the DataTable engine"
  ],
  "avoid": [
    "Static tables: use TableHead"
  ],
  "parts": [
    {
      "name": "DataTableColumnHeader",
      "slot": "data-table-column-header",
      "description": "Wrapper."
    },
    {
      "name": "(sort)",
      "slot": "data-table-sort",
      "description": "Button: click sorts, Shift+click adds to the sort."
    },
    {
      "name": "(sort index)",
      "slot": "data-table-sort-index",
      "description": "Position in a multi-sort."
    },
    {
      "name": "(menu)",
      "slot": "data-table-column-menu",
      "description": "Column actions dropdown."
    },
    {
      "name": "DataTableColumnResizer",
      "slot": "data-table-column-resizer",
      "description": "role=separator handle."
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
      "name": "menu",
      "type": "boolean",
      "description": "default true; shows the column menu."
    },
    {
      "name": "labels",
      "type": "Partial<DataTableColumnHeaderLabels>",
      "description": "Every string, for translation: sort hint, menu items, resize handle. Also on DataTableColumnResizer; the table's labels apply too. Defaults in defaultDataTableColumnHeaderLabels."
    }
  ],
  "states": [
    "data-state=asc|desc|none (sort)",
    "data-state=active|idle (resizer)",
    "aria-valuenow/min/max (resizer)"
  ],
  "tokens": [
    "foreground",
    "raised",
    "muted-foreground",
    "border",
    "ring",
    "primary",
    "text-caption"
  ],
  "motion": [
    "hover"
  ],
  "accessibility": {
    "role": "columnheader",
    "keyboard": [
      {
        "keys": "Enter / Space",
        "action": "Sorts; Shift adds a sort level"
      },
      {
        "keys": "Enter on the menu button",
        "action": "Opens the column menu: sort, filter, group, pin, move left/right, hide"
      },
      {
        "keys": "Arrow Left/Right (resizer)",
        "action": "Narrows / widens by 16px, Shift by 64px"
      },
      {
        "keys": "Home / End (resizer)",
        "action": "Min / max width"
      },
      {
        "keys": "Enter (resizer)",
        "action": "Resets the width"
      }
    ],
    "notes": [
      "Move left/right in the menu is the keyboard alternative to dragging headers.",
      "The resizer is a focusable separator with aria-valuemin/max/now."
    ]
  },
  "registryDependencies": [
    "utils",
    "icons",
    "dropdown-menu",
    "popover",
    "data-table-core",
    "data-table-faceted-filter"
  ],
  "dependencies": [],
  "example": "const table = useDataTableEngine({ columns, data, getRowId: (r) => r.id });\n\n<DataTableProvider table={table}>\n  <DataTableColumnHeader column=\"total\" />\n  <DataTableColumnResizer column=\"total\" />\n</DataTableProvider>"
});
