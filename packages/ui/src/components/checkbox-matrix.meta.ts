import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Checkbox Matrix",
  slug: "checkbox-matrix",
  kind: "core",
  group: "Inputs",
  summary: "Rows × columns of checkboxes with group headers, indeterminate select-all, locked and inherited cells and grid keyboard navigation.",
  use: [
    "Notification channels, plan features, API key scopes, role permissions"
  ],
  avoid: [
    "A single list of options: use checkboxes in a Field"
  ],
  parts: [
    {
      "name": "CheckboxMatrix",
      "slot": "checkbox-matrix",
      "description": "The table."
    },
    {
      "name": "Column",
      "slot": "checkbox-matrix-column",
      "description": "Header cell."
    },
    {
      "name": "Group",
      "slot": "checkbox-matrix-group",
      "description": "tbody per group."
    },
    {
      "name": "Group row",
      "slot": "checkbox-matrix-group-row",
      "description": "Group title and toggles."
    },
    {
      "name": "Row",
      "slot": "checkbox-matrix-row",
      "description": "One row."
    },
    {
      "name": "Cell",
      "slot": "checkbox-matrix-cell",
      "description": "data-locked / data-inherited."
    }
  ],
  variants: [],
  props: [
    {
      "name": "columns",
      "type": "{ id, label, icon?, description? }[]",
      "description": "Columns."
    },
    {
      "name": "groups",
      "type": "{ id, label?, description?, rows: { id, label, description?, icon? }[] }[]",
      "description": "Rows."
    },
    {
      "name": "value / defaultValue / onValueChange",
      "type": "Record<rowId, columnId[]>",
      "description": "Checked cells."
    },
    {
      "name": "getCell",
      "type": "(row, col) => { locked?, inherited?, reason?, hidden? }",
      "description": "Cell states."
    },
    {
      "name": "columnToggles",
      "type": "boolean",
      "description": "Select-all per column.",
      "default": "false"
    },
    {
      "name": "groupToggles",
      "type": "boolean",
      "description": "Select-all per group and column.",
      "default": "true"
    },
    {
      "name": "caption / showCaption / cornerLabel",
      "type": "string / boolean / string",
      "description": "Naming."
    },
    {
      "name": "labels",
      "type": "Partial<CheckboxMatrixLabels>",
      "description": "Built-in strings, for translation: item, allColumn(column), groupColumn(group, column), toggled(label, on), inherited(source), locked."
    }
  ],
  states: [
    "data-state (checkbox)",
    "data-locked",
    "data-inherited"
  ],
  tokens: [
    "border",
    "foreground",
    "muted-foreground",
    "primary",
    "primary-foreground",
    "background",
    "ring"
  ],
  motion: [
    "press",
    "draw-stroke"
  ],
  accessibility: {
    "role": "table",
    "keyboard": [
      {
        "keys": "Tab",
        "action": "Enters the grid at the last focused box"
      },
      {
        "keys": "Arrow keys",
        "action": "Move between boxes, skipping locked ones"
      },
      {
        "keys": "Home / End",
        "action": "Row start or end"
      },
      {
        "keys": "Space",
        "action": "Toggles"
      }
    ],
    "notes": [
      "One tab stop for the whole grid (roving tabindex).",
      "Every box is named \"Row, Column\" plus its lock or inheritance.",
      "Arrows follow reading direction in RTL."
    ]
  },
  registryDependencies: [
    "utils",
    "icons",
    "announce",
    "checkbox"
  ],
  dependencies: [
    "radix-ui"
  ],
  example: "<CheckboxMatrix caption=\"Notifications\" columns={[{ id: \"email\", label: \"Email\" }]} groups={[{ id: \"g\", rows: [{ id: \"messages\", label: \"Messages\" }] }]} />",
});
