import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  "name": "TreeTable",
  "slug": "tree-table",
  "kind": "core",
  "group": "Data display",
  "summary": "Hierarchical rows with columns (traces and spans, file trees, account hierarchies) as a WAI-ARIA treegrid.",
  "use": [
    "Nested data where columns matter: durations, sizes, totals"
  ],
  "avoid": [
    "Hierarchy without columns: use TreeView",
    "Nested data that must be filtered or sorted: use DataTable with getSubRows"
  ],
  "parts": [
    {
      "name": "TreeTable",
      "slot": "tree-table",
      "description": "Root and scroll container."
    },
    {
      "name": "(row)",
      "slot": "tree-table-row",
      "description": "tr with aria-level, aria-setsize, aria-posinset, aria-expanded."
    }
  ],
  "variants": [],
  "props": [
    {
      "name": "data / getId / getChildren",
      "type": "TNode[] / functions",
      "description": "Tree data."
    },
    {
      "name": "treeColumn",
      "type": "{ header, cell, width }",
      "description": "The indented first column."
    },
    {
      "name": "columns",
      "type": "TreeTableColumn[]",
      "description": "{ id, header, cell, align, width, hideBelow }."
    },
    {
      "name": "label",
      "type": "string",
      "description": "Accessible name."
    },
    {
      "name": "expanded / defaultExpanded / onExpandedChange",
      "type": "string[] | \"all\"",
      "description": "Expansion."
    },
    {
      "name": "onRowActivate / selectedId",
      "type": "(node) => void / string",
      "description": "Activation and the selected row."
    },
    {
      "name": "indent",
      "type": "number",
      "description": "rem per level, default 1.25."
    }
  ],
  "states": [
    "data-state=open|closed (row)",
    "aria-selected"
  ],
  "tokens": [
    "foreground",
    "raised",
    "muted-foreground",
    "border",
    "ring",
    "text-body-sm",
    "text-caption"
  ],
  "motion": [
    "layout"
  ],
  "accessibility": {
    "role": "treegrid",
    "keyboard": [
      {
        "keys": "Up / Down",
        "action": "Previous / next row"
      },
      {
        "keys": "Right",
        "action": "Expands, or moves to the first child"
      },
      {
        "keys": "Left",
        "action": "Collapses, or moves to the parent"
      },
      {
        "keys": "Home / End",
        "action": "First / last row"
      },
      {
        "keys": "*",
        "action": "Expands all siblings"
      },
      {
        "keys": "Enter / Space",
        "action": "Activates the row, or toggles it"
      }
    ],
    "notes": [
      "One row is in the tab order (roving tabindex).",
      "Columns with hideBelow drop out on narrow containers so the tree stays readable.",
      "Arrow directions flip in right-to-left layouts."
    ]
  },
  "registryDependencies": [
    "utils",
    "icons"
  ],
  "dependencies": [],
  "example": "<TreeTable label=\"Trace\" data={spans} getId={(s) => s.id} getChildren={(s) => s.children} defaultExpanded=\"all\" treeColumn={{ header: \"Span\", cell: (s) => s.name }} columns={[{ id: \"ms\", header: \"Duration\", align: \"end\", cell: (s) => `${s.ms} ms` }]} />"
});
