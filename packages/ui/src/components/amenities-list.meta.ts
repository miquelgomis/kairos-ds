import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  "name": "AmenitiesList",
  "slug": "amenities-list",
  "kind": "core",
  "group": "Booking",
  "summary": "What a place offers with icons: the first ten, then all grouped in a dialog, missing essentials struck through; plus AmenitiesPicker, grouped toggle tiles with search for hosts.",
  "use": [
    "Listing pages",
    "Host listing editors (picker)",
    "Cars, gyms, coworking features"
  ],
  "avoid": [
    "Feature comparison across plans: use ComparisonTable"
  ],
  "parts": [
    {
      "name": "AmenitiesList",
      "slot": "amenities-list",
      "description": "Root."
    },
    {
      "name": "—",
      "slot": "amenity",
      "description": "One amenity; data-state=available|unavailable."
    },
    {
      "name": "—",
      "slot": "amenity-icon",
      "description": "Icon host, any icon source."
    },
    {
      "name": "—",
      "slot": "amenities-group",
      "description": "Group in the dialog."
    },
    {
      "name": "AmenitiesPicker",
      "slot": "amenities-picker",
      "description": "Host picker of checkbox tiles."
    }
  ],
  "variants": [],
  "props": [
    {
      "name": "amenities",
      "type": "Amenity[]",
      "description": "{ id, label, icon?, group?, available?, description? }."
    },
    {
      "name": "limit",
      "type": "number",
      "default": "10",
      "description": "Shown before Show all."
    },
    {
      "name": "columns",
      "type": "1 | 2",
      "default": "2",
      "description": "Columns."
    },
    {
      "name": "value / onValueChange",
      "type": "string[]",
      "description": "Picker selection."
    },
    {
      "name": "searchable",
      "type": "boolean",
      "default": "> 12 items",
      "description": "Picker search."
    }
  ],
  "states": [
    "data-state=available|unavailable",
    "tile data-state=checked|unchecked"
  ],
  "tokens": [
    "foreground",
    "muted-foreground",
    "border",
    "input",
    "raised",
    "accent"
  ],
  "motion": [
    "press",
    "hover",
    "enter-overlay"
  ],
  "accessibility": {
    "keyboard": [
      {
        "keys": "Tab",
        "action": "Show all button, picker tiles"
      },
      {
        "keys": "Enter / Space",
        "action": "Open the dialog, toggle a tile"
      },
      {
        "keys": "Escape",
        "action": "Close the dialog"
      }
    ],
    "notes": [
      "Unavailable amenities are struck through, crossed on the icon and say \"Not available\" to screen readers.",
      "Picker tiles are role=checkbox with aria-checked; the count is a polite live text."
    ]
  },
  "registryDependencies": [
    "dialog",
    "button",
    "icons"
  ],
  "dependencies": [],
  "example": "<AmenitiesList amenities={[{ id: \"wifi\", label: \"Fast wifi\", icon: <Wifi /> }, { id: \"co\", label: \"Carbon monoxide alarm\", available: false }]} />"
});
