import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  "name": "MapPricePins",
  "slug": "map-price-pins",
  "kind": "core",
  "group": "Booking",
  "summary": "Results on a map as price pills with selected, hovered, visited and saved states, clusters, a card for the selected place and \"Search as I move the map\"; the engine plugs in through an adapter, with a dependency-free SchematicMap.",
  "use": [
    "Search results with a map (stays, flats, stores)",
    "Any map whose markers are React elements"
  ],
  "avoid": [
    "One location: use LocationMap"
  ],
  "parts": [
    {
      "name": "MapPricePins",
      "slot": "map-price-pins",
      "description": "Root."
    },
    {
      "name": "—",
      "slot": "map-price-pin",
      "description": "Price pill; data-state=idle|active|selected|visited, data-favourite."
    },
    {
      "name": "—",
      "slot": "map-price-cluster",
      "description": "Count bubble that zooms in."
    },
    {
      "name": "—",
      "slot": "map-price-card",
      "description": "Selected card overlay."
    },
    {
      "name": "SchematicMap",
      "slot": "schematic-map",
      "description": "Built-in drawn map adapter."
    },
    {
      "name": "—",
      "slot": "map-marker",
      "description": "Positioned marker wrapper."
    },
    {
      "name": "MapListToggle",
      "slot": "map-list-toggle",
      "description": "Phone Show map / Show list pill."
    }
  ],
  "variants": [],
  "props": [
    {
      "name": "items",
      "type": "MapPriceItem[]",
      "description": "{ id, position: { lat, lng }, price, name, favourite?, visited? }."
    },
    {
      "name": "selectedId / onSelectedChange",
      "type": "string | null",
      "description": "Open card."
    },
    {
      "name": "activeId / onActiveChange",
      "type": "string | null",
      "description": "Hover sync with the list."
    },
    {
      "name": "renderCard",
      "type": "(item) => ReactNode",
      "description": "Card for the selected pin."
    },
    {
      "name": "cluster",
      "type": "boolean",
      "default": "true",
      "description": "Merge close pins."
    },
    {
      "name": "searchAsMove / onSearchAsMoveChange",
      "type": "boolean",
      "description": "Toggle on the map."
    },
    {
      "name": "onBoundsChange",
      "type": "(bounds) => void",
      "description": "After pan or zoom."
    },
    {
      "name": "adapter",
      "type": "MapAdapter",
      "default": "SchematicMap",
      "description": "Map engine. Write one for MapLibre (Marker with element + portal) or Google Maps (AdvancedMarkerElement with content); it receives markers, bounds, circle, onBoundsChange, label, children."
    }
  ],
  "states": [
    "pin data-state",
    "data-favourite"
  ],
  "tokens": [
    "card",
    "border",
    "raised",
    "foreground",
    "background",
    "highlight",
    "highlight-foreground",
    "ink",
    "ink-foreground",
    "success",
    "info"
  ],
  "motion": [
    "press",
    "hover",
    "snap-in"
  ],
  "accessibility": {
    "role": "region",
    "keyboard": [
      {
        "keys": "Tab",
        "action": "Pins, zoom buttons, toggle"
      },
      {
        "keys": "Arrow keys",
        "action": "Pan the schematic map when focused"
      },
      {
        "keys": "+ / -",
        "action": "Zoom the schematic map"
      },
      {
        "keys": "Enter / Space",
        "action": "Select a pin or expand a cluster"
      }
    ],
    "notes": [
      "Pins are toggle buttons named with place and price (and saved state).",
      "The map is a region with roledescription \"map\" and a keyboard hint.",
      "Selected uses the highlight (a selected item); hover sync uses ink."
    ]
  },
  "registryDependencies": [
    "locale-provider",
    "icons"
  ],
  "dependencies": [],
  "example": "<MapPricePins items={results} selectedId={id} onSelectedChange={setId} renderCard={(r) => <MiniCard r={r} />} />"
});
