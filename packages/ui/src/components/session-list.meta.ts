import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Session List",
  slug: "session-list",
  kind: "core",
  group: "Account",
  summary: "Where an account is signed in: device, browser, place, last activity, this device, and sign-out per session or for all others.",
  use: [
    "Security settings: active sessions and devices"
  ],
  avoid: [
    "An audit trail of events: use AuditLog"
  ],
  parts: [
    {
      "name": "SessionList",
      "slot": "session-list",
      "description": "List and the sign-out-others action."
    },
    {
      "name": "Session",
      "slot": "session",
      "description": "One row (data-current)."
    }
  ],
  variants: [],
  props: [
    { name: "labels", type: "Partial<SessionListLabels>", description: "Every string, for translation: badges, activity (lastActive(when)), browserOn(browser, os), sign-out buttons, the confirm dialog (confirmTitle(others, fmt)) and announcements. Defaults in defaultSessionListLabels." },
    {
      "name": "sessions",
      "type": "AccountSession[]",
      "description": "{ id, device, kind?, browser?, os?, location?, ip?, lastActiveAt, current?, icon? }."
    },
    {
      "name": "onRevoke",
      "type": "(id) => void | Promise",
      "description": "Sign one out."
    },
    {
      "name": "onRevokeOthers",
      "type": "() => void | Promise",
      "description": "Asks first."
    },
    {
      "name": "showIp",
      "type": "boolean",
      "description": "Show IPs.",
      "default": "true"
    },
    {
      "name": "activeWindow",
      "type": "number",
      "description": "Ms counted as \"Active now\".",
      "default": "300000"
    }
  ],
  states: [
    "data-current"
  ],
  tokens: [
    "card",
    "border",
    "foreground",
    "muted-foreground",
    "success",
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
        "action": "Signs out the focused session"
      }
    ],
    "notes": [
      "Buttons are named with the device.",
      "Relative times through the locale.",
      "An invalid lastActiveAt shows no time instead of breaking the list; a failed sign-out shows its message."
    ]
  },
  registryDependencies: [
    "utils",
    "icons",
    "announce",
    "format",
    "alert-dialog",
    "badge",
    "button",
    "locale-provider"
  ],
  dependencies: [],
  example: "<SessionList sessions={sessions} onRevoke={revoke} onRevokeOthers={revokeOthers} />",
});
