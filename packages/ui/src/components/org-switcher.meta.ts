import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Org Switcher",
  slug: "org-switcher",
  kind: "core",
  group: "Account",
  summary: "Switch the workspace, team or store you're in: searchable list, your role in each, optional shortcuts, create new.",
  use: [
    "Multi-tenant SaaS top-left switcher (Linear, Vercel, Shopify, Supabase)"
  ],
  avoid: [
    "Switching personal accounts: use AccountSwitcher"
  ],
  parts: [
    {
      "name": "Trigger",
      "slot": "org-switcher-trigger",
      "description": "Current org (combobox)."
    },
    {
      "name": "OrgSwitcher",
      "slot": "org-switcher",
      "description": "Popover with the list."
    },
    {
      "name": "Logo",
      "slot": "org-switcher-logo",
      "description": "Logo or initial."
    }
  ],
  variants: [],
  props: [
    { name: "labels", type: "Partial<OrgSwitcherLabels>", description: "Every string, for translation; most are functions of the noun (find, empty, group heading, create, trigger name). noun and createLabel win. Defaults in defaultOrgSwitcherLabels." },
    {
      "name": "organizations",
      "type": "{ id, name, logo?, role?, plan? }[]",
      "description": "List."
    },
    {
      "name": "value / onValueChange",
      "type": "string",
      "description": "Current."
    },
    {
      "name": "onCreate / createLabel",
      "type": "() => void / string",
      "description": "Create action."
    },
    {
      "name": "hotkeys",
      "type": "boolean",
      "description": "⇧⌘1…9 (Ctrl+Shift elsewhere).",
      "default": "false"
    },
    {
      "name": "searchable",
      "type": "boolean",
      "description": "Filter box.",
      "default": "true above 5"
    },
    {
      "name": "noun",
      "type": "string",
      "description": "\"workspace\", \"team\", \"store\".",
      "default": "\"organization\""
    }
  ],
  states: [
    "data-state=\"active\" (current item)",
    "aria-expanded"
  ],
  tokens: [
    "popover",
    "border",
    "accent",
    "foreground",
    "background",
    "raised",
    "muted-foreground",
    "primary"
  ],
  motion: [
    "enter-popover",
    "press"
  ],
  accessibility: {
    "role": "combobox + listbox",
    "keyboard": [
      {
        "keys": "Enter / Space",
        "action": "Opens"
      },
      {
        "keys": "Arrow keys",
        "action": "Move"
      },
      {
        "keys": "Type",
        "action": "Filters"
      },
      {
        "keys": "⇧⌘1…9",
        "action": "Switch directly (hotkeys)"
      }
    ],
    "notes": [
      "Switches are announced.",
      "Hotkeys ignore Alt so text entry isn't hijacked.",
      "A value that matches no organization shows \"Choose organization\", never the first one as current."
    ]
  },
  registryDependencies: [
    "utils",
    "icons",
    "announce",
    "command",
    "popover"
  ],
  dependencies: [
    "cmdk",
    "radix-ui"
  ],
  example: "<OrgSwitcher value=\"acme\" organizations={[{ id: \"acme\", name: \"Acme\", role: \"Owner\" }]} onValueChange={switchTo} onCreate={create} />",
});
