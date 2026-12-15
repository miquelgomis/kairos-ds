import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  "name": "ComparisonTable",
  "slug": "comparison-table",
  "kind": "core",
  "group": "Data display",
  "summary": "A feature × item matrix (plans, models, eval runs) with a sticky header and feature column, one highlighted column, sections, hints, and a one-or-two-column picker on narrow screens.",
  "use": [
    "Pricing plans",
    "Model or eval run comparisons",
    "Product spec sheets"
  ],
  "avoid": [
    "Sortable data with many rows: use DataTable"
  ],
  "parts": [
    {
      "name": "ComparisonTable",
      "slot": "comparison-table",
      "description": "Root; data-layout=full|compact."
    },
    {
      "name": "(picker)",
      "slot": "comparison-table-picker",
      "description": "Item select(s) in compact mode."
    },
    {
      "name": "(viewport)",
      "slot": "comparison-table-viewport",
      "description": "Scroll area."
    },
    {
      "name": "(section)",
      "slot": "comparison-table-section",
      "description": "tbody with an optional title row."
    }
  ],
  "variants": [],
  "props": [
    {
      "name": "items",
      "type": "ComparisonItem[]",
      "description": "{ id, name, description, badge, action }."
    },
    {
      "name": "features / sections",
      "type": "ComparisonFeature[] / ComparisonSection[]",
      "description": "{ id, name, hint, values: { [itemId]: boolean | string | number | ReactElement } }."
    },
    {
      "name": "highlight",
      "type": "string",
      "description": "Item id to emphasise."
    },
    {
      "name": "caption / showCaption",
      "type": "ReactNode / boolean",
      "description": "Name; hidden visually by default."
    },
    {
      "name": "featureWidth",
      "type": "string",
      "description": "default \"14rem\"."
    },
    {
      "name": "compactBelow / compactColumns",
      "type": "number / 1 | 2",
      "description": "default 640 / 1."
    },
    {
      "name": "labels",
      "type": "Partial<ComparisonTableLabels>",
      "description": "Every string, for translation: Included / Not included, the compact picker captions, (recommended) and the hint button name. Defaults in defaultComparisonTableLabels."
    }
  ],
  "states": [
    "data-layout=full|compact",
    "data-highlighted (item header)"
  ],
  "tokens": [
    "background",
    "foreground",
    "raised",
    "muted-foreground",
    "border",
    "ring",
    "primary",
    "moment-muted",
    "text-body-sm",
    "text-caption",
    "text-heading-sm"
  ],
  "motion": [],
  "accessibility": {
    "role": "table",
    "keyboard": [
      {
        "keys": "Tab",
        "action": "Moves through hint buttons, actions and the compact picker"
      }
    ],
    "notes": [
      "Included / not included are icons with sr-only text.",
      "Feature names are row headers (th scope=row) and items are column headers, so screen readers read \"Feature, Plan, value\"."
    ]
  },
  "registryDependencies": [
    "utils",
    "icons",
    "tooltip"
  ],
  "dependencies": [],
  "example": "<ComparisonTable caption=\"Plans\" highlight=\"pro\" items={[{ id: \"free\", name: \"Free\" }, { id: \"pro\", name: \"Pro\", badge: \"Recommended\" }]} features={[{ id: \"seats\", name: \"Seats\", values: { free: \"1\", pro: \"10\" } }, { id: \"sso\", name: \"SSO\", values: { free: false, pro: true } }]} />"
});
