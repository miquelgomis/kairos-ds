import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Editable Field Row",
  slug: "editable-field-row",
  kind: "core",
  group: "Account",
  summary: "One account detail that reads \"Phone number · +34 6•• ••• 812 · Edit\" and opens in place into its editor with Save and Cancel.",
  use: [
    "Airbnb-style personal info pages",
    "Any read-mostly field list"
  ],
  avoid: [
    "Forms people fill in one go: use a SettingsCard with fields"
  ],
  parts: [
    {
      "name": "EditableFieldGroup",
      "slot": "editable-field-group",
      "description": "Only one row open at a time."
    },
    {
      "name": "EditableFieldRow",
      "slot": "editable-field-row",
      "description": "data-state reading|editing."
    },
    {
      "name": "Value",
      "slot": "editable-field-value",
      "description": "Read-only value."
    },
    {
      "name": "Toggle",
      "slot": "editable-field-toggle",
      "description": "Edit / Add / Cancel."
    },
    {
      "name": "Editor",
      "slot": "editable-field-editor",
      "description": "The inline form."
    }
  ],
  variants: [],
  props: [
    {
      "name": "label / value",
      "type": "ReactNode",
      "description": "What and current value."
    },
    {
      "name": "emptyText",
      "type": "string",
      "description": "",
      "default": "\"Not provided\""
    },
    {
      "name": "description",
      "type": "ReactNode",
      "description": "Shown while editing."
    },
    {
      "name": "children",
      "type": "ReactNode | ({ close }) => ReactNode",
      "description": "The editor."
    },
    {
      "name": "onSave",
      "type": "() => void | string | Promise",
      "description": "A string keeps it open with the error."
    },
    {
      "name": "dirty",
      "type": "boolean",
      "description": "Unsaved note; Save disabled when false."
    },
    {
      "name": "locked",
      "type": "ReactNode",
      "description": "Not editable, and why."
    },
    {
      "name": "open / onOpenChange",
      "type": "boolean",
      "description": "Control it."
    },
    {
      "name": "EditableFieldGroup.openId",
      "type": "string | null",
      "description": "Control the open row."
    },
    { name: "labels", type: "Partial<EditableFieldRowLabels>", description: "Every string, for translation: Edit, Add, Cancel, Save, Unsaved, the empty value and the saved announcement. emptyText and saveLabel win. Defaults in defaultEditableFieldRowLabels." },
  ],
  states: [
    "data-state=\"reading|editing\"",
    "data-dirty",
    "aria-expanded"
  ],
  tokens: [
    "border",
    "foreground",
    "muted-foreground",
    "highlight",
    "highlight-foreground",
    "destructive",
    "primary"
  ],
  motion: [
    "enter-content",
    "press"
  ],
  accessibility: {
    "role": "group",
    "keyboard": [
      {
        "keys": "Enter",
        "action": "Saves from a field"
      },
      {
        "keys": "Escape",
        "action": "Cancels and returns focus to Edit"
      }
    ],
    "notes": [
      "Edit has aria-expanded and aria-controls.",
      "Focus moves into the editor on open and back on close.",
      "Other rows' Edit buttons are disabled while one is open."
    ]
  },
  registryDependencies: [
    "utils",
    "announce",
    "button"
  ],
  dependencies: [],
  example: "<EditableFieldGroup>\n  <EditableFieldRow label=\"Phone number\" value=\"+34 6•• ••• 812\" onSave={save}><Input /></EditableFieldRow>\n</EditableFieldGroup>",
});
