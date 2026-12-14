import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  "name": "SearchBarBooking",
  "slug": "search-bar-booking",
  "kind": "core",
  "group": "Booking",
  "summary": "The \"Where · When · Who\" search: segments open a destination combobox, a two-month range with flexible dates and the guest counters; a summary pill when collapsed and a full-screen sheet on phones.",
  "use": [
    "Stays, rentals, restaurants, events and travel search",
    "The hero of a marketplace home"
  ],
  "avoid": [
    "A single text query: use SearchInput"
  ],
  "parts": [
    {
      "name": "SearchBarBooking",
      "slot": "search-bar-booking",
      "description": "Root; data-state=expanded|collapsed."
    },
    {
      "name": "—",
      "slot": "search-bar-booking-bar",
      "description": "Wide pill with segments (md and up)."
    },
    {
      "name": "—",
      "slot": "search-bar-booking-segment",
      "description": "Where / When / Who trigger."
    },
    {
      "name": "—",
      "slot": "search-bar-booking-summary",
      "description": "Collapsed pill."
    },
    {
      "name": "—",
      "slot": "search-bar-booking-pill",
      "description": "Phone pill opening the sheet."
    },
    {
      "name": "—",
      "slot": "search-bar-booking-section",
      "description": "Sheet section per segment."
    },
    {
      "name": "—",
      "slot": "search-bar-booking-dates",
      "description": "Calendar and flexibility chips."
    }
  ],
  "variants": [],
  "props": [
    {
      "name": "value / defaultValue / onValueChange",
      "type": "BookingSearchValue",
      "description": "{ destination?, dates?, flexibility?, guests }."
    },
    {
      "name": "onSearch",
      "type": "(value) => void",
      "description": "Search pressed."
    },
    {
      "name": "destinations",
      "type": "DestinationOption[]",
      "description": "{ id, label, description?, icon?, group?: recent | suggested }."
    },
    {
      "name": "onDestinationQueryChange",
      "type": "(q) => void",
      "description": "Async places; turns off local filtering."
    },
    {
      "name": "collapsed / onCollapsedChange",
      "type": "boolean",
      "description": "Summary pill state."
    },
    {
      "name": "flexibilityOptions",
      "type": "number[]",
      "default": "[0, 1, 2, 3, 7]",
      "description": "± days chips."
    },
    {
      "name": "guestPickerProps",
      "type": "GuestPickerProps",
      "description": "maxGuests, icons…"
    },
    {
      "name": "searchIcon",
      "type": "ReactNode",
      "description": "Any icon."
    },
    {
      "name": "labels",
      "type": "Partial<SearchBarBookingLabels>",
      "description": "All wording."
    }
  ],
  "states": [
    "data-state=expanded|collapsed",
    "segment data-state=open|closed",
    "flex chip aria-pressed"
  ],
  "tokens": [
    "card",
    "border",
    "raised",
    "accent",
    "primary",
    "primary-foreground",
    "highlight",
    "highlight-foreground",
    "muted-foreground"
  ],
  "motion": [
    "enter-popover",
    "press",
    "hover"
  ],
  "accessibility": {
    "role": "search",
    "keyboard": [
      {
        "keys": "Tab",
        "action": "Move between segments and Search"
      },
      {
        "keys": "Enter / Space",
        "action": "Open a segment panel"
      },
      {
        "keys": "Arrow keys",
        "action": "Move in the destination list and calendar"
      },
      {
        "keys": "Escape",
        "action": "Close the panel"
      }
    ],
    "notes": [
      "Wide layout is a search landmark; each segment is a popover trigger whose name includes its current value.",
      "Picking a destination moves on to dates, as people expect.",
      "Phones get one pill that opens a full-height sheet with focus trapped."
    ]
  },
  "registryDependencies": [
    "button",
    "calendar",
    "command",
    "guest-picker",
    "popover",
    "sheet",
    "locale-provider"
  ],
  "dependencies": [
    "cmdk"
  ],
  "example": "<SearchBarBooking destinations={places} onSearch={(v) => router.push(toQuery(v))} />"
});
