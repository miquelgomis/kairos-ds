import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Account Home",
  slug: "account-home",
  kind: "core",
  group: "Account",
  summary: "The front page of a private area: greeting, the one thing that needs you, key cards and a grid of shortcut tiles.",
  use: [
    "Airbnb's Account page, Google Account home, a bank's profile landing"
  ],
  avoid: [
    "Analytics dashboards: use Stat and charts"
  ],
  parts: [
    {
      "name": "AccountHome",
      "slot": "account-home",
      "description": "Page with header and attention slot."
    },
    {
      "name": "Header",
      "slot": "account-home-header",
      "description": "Avatar, h1, subtitle."
    },
    {
      "name": "AccountHomeSection",
      "slot": "account-home-section",
      "description": "Titled group."
    },
    {
      "name": "AccountHomeGrid",
      "slot": "account-home-grid",
      "description": "Tile grid."
    },
    {
      "name": "AccountHomeTile",
      "slot": "account-home-tile",
      "description": "Whole-card link with icon, title, description."
    },
    {
      "name": "AccountHomeCard",
      "slot": "account-home-card",
      "description": "Key figure card."
    }
  ],
  variants: [],
  props: [
    { "name": "headingAs", "type": "\"h1\" | \"h2\" | \"h3\" | \"h4\" | \"h5\" | \"h6\"", "default": "\"h1\"", "description": "Element for the name. Default \"h1\"; \"h2\" when it sits under another h1." },
    {
      "name": "name / subtitle / avatar / attention",
      "type": "ReactNode",
      "description": "Header and the alert slot."
    },
    {
      "name": "AccountHomeGrid.columns",
      "type": "2 | 3 | 4",
      "description": "Columns from lg.",
      "default": "3"
    },
    {
      "name": "AccountHomeTile.icon / title / description / badge",
      "type": "ReactNode",
      "description": "Tile content; any icon source."
    },
    {
      "name": "AccountHomeTile.asChild",
      "type": "boolean",
      "description": "Use your router's Link.",
      "default": "false"
    },
    {
      "name": "AccountHomeCard.label / value / detail / action / media",
      "type": "ReactNode",
      "description": "Card content."
    }
  ],
  states: [],
  tokens: [
    "card",
    "border",
    "foreground",
    "muted-foreground",
    "highlight",
    "highlight-foreground",
    "primary",
    "ring"
  ],
  motion: [
    "hover",
    "wobble"
  ],
  accessibility: {
    "role": "list (grid)",
    "keyboard": [
      {
        "keys": "Tab",
        "action": "Moves between tiles"
      },
      {
        "keys": "Enter",
        "action": "Opens"
      }
    ],
    "notes": [
      "Tiles are single links; the whole card is the target.",
      "The name is the page's h1."
    ]
  },
  registryDependencies: [
    "utils",
    "slot"
  ],
  dependencies: [],
  example: "<AccountHome name=\"Ines\">\n  <AccountHomeGrid>\n    <AccountHomeTile href=\"/account/personal\" icon={<UserIcon />} title=\"Personal info\" description=\"Name, phone, address\" />\n  </AccountHomeGrid>\n</AccountHome>",
});
