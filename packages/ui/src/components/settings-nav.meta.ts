import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Settings Nav",
  slug: "settings-nav",
  kind: "core",
  group: "Account",
  summary: "The settings menu (grouped links with icons, filter, current page) and a layout that turns into list → page on phones.",
  use: [
    "The left menu of account or workspace settings"
  ],
  avoid: [
    "App-wide navigation: use Sidebar"
  ],
  parts: [
    {
      "name": "SettingsNav",
      "slot": "settings-nav",
      "description": "The nav."
    },
    {
      "name": "Group",
      "slot": "settings-nav-group",
      "description": "Labelled group."
    },
    {
      "name": "Item",
      "slot": "settings-nav-item",
      "description": "Link or button (data-state)."
    },
    {
      "name": "SettingsLayout",
      "slot": "settings-layout",
      "description": "Nav beside content; list → detail on phones."
    },
    {
      "name": "Nav column",
      "slot": "settings-layout-nav",
      "description": ""
    },
    {
      "name": "Content",
      "slot": "settings-layout-content",
      "description": ""
    }
  ],
  variants: [],
  props: [
    { name: "labels", type: "Partial<SettingsNavLabels>", description: "Every string, for translation: the nav name (aria-label wins), search box and no-match line. SettingsLayout takes Partial<SettingsLayoutLabels> for its back button (backLabel wins). Defaults in defaultSettingsNavLabels and defaultSettingsLayoutLabels." },
    { "name": "SettingsLayout.headingAs", "type": "\"h1\" | \"h2\" | \"h3\" | \"h4\" | \"h5\" | \"h6\"", "default": "\"h1\"", "description": "Element for the title. Default \"h1\"; \"h2\" under another h1." },
    {
      "name": "groups",
      "type": "{ label?, items: { id, label, href?, icon?, badge?, keywords?, tone? }[] }[]",
      "description": "Menu."
    },
    {
      "name": "value",
      "type": "string",
      "description": "Current page id."
    },
    {
      "name": "onValueChange",
      "type": "(id) => void",
      "description": "Selection."
    },
    {
      "name": "searchable",
      "type": "boolean",
      "description": "Filter box.",
      "default": "true above 8 items"
    },
    {
      "name": "renderLink",
      "type": "(props) => ReactNode",
      "description": "Your router's Link."
    },
    {
      "name": "SettingsLayout.showContent / onBack",
      "type": "boolean / () => void",
      "description": "Phone view switch."
    }
  ],
  states: [
    "data-state=\"active|inactive\"",
    "aria-current=page",
    "data-view=\"nav|content\""
  ],
  tokens: [
    "highlight",
    "highlight-foreground",
    "accent",
    "accent-foreground",
    "muted-foreground",
    "destructive",
    "input",
    "ring"
  ],
  motion: [
    "press",
    "hover"
  ],
  accessibility: {
    "role": "navigation",
    "keyboard": [
      {
        "keys": "Tab",
        "action": "Moves through items"
      },
      {
        "keys": "Enter",
        "action": "Opens a page"
      }
    ],
    "notes": [
      "The current page has aria-current=page and the pink pill."
    ]
  },
  registryDependencies: [
    "utils",
    "icons",
    "button"
  ],
  dependencies: [],
  example: "<SettingsNav value=\"security\" groups={[{ label: \"Account\", items: [{ id: \"profile\", label: \"Profile\", href: \"/settings\" }, { id: \"security\", label: \"Security\", href: \"/settings/security\" }] }]} />",
});
