import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Notification Preferences",
  slug: "notification-preferences",
  kind: "core",
  group: "Account",
  summary: "Topics in groups × email, push and SMS, with required topics locked and explained, group toggles and a marketing opt-out.",
  use: [
    "Notification settings in any account area"
  ],
  avoid: [
    "Arbitrary grids of options: use CheckboxMatrix"
  ],
  parts: [
    {
      "name": "NotificationPreferences",
      "slot": "notification-preferences",
      "description": "Matrix and opt-out."
    },
    {
      "name": "Unsubscribe",
      "slot": "notification-preferences-unsubscribe",
      "description": "Marketing opt-out row."
    }
  ],
  variants: [],
  props: [
    {
      "name": "groups",
      "type": "{ id, label, description?, topics: { id, label, description?, required?, requiredReason?, channels?, marketing? }[] }[]",
      "description": "Topics."
    },
    {
      "name": "channels",
      "type": "MatrixColumn[]",
      "description": "Columns.",
      "default": "email, push, SMS"
    },
    {
      "name": "value / defaultValue / onValueChange",
      "type": "CheckboxMatrixValue",
      "description": "Channels on per topic."
    },
    {
      "name": "unsubscribeAll",
      "type": "boolean",
      "description": "Show the opt-out.",
      "default": "true when a topic is marketing"
    },
    {
      "name": "labels",
      "type": "Partial<NotificationPreferencesLabels>",
      "description": "Every string, for translation: caption, corner, channels (default channel names by id), required, the marketing block, and matrix (CheckboxMatrix labels)."
    }
  ],
  states: [
    "data-locked (cells)",
    "data-state (checkboxes)"
  ],
  tokens: [
    "border",
    "foreground",
    "muted-foreground",
    "primary",
    "primary-foreground",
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
        "keys": "Arrow keys",
        "action": "Move between boxes"
      },
      {
        "keys": "Space",
        "action": "Toggles"
      },
      {
        "keys": "Home / End",
        "action": "First or last box in the row"
      }
    ],
    "notes": [
      "Locked boxes read the reason.",
      "On phones rows stack and every box shows its channel name."
    ]
  },
  registryDependencies: [
    "utils",
    "icons",
    "announce",
    "button",
    "checkbox-matrix"
  ],
  dependencies: [],
  example: "<NotificationPreferences groups={groups} defaultValue={{ messages: [\"email\", \"push\"] }} onValueChange={save} />",
});
