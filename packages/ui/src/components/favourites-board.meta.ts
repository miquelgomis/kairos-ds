import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  "name": "FavouritesBoard",
  "slug": "favourites-board",
  "kind": "core",
  "group": "Booking",
  "summary": "Wishlists as named collections with a photo mosaic, count, create, rename, share and delete; SaveToListDialog for the heart.",
  "use": [
    "Wishlists, saved searches, boards"
  ],
  "avoid": [
    "A single save toggle: use WishlistButton"
  ],
  "parts": [
    {
      "name": "FavouritesBoard",
      "slot": "favourites-board",
      "description": "Grid."
    },
    {
      "name": "—",
      "slot": "favourites-board-list",
      "description": "A list tile."
    },
    {
      "name": "—",
      "slot": "favourites-board-create",
      "description": "Create tile."
    },
    {
      "name": "SaveToListDialog",
      "slot": "save-to-list-dialog",
      "description": "Pick lists for an item."
    }
  ],
  "variants": [],
  "props": [
    {
      "name": "lists",
      "type": "Wishlist[]",
      "description": "{ id, name, photos, count, meta?, href? }."
    },
    {
      "name": "onCreate / onRename / onDelete / onShare",
      "type": "callbacks",
      "description": "Enable each action."
    },
    {
      "name": "savedIn / onToggle",
      "type": "string[] / (id, saved) => void",
      "description": "Save dialog state."
    }
  ],
  "states": [
    "save pick aria-pressed"
  ],
  "tokens": [
    "card",
    "border",
    "input",
    "raised",
    "foreground",
    "background",
    "accent",
    "destructive"
  ],
  "motion": [
    "hover",
    "press",
    "snap-in",
    "enter-overlay"
  ],
  "accessibility": {
    "keyboard": [
      {
        "keys": "Tab",
        "action": "List links, options, create"
      },
      {
        "keys": "Enter / Space",
        "action": "Open a list or a menu"
      },
      {
        "keys": "Escape",
        "action": "Close dialogs"
      }
    ],
    "notes": [
      "Delete asks first and says what goes with it.",
      "Saving and removing are announced (\"Saved to Summer in Mallorca.\").",
      "List href and photos go through sanitizeUrl / sanitizeImgElementSrc (SVG data images kept); unsafe photos are left out of the mosaic."
    ]
  },
  "registryDependencies": [
    "button",
    "dialog",
    "dropdown-menu",
    "icons"
  ],
  "dependencies": [],
  "example": "<FavouritesBoard lists={lists} onCreate={create} onRename={rename} onDelete={remove} />"
});
