import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Account Switcher",
  slug: "account-switcher",
  kind: "core",
  group: "Account",
  summary: "Switch between signed-in accounts: the current one, the others, add an account, sign out of all.",
  use: [
    "Several personal or work accounts in one browser (Google)",
    "Host and guest accounts (Airbnb)"
  ],
  avoid: [
    "Workspaces inside one account: use OrgSwitcher"
  ],
  parts: [
    {
      "name": "Trigger",
      "slot": "account-switcher-trigger",
      "description": "Current account."
    },
    {
      "name": "AccountSwitcher",
      "slot": "account-switcher",
      "description": "Menu content."
    }
  ],
  variants: [
    {
      "name": "trigger",
      "values": [
        "full",
        "avatar"
      ],
      "default": "full"
    }
  ],
  props: [
    { name: "labels", type: "Partial<AccountSwitcherLabels>", description: "Every string, for translation: trigger name, menu labels, Signed out, add and sign-out items. Defaults in defaultAccountSwitcherLabels." },
    {
      "name": "accounts",
      "type": "{ id, name, email?, avatarSrc?, tag?, signedOut? }[]",
      "description": "Signed-in accounts."
    },
    {
      "name": "value / onValueChange",
      "type": "string",
      "description": "Active account."
    },
    {
      "name": "onAddAccount / onSignOutAll",
      "type": "() => void",
      "description": "Actions."
    }
  ],
  states: [
    "data-state=\"active\" (current item)"
  ],
  tokens: [
    "popover",
    "border",
    "accent",
    "muted-foreground",
    "primary"
  ],
  motion: [
    "enter-popover",
    "press"
  ],
  accessibility: {
    "role": "menu",
    "keyboard": [
      {
        "keys": "Arrow keys",
        "action": "Move"
      },
      {
        "keys": "Enter",
        "action": "Switch"
      }
    ],
    "notes": [
      "The current account is marked with a named check.",
      "A value that matches no account shows \"Choose an account\", never the first one as current."
    ]
  },
  registryDependencies: [
    "utils",
    "icons",
    "avatar",
    "dropdown-menu"
  ],
  dependencies: [
    "radix-ui"
  ],
  example: "<AccountSwitcher value=\"a\" accounts={[{ id: \"a\", name: \"Ines\", email: \"ines@example.com\" }]} onAddAccount={add} />",
});
