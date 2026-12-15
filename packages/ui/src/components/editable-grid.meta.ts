import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  "name": "EditableGrid",
  "slug": "editable-grid",
  "kind": "core",
  "group": "Data display",
  "summary": "A spreadsheet-like grid for small datasets people type into: range selection, copy and paste with spreadsheets (TSV), fill down and fill handle, validation and undo.",
  "use": [
    "Bulk-editing prices, stock, budgets or eval labels",
    "Pasting rows from Excel or Google Sheets"
  ],
  "avoid": [
    "Read-mostly lists: use DataTable (with editable columns for occasional edits)",
    "Thousands of rows: use DataTable with virtualize"
  ],
  "parts": [
    {
      "name": "EditableGrid",
      "slot": "editable-grid",
      "description": "Scroll container with role=grid inside."
    }
  ],
  "variants": [],
  "props": [
    {
      "name": "columns",
      "type": "EditableGridColumn[]",
      "description": "{ id, header, type (text|number|select), options, width, readOnly, validate, format }."
    },
    {
      "name": "rows / onRowsChange",
      "type": "EditableGridRow[]",
      "description": "Controlled rows; every edit, paste, fill, clear and undo calls onRowsChange."
    },
    {
      "name": "label",
      "type": "string",
      "description": "Accessible name."
    },
    {
      "name": "rowNumbers",
      "type": "boolean",
      "description": "default true."
    },
    {
      "name": "maxHeight",
      "type": "string",
      "description": "Scroll height."
    },
    {
      "name": "labels",
      "type": "Partial<EditableGridLabels>",
      "description": "Every string, for translation: value errors, announcements (paste, fill, clear, copy, undo), cell names, the fill handle and the keyboard help. Defaults in defaultEditableGridLabels."
    }
  ],
  "states": [
    "data-active (cell)",
    "data-selected (cell)",
    "aria-selected",
    "aria-readonly"
  ],
  "tokens": [
    "background",
    "foreground",
    "raised",
    "muted-foreground",
    "border",
    "ring",
    "primary",
    "destructive",
    "popover",
    "text-body-sm",
    "text-caption"
  ],
  "motion": [],
  "accessibility": {
    "role": "grid",
    "keyboard": [
      {
        "keys": "Arrow keys",
        "action": "Move the active cell; Ctrl/Cmd jumps to the edge"
      },
      {
        "keys": "Shift + arrows",
        "action": "Extend the selection"
      },
      {
        "keys": "Home / End, Ctrl+Home / End",
        "action": "Row ends, grid corners"
      },
      {
        "keys": "Enter / F2 / typing",
        "action": "Edit; Enter commits and moves down, Tab right, Escape cancels"
      },
      {
        "keys": "Ctrl+C / X / V",
        "action": "Copy, cut and paste TSV"
      },
      {
        "keys": "Ctrl+D",
        "action": "Fill down the selection"
      },
      {
        "keys": "Delete / Backspace",
        "action": "Clear the selection"
      },
      {
        "keys": "Ctrl+Z",
        "action": "Undo"
      },
      {
        "keys": "Ctrl+A",
        "action": "Select all"
      }
    ],
    "notes": [
      "The grid keeps focus and exposes the active cell with aria-activedescendant.",
      "Paste and fill report how many cells changed and how many were rejected by validation, via announce().",
      "Invalid edits keep the editor open with role=alert text."
    ]
  },
  "registryDependencies": [
    "utils",
    "announce",
    "format",
    "locale-provider",
    "input"
  ],
  "dependencies": [],
  "example": "<EditableGrid label=\"Stock\" columns={[{ id: \"sku\", header: \"SKU\", readOnly: true }, { id: \"qty\", header: \"Qty\", type: \"number\" }]} rows={rows} onRowsChange={setRows} />"
});
