import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Passkey Manager",
  slug: "passkey-manager",
  kind: "core",
  group: "Account",
  summary: "Passkeys and security keys on an account: add, rename in place, remove with a confirm, created and last-used dates.",
  use: [
    "Security settings once passkeys are offered"
  ],
  avoid: [
    "The sign-in button: use PasskeyButton"
  ],
  parts: [
    {
      "name": "PasskeyManager",
      "slot": "passkey-manager",
      "description": "List, empty state and add."
    },
    {
      "name": "Passkey",
      "slot": "passkey",
      "description": "One key (data-state idle|editing)."
    }
  ],
  variants: [],
  props: [
    { name: "labels", type: "Partial<PasskeyManagerLabels>", description: "Every string, for translation: empty state, rename and remove, the date line, the confirm dialog, announcements. Dates arrive in the locale. Defaults in defaultPasskeyManagerLabels." },
    {
      "name": "passkeys",
      "type": "Passkey[]",
      "description": "{ id, name, kind?, createdAt, lastUsedAt?, syncedVia?, icon? }."
    },
    {
      "name": "onAdd",
      "type": "() => void | string | Promise",
      "description": "Run navigator.credentials.create."
    },
    {
      "name": "onRename",
      "type": "(id, name) => void | Promise",
      "description": "Inline rename."
    },
    {
      "name": "onRemove",
      "type": "(id) => void | Promise",
      "description": "Asks first."
    },
    {
      "name": "canRemoveLast",
      "type": "boolean",
      "description": "Allow removing the only key.",
      "default": "true"
    }
  ],
  states: [
    "data-state=\"idle|editing\""
  ],
  tokens: [
    "card",
    "border",
    "foreground",
    "muted-foreground",
    "destructive"
  ],
  motion: [
    "press",
    "loading"
  ],
  accessibility: {
    "role": "list",
    "keyboard": [
      {
        "keys": "Enter",
        "action": "Saves a rename"
      },
      {
        "keys": "Escape",
        "action": "Cancels a rename and returns focus"
      }
    ],
    "notes": [
      "Buttons are named with the key's name."
    ]
  },
  registryDependencies: [
    "utils",
    "icons",
    "announce",
    "format",
    "alert-dialog",
    "button",
    "input",
    "locale-provider"
  ],
  dependencies: [],
  example: "<PasskeyManager passkeys={keys} onAdd={register} onRename={rename} onRemove={remove} />",
});
