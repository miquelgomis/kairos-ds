import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  "name": "DataTableBulkActions",
  "slug": "data-table-bulk-actions",
  "kind": "core",
  "group": "Data display",
  "summary": "A bar of actions for the selected rows: count, Select all N, Clear, your buttons. Floats at the bottom of the table; a fixed bottom bar on narrow screens.",
  "use": [
    "Delete, export, assign or tag several rows at once"
  ],
  "avoid": [
    "Actions on one row: use rowActions"
  ],
  "parts": [
    {
      "name": "DataTableBulkActions",
      "slot": "data-table-bulk-actions",
      "description": "role=toolbar bar."
    }
  ],
  "variants": [
    {
      "name": "placement",
      "values": [
        "floating",
        "bar"
      ],
      "default": "floating"
    }
  ],
  "props": [
    {
      "name": "children",
      "type": "(selected: TRow[], clear: () => void) => ReactNode",
      "description": "Your action buttons."
    },
    {
      "name": "placement",
      "type": "\"floating\" | \"bar\"",
      "description": "default \"floating\"."
    },
    {
      "name": "labels",
      "type": "Partial<DataTableBulkActionsLabels>",
      "description": "Every string, for translation: the count, Select all, Clear selection, the announcement. The table's labels apply too. Defaults in defaultDataTableBulkActionsLabels."
    }
  ],
  "states": [
    "data-placement=floating|bar"
  ],
  "tokens": [
    "background",
    "foreground",
    "border",
    "muted-foreground",
    "ring",
    "text-body-sm",
    "z-sticky"
  ],
  "motion": [
    "enter-popover"
  ],
  "accessibility": {
    "role": "toolbar",
    "keyboard": [
      {
        "keys": "Tab",
        "action": "Moves into and through the bar's buttons"
      }
    ],
    "notes": [
      "The selection count is announced once when the bar appears; focus stays where it was.",
      "Touch targets are 44px on coarse pointers."
    ]
  },
  "registryDependencies": [
    "utils",
    "icons",
    "announce",
    "format",
    "button",
    "data-table-core"
  ],
  "dependencies": [],
  "example": "<DataTable label=\"Orders\" columns={columns} data={orders} getRowId={(o) => o.id} selectable bulkActions={(rows, clear) => <Button size=\"sm\" onClick={() => archive(rows).then(clear)}>Archive</Button>} />"
});
