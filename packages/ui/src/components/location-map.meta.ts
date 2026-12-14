import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  "name": "LocationMap",
  "slug": "location-map",
  "kind": "core",
  "group": "Booking",
  "summary": "Where a place is: a map with a pin, or a shaded circle when the exact spot stays private, plus nearby places and \"Open in maps\" links; same adapter as MapPricePins.",
  "use": [
    "Listing \"Where you'll be\"",
    "Event venues, store pages, booking detail"
  ],
  "avoid": [
    "Many results: use MapPricePins"
  ],
  "parts": [
    {
      "name": "LocationMap",
      "slot": "location-map",
      "description": "Root; data-approximate."
    },
    {
      "name": "—",
      "slot": "location-map-pin",
      "description": "House pin."
    }
  ],
  "variants": [],
  "props": [
    {
      "name": "position",
      "type": "LatLng",
      "description": "The place."
    },
    {
      "name": "approximate",
      "type": "boolean",
      "default": "false",
      "description": "Circle, no pin."
    },
    {
      "name": "radiusMeters",
      "type": "number",
      "default": "400",
      "description": "Circle size."
    },
    {
      "name": "title / description",
      "type": "ReactNode",
      "description": "Text."
    },
    {
      "name": "nearby",
      "type": "NearbyPlace[]",
      "description": "{ id, label, distance?, icon? }."
    },
    {
      "name": "links",
      "type": "MapLink[]",
      "description": "Open in maps."
    },
    {
      "name": "adapter",
      "type": "MapAdapter",
      "default": "SchematicMap",
      "description": "Engine."
    },
    {
      "name": "interactive",
      "type": "boolean",
      "default": "true",
      "description": "Pan and zoom."
    }
  ],
  "states": [
    "data-approximate"
  ],
  "tokens": [
    "foreground",
    "background",
    "card",
    "raised",
    "muted-foreground",
    "primary"
  ],
  "motion": [
    "hover"
  ],
  "accessibility": {
    "role": "region",
    "keyboard": [
      {
        "keys": "Tab",
        "action": "Map region, zoom, links"
      },
      {
        "keys": "Arrow keys / + -",
        "action": "Pan and zoom (schematic)"
      }
    ],
    "notes": [
      "Approximate locations say in text that the exact address is shared after booking.",
      "External links open in a new tab and carry an icon."
    ]
  },
  "registryDependencies": [
    "map-price-pins",
    "icons"
  ],
  "dependencies": [],
  "example": "<LocationMap position={{ lat: 39.766, lng: 2.715 }} approximate title=\"Sóller, Mallorca\" />"
});
