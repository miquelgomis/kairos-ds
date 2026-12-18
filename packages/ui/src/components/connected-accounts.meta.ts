import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Connected Accounts",
  slug: "connected-accounts",
  kind: "core",
  group: "Account",
  summary: "Linked sign-in providers and integrations with connect and disconnect, guarding the last way to sign in.",
  use: [
    "Login and security settings: Google, Apple, GitHub linked to the account",
    "Integrations that act on the account"
  ],
  avoid: [
    "The sign-in screen: use SocialLoginButtons"
  ],
  parts: [
    {
      "name": "ConnectedAccounts",
      "slot": "connected-accounts",
      "description": "The list."
    },
    {
      "name": "Row",
      "slot": "connected-account",
      "description": "data-state connected|disconnected."
    }
  ],
  variants: [],
  props: [
    { name: "labels", type: "Partial<ConnectedAccountsLabels>", description: "Every string, for translation: status lines, the last-sign-in guard, buttons and their names, announcements. Dates arrive in the locale. Defaults in defaultConnectedAccountsLabels." },
    {
      "name": "accounts",
      "type": "ConnectedAccount[]",
      "description": "{ id, name, connected, account?, connectedAt?, signIn?, description?, icon? }."
    },
    {
      "name": "onConnect / onDisconnect",
      "type": "(id) => void | Promise",
      "description": "Actions."
    },
    {
      "name": "hasPassword",
      "type": "boolean",
      "description": "Counts as a sign-in method for the guard.",
      "default": "false"
    }
  ],
  states: [
    "data-state=\"connected|disconnected\""
  ],
  tokens: [
    "card",
    "border",
    "background",
    "foreground",
    "muted-foreground"
  ],
  motion: [
    "press",
    "loading"
  ],
  accessibility: {
    "role": "list",
    "keyboard": [],
    "notes": [
      "The guard explains itself and is linked to the disabled button.",
      "A failed connect or disconnect shows its message on that account."
    ]
  },
  registryDependencies: [
    "utils",
    "announce",
    "format",
    "button",
    "locale-provider",
    "social-login-buttons"
  ],
  dependencies: [],
  example: "<ConnectedAccounts accounts={[{ id: \"google\", name: \"Google\", connected: true, account: \"ines@gmail.com\" }]} onDisconnect={unlink} />",
});
