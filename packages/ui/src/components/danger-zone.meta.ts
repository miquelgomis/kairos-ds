import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Danger Zone",
  slug: "danger-zone",
  kind: "core",
  group: "Account",
  summary: "The destructive end of settings: framed actions, a confirm dialog with consequences and type-to-confirm, and the grace-period banner.",
  use: [
    "Delete or deactivate an account, delete a workspace, transfer ownership",
    "GDPR erasure with a grace period"
  ],
  avoid: [
    "Undoable actions: do them and offer Undo in a Toast"
  ],
  parts: [
    {
      "name": "DangerZone",
      "slot": "danger-zone",
      "description": "Titled frame."
    },
    {
      "name": "DangerZoneItem",
      "slot": "danger-zone-item",
      "description": "One action with title and description."
    },
    {
      "name": "DangerConfirm",
      "slot": "danger-confirm",
      "description": "Alert dialog with consequences and type-to-confirm."
    },
    {
      "name": "Consequences",
      "slot": "danger-confirm-consequences",
      "description": "List."
    },
    {
      "name": "PendingDeletion",
      "slot": "pending-deletion",
      "description": "\"Will be deleted on…\" with cancel."
    }
  ],
  variants: [],
  props: [
    { name: "labels", type: "Partial<DangerZoneLabels>", description: "DangerZone: the title (title wins). DangerConfirm takes Partial<DangerConfirmLabels> (type-to-confirm line, Cancel, announcement) and PendingDeletion Partial<PendingDeletionLabels> (subject, the deletion sentence with a locale date, Cancel deletion). Defaults in defaultDangerZoneLabels, defaultDangerConfirmLabels, defaultPendingDeletionLabels." },
    {
      "name": "DangerConfirm.label / title",
      "type": "string",
      "description": "Trigger text and dialog title."
    },
    {
      "name": "consequences",
      "type": "string[]",
      "description": "What will happen."
    },
    {
      "name": "confirmText",
      "type": "string",
      "description": "Word to type."
    },
    {
      "name": "before",
      "type": "ReactNode",
      "description": "e.g. a link to export data first."
    },
    {
      "name": "onConfirm",
      "type": "() => void | Promise",
      "description": "Runs; the dialog stays open while it does."
    },
    {
      "name": "variant",
      "type": "\"destructive\" | \"outline\"",
      "description": "Severity.",
      "default": "\"destructive\""
    },
    {
      "name": "PendingDeletion.date / onCancel",
      "type": "Date / () => void",
      "description": "Grace period."
    }
  ],
  states: [
    "aria-busy (confirm)",
    "data-state (dialog)"
  ],
  tokens: [
    "card",
    "border",
    "destructive",
    "destructive-foreground",
    "foreground",
    "muted-foreground"
  ],
  motion: [
    "enter-overlay",
    "press",
    "loading"
  ],
  accessibility: {
    "role": "alertdialog",
    "keyboard": [
      {
        "keys": "Enter",
        "action": "Confirms once the text matches"
      },
      {
        "keys": "Escape",
        "action": "Cancels"
      }
    ],
    "notes": [
      "The confirm button stays disabled until the text matches.",
      "The dialog can't be dismissed while the action runs.",
      "A failed onConfirm keeps the dialog open and says why."
    ]
  },
  registryDependencies: [
    "utils",
    "icons",
    "announce",
    "format",
    "alert-dialog",
    "button",
    "field",
    "input",
    "locale-provider"
  ],
  dependencies: [],
  example: "<DangerZone>\n  <DangerZoneItem title=\"Delete account\" description=\"Removes everything after 30 days.\"\n    action={<DangerConfirm label=\"Delete account\" title=\"Delete your account?\" confirmText=\"ines@example.com\" onConfirm={del} />} />\n</DangerZone>",
});
