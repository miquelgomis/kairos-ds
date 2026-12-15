import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Reauth Dialog",
  slug: "reauth-dialog",
  kind: "core",
  group: "Account",
  summary: "\"Confirm it's you\" before a sensitive action, with the action named and password, code or passkey methods.",
  use: [
    "Changing payout details, email, password, 2FA, deleting data (GitHub sudo mode)"
  ],
  avoid: [
    "Plain confirmation without identity: use AlertDialog"
  ],
  parts: [
    {
      "name": "ReauthDialog",
      "slot": "reauth-dialog",
      "description": "Dialog content (data-method)."
    }
  ],
  variants: [],
  props: [
    { name: "labels", type: "Partial<ReauthDialogLabels>", description: "Every string, for translation: title, the ask per method (functions of action), fields, errors, method switches, buttons, announcement. otpDestination wins over labels.otpDestination. Defaults in defaultReauthDialogLabels." },
    {
      "name": "action",
      "type": "string",
      "description": "\"change your payout account\"."
    },
    {
      "name": "methods",
      "type": "(\"password\" | \"otp\" | \"passkey\")[]",
      "description": "Allowed methods in order.",
      "default": "[\"password\"]"
    },
    {
      "name": "onConfirm",
      "type": "({ method, value }) => AuthResult | Promise",
      "description": "Check it; a string stays open with the error."
    },
    {
      "name": "open / defaultOpen / onOpenChange",
      "type": "boolean",
      "description": "Dialog state."
    },
    {
      "name": "trigger",
      "type": "ReactNode",
      "description": "Optional trigger."
    },
    {
      "name": "email",
      "type": "string",
      "description": "Hidden username for password managers."
    },
    {
      "name": "otpDestination",
      "type": "string",
      "description": "Where the code is.",
      "default": "\"your authenticator app\""
    }
  ],
  states: [
    "data-method",
    "data-state (dialog)"
  ],
  tokens: [
    "popover",
    "border",
    "foreground",
    "muted-foreground",
    "primary",
    "destructive",
    "ring"
  ],
  motion: [
    "enter-overlay",
    "exit-overlay",
    "press"
  ],
  accessibility: {
    "role": "dialog",
    "keyboard": [
      {
        "keys": "Enter",
        "action": "Confirms"
      },
      {
        "keys": "Escape",
        "action": "Cancels and returns focus"
      }
    ],
    "notes": [
      "Focus starts in the credential field.",
      "Errors are assertive."
    ]
  },
  registryDependencies: [
    "utils",
    "icons",
    "announce",
    "button",
    "dialog",
    "field",
    "input-otp",
    "password-input"
  ],
  dependencies: [
    "radix-ui",
    "input-otp"
  ],
  example: "<ReauthDialog action=\"change your payout account\" methods={[\"password\", \"otp\"]} trigger={<Button>Change</Button>} onConfirm={verify} />",
});
