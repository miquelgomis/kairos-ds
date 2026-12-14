import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  "name": "AvailabilityCalendar",
  "slug": "availability-calendar",
  "kind": "core",
  "group": "Booking",
  "summary": "A two-month calendar with the price per night, minimum stays, blocked and check-in/out-only days; guests pick a valid stay, hosts block, open and reprice nights.",
  "use": [
    "Listing date pickers and booking widgets",
    "Host calendars",
    "Fare calendars"
  ],
  "avoid": [
    "Plain date ranges without availability: use DateRangePicker",
    "Many listings at once: use BookingCalendarTimeline"
  ],
  "parts": [
    {
      "name": "AvailabilityCalendar",
      "slot": "availability-calendar",
      "description": "Root; data-mode, data-state."
    },
    {
      "name": "—",
      "slot": "availability-calendar-footer",
      "description": "Summary, message, clear or host toolbar."
    },
    {
      "name": "—",
      "slot": "availability-calendar-message",
      "description": "Minimum stay or crossing-blocked message."
    },
    {
      "name": "—",
      "slot": "availability-calendar-toolbar",
      "description": "Host: Block, Open, Set price."
    }
  ],
  "variants": [
    {
      "name": "mode",
      "values": [
        "guest",
        "host"
      ],
      "default": "guest"
    }
  ],
  "props": [
    {
      "name": "getDay",
      "type": "(date) => AvailabilityDay | undefined",
      "description": "{ price?, minNights?, status?: available|blocked|booked, checkInOnly?, checkOutOnly?, rare?, booking? }."
    },
    {
      "name": "mode",
      "type": "\"guest\" | \"host\"",
      "default": "\"guest\"",
      "description": "Pick a stay or select nights."
    },
    {
      "name": "value / defaultValue / onValueChange",
      "type": "DateRange",
      "description": "The stay; `to` is checkout."
    },
    {
      "name": "minNights / maxNights",
      "type": "number",
      "default": "1 / —",
      "description": "Defaults when a day sets none."
    },
    {
      "name": "selectedNights / onSelectedNightsChange",
      "type": "Date[]",
      "description": "Host selection."
    },
    {
      "name": "onHostAction",
      "type": "(dates, { type: block | open | price }) => void",
      "description": "Apply to the selection."
    },
    {
      "name": "showPrices",
      "type": "boolean",
      "default": "true",
      "description": "Price under each day."
    },
    {
      "name": "currency",
      "type": "string",
      "default": "LocaleProvider",
      "description": "Price currency."
    },
    {
      "name": "fromDate",
      "type": "Date",
      "default": "today",
      "description": "First bookable day."
    },
    {
      "name": "numberOfMonths",
      "type": "number",
      "default": "2",
      "description": "Months; stacked below 640px."
    }
  ],
  "states": [
    "data-mode=guest|host",
    "data-state=check-in|check-out|complete|idle|selecting",
    "day data-blocked, data-checkin-only, data-checkout-only, data-rare"
  ],
  "tokens": [
    "primary",
    "primary-foreground",
    "foreground",
    "muted-foreground",
    "accent",
    "border"
  ],
  "motion": [
    "hover"
  ],
  "accessibility": {
    "role": "grid",
    "keyboard": [
      {
        "keys": "Arrow keys",
        "action": "Move by day / week"
      },
      {
        "keys": "PageUp / PageDown",
        "action": "Previous / next month"
      },
      {
        "keys": "Enter / Space",
        "action": "Pick check-in, then checkout"
      }
    ],
    "notes": [
      "Checkout days that would break the minimum stay stay focusable; picking one explains why in the footer and through the live region.",
      "Nights after the first unavailable one are disabled while choosing checkout; that unavailable day stays available as a checkout-only day.",
      "Day names include price, unavailability and min stay, so nothing is colour or position only."
    ]
  },
  "registryDependencies": [
    "calendar",
    "button",
    "currency-input",
    "locale-provider"
  ],
  "dependencies": [
    "react-day-picker"
  ],
  "example": "<AvailabilityCalendar getDay={(d) => prices[toISODate(d)]} value={stay} onValueChange={setStay} minNights={2} currency=\"EUR\" />"
});
