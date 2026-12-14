import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  "name": "GuestPicker",
  "slug": "guest-picker",
  "kind": "core",
  "group": "Booking",
  "summary": "Counters for adults, children, infants and pets with host rules: a guest maximum, no children without an adult, pets only where allowed, children's ages.",
  "use": [
    "Stay, hotel and rental search",
    "Restaurant party size and event tickets (pick categories)"
  ],
  "avoid": [
    "A single number: use NumberField or QuantityInput"
  ],
  "parts": [
    {
      "name": "GuestPicker",
      "slot": "guest-picker",
      "description": "The rows."
    },
    {
      "name": "—",
      "slot": "guest-picker-row",
      "description": "One category; data-category."
    },
    {
      "name": "GuestStepper",
      "slot": "guest-stepper",
      "description": "Round − and + around a count."
    },
    {
      "name": "—",
      "slot": "guest-picker-ages",
      "description": "Children's ages selects."
    },
    {
      "name": "—",
      "slot": "guest-picker-limit",
      "description": "Maximum reached note."
    }
  ],
  "variants": [],
  "props": [
    {
      "name": "value / defaultValue / onValueChange",
      "type": "GuestCounts",
      "description": "{ adults, children, infants, pets }. Default 1 adult."
    },
    {
      "name": "maxGuests",
      "type": "number",
      "default": "16",
      "description": "Adults plus children."
    },
    {
      "name": "maxInfants",
      "type": "number",
      "default": "5",
      "description": "Infants limit."
    },
    {
      "name": "maxPets",
      "type": "number",
      "default": "5",
      "description": "0 says pets aren't allowed."
    },
    {
      "name": "categories",
      "type": "GuestCategory[]",
      "default": "all",
      "description": "Rows to show."
    },
    {
      "name": "childAges / onChildAgesChange",
      "type": "(number | undefined)[]",
      "description": "Ask each child's age."
    },
    {
      "name": "icons",
      "type": "Partial<Record<GuestCategory, ReactNode>>",
      "description": "Icons per row from any set."
    },
    {
      "name": "labels",
      "type": "Partial<GuestPickerLabels>",
      "description": "All wording."
    }
  ],
  "states": [
    "guest-stepper data-state=min|between|max"
  ],
  "tokens": [
    "foreground",
    "muted-foreground",
    "card",
    "border",
    "raised",
    "input",
    "accent",
    "destructive"
  ],
  "motion": [
    "press",
    "hover"
  ],
  "accessibility": {
    "role": "group",
    "keyboard": [
      {
        "keys": "Tab",
        "action": "Move between − and + buttons"
      },
      {
        "keys": "Enter / Space",
        "action": "Change the count"
      }
    ],
    "notes": [
      "Each row is a group named by its category; the count is an output that is announced as it changes.",
      "Adding a child, infant or pet with no adults adds one adult and says so.",
      "formatGuestSummary() gives \"2 guests · 1 infant · 1 pet\"."
    ]
  },
  "registryDependencies": [
    "utils",
    "icons",
    "locale-provider"
  ],
  "dependencies": [],
  "example": "const [guests, setGuests] = React.useState(emptyGuests);\n\n<GuestPicker value={guests} onValueChange={setGuests} maxGuests={6} maxPets={0} />"
});
