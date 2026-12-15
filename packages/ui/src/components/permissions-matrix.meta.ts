import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Permissions Matrix",
  slug: "permissions-matrix",
  kind: "core",
  group: "Account",
  summary: "Roles × permissions grouped by resource, with locked and inherited cells, select-all per resource, and a review of changes before saving.",
  use: [
    "Custom roles in a B2B admin: staff permissions, groups, scopes"
  ],
  avoid: [
    "Per-user notification channels: use NotificationPreferences"
  ],
  parts: [
    {
      "name": "PermissionsMatrix",
      "slot": "permissions-matrix",
      "description": "Matrix and review (data-dirty)."
    },
    {
      "name": "Review",
      "slot": "permissions-matrix-review",
      "description": "Changes, Discard, Save."
    }
  ],
  variants: [],
  props: [
    { name: "labels", type: "Partial<PermissionsMatrixLabels>", description: "Every string, for translation: caption, corner, locked and inherited reasons, the review bar and its lines, announcements; matrix goes to the CheckboxMatrix. Counts and lists arrive in the locale. Defaults in defaultPermissionsMatrixLabels." },
    {
      "name": "roles",
      "type": "{ id, label, description?, locked?, inherits? }[]",
      "description": "Columns; locked = all, inherits = parent role."
    },
    {
      "name": "groups",
      "type": "{ id, label, description?, permissions: { id, label, description? }[] }[]",
      "description": "Rows by resource."
    },
    {
      "name": "value / defaultValue / onValueChange",
      "type": "CheckboxMatrixValue",
      "description": "Roles per permission id."
    },
    {
      "name": "savedValue",
      "type": "CheckboxMatrixValue",
      "description": "What the diff compares against."
    },
    {
      "name": "onSave",
      "type": "(value, changes) => void | Promise",
      "description": "Save."
    },
    {
      "name": "onDiscard",
      "type": "() => void",
      "description": "Reset."
    },
    {
      "name": "diffPermissions(a, b)",
      "type": "function",
      "description": "Changes between two values."
    }
  ],
  states: [
    "data-dirty",
    "data-locked / data-inherited (cells)"
  ],
  tokens: [
    "card",
    "border",
    "foreground",
    "muted-foreground",
    "primary",
    "success",
    "destructive"
  ],
  motion: [
    "snap-in",
    "press",
    "loading"
  ],
  accessibility: {
    "role": "table",
    "keyboard": [
      {
        "keys": "Arrow keys",
        "action": "Move between boxes"
      },
      {
        "keys": "Space",
        "action": "Toggles"
      },
      {
        "keys": "Home / End",
        "action": "Row start or end"
      }
    ],
    "notes": [
      "Inherited cells read \"inherited from Member\".",
      "The review lists changes in words before anything is saved."
    ]
  },
  registryDependencies: [
    "utils",
    "announce",
    "format",
    "button",
    "checkbox-matrix",
    "locale-provider"
  ],
  dependencies: [],
  example: "<PermissionsMatrix roles={roles} groups={groups} defaultValue={grants} onSave={save} />",
});
