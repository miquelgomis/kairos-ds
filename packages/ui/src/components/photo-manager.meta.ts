import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  "name": "PhotoManager",
  "slug": "photo-manager",
  "kind": "core",
  "group": "Booking",
  "summary": "Photos grouped by room: reorder by drag or keyboard, choose the cover, caption, move between rooms, rotate, upload with progress and quality warnings.",
  "use": [
    "Listing photo tours, real-estate CMSs, marketplace item photos"
  ],
  "avoid": [
    "A single image field: use ImageUpload"
  ],
  "parts": [
    {
      "name": "PhotoManager",
      "slot": "photo-manager",
      "description": "Root."
    },
    {
      "name": "—",
      "slot": "photo-manager-group",
      "description": "A room section."
    },
    {
      "name": "—",
      "slot": "sortable-grid-item",
      "description": "A photo tile; data-cover, data-state=ready|uploading|warning|error."
    },
    {
      "name": "—",
      "slot": "photo-manager-upload",
      "description": "Add photos drop zone."
    }
  ],
  "variants": [],
  "props": [
    {
      "name": "groups / onGroupsChange",
      "type": "PhotoGroup[]",
      "description": "{ id, title, photos: ManagedPhoto[] }."
    },
    {
      "name": "onUpload",
      "type": "(files, groupId) => void",
      "description": "Files picked or dropped."
    },
    {
      "name": "coverId / onCoverChange",
      "type": "string",
      "description": "Cover photo."
    },
    {
      "name": "minWidth",
      "type": "number",
      "default": "1024",
      "description": "Low-resolution warning threshold."
    },
    {
      "name": "accept",
      "type": "string",
      "default": "\"image/*\"",
      "description": "File types."
    }
  ],
  "states": [
    "data-cover",
    "data-state=ready|uploading|warning|error",
    "upload data-state=idle|over"
  ],
  "tokens": [
    "card",
    "raised",
    "border",
    "input",
    "foreground",
    "warning",
    "warning-foreground",
    "destructive",
    "accent"
  ],
  "motion": [
    "layout",
    "press",
    "hover"
  ],
  "accessibility": {
    "keyboard": [
      {
        "keys": "Space / Enter",
        "action": "Lift a photo, then arrows move it, Space drops, Escape cancels"
      },
      {
        "keys": "Tab",
        "action": "Options menu and caption field per photo"
      }
    ],
    "notes": [
      "Reorder uses SortableGrid: keyboard and pointer, with spoken positions.",
      "Moving between rooms is a menu action, so it works without dragging.",
      "Upload progress is a named progressbar; warnings are text plus icon."
    ]
  },
  "registryDependencies": [
    "sortable-grid",
    "dropdown-menu",
    "icons"
  ],
  "dependencies": [
    "@dnd-kit/core",
    "@dnd-kit/sortable"
  ],
  "example": "<PhotoManager groups={groups} onGroupsChange={setGroups} onUpload={upload} />"
});
