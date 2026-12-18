import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  "name": "BookingWidget",
  "slug": "booking-widget",
  "kind": "core",
  "group": "Booking",
  "summary": "The sticky reserve card on a listing: price per night, dates and guests, the price breakdown, \"You won't be charged yet\" and one action; BookingWidgetBar for phones.",
  "use": [
    "Listing pages for stays, cars, equipment"
  ],
  "avoid": [
    "Checkout totals: use OrderSummary"
  ],
  "parts": [
    {
      "name": "BookingWidget",
      "slot": "booking-widget",
      "description": "The card; data-state=idle|ready|error."
    },
    {
      "name": "—",
      "slot": "booking-widget-fields",
      "description": "Check-in/checkout and guests triggers."
    },
    {
      "name": "—",
      "slot": "booking-widget-error",
      "description": "Unavailable or min-stay message."
    },
    {
      "name": "—",
      "slot": "booking-widget-breakdown",
      "description": "Nights × price, fees, total."
    },
    {
      "name": "BookingWidgetBar",
      "slot": "booking-widget-bar",
      "description": "Phone bottom bar."
    }
  ],
  "variants": [],
  "props": [
    {
      "name": "nightlyPrice",
      "type": "number",
      "description": "Shown price per night."
    },
    {
      "name": "compareAtPrice",
      "type": "number",
      "description": "Struck earlier price."
    },
    {
      "name": "staySubtotal",
      "type": "number",
      "description": "Sum of varying nightly prices."
    },
    {
      "name": "dates / onDatesChange",
      "type": "DateRange",
      "description": "Stay. An invalid check-in or checkout (Invalid Date, NaN) shows as not picked, never throws."
    },
    {
      "name": "getDay",
      "type": "(date) => AvailabilityDay",
      "description": "Availability for the calendar."
    },
    {
      "name": "minNights",
      "type": "number",
      "default": "1",
      "description": "Minimum stay."
    },
    {
      "name": "guests / onGuestsChange",
      "type": "GuestCounts",
      "description": "Guests."
    },
    {
      "name": "fees",
      "type": "BookingFee[]",
      "description": "{ id, label, amount, kind?: fee|tax|discount, info? }."
    },
    {
      "name": "instantBook",
      "type": "boolean",
      "default": "true",
      "description": "\"Reserve\" vs \"Request to book\"."
    },
    {
      "name": "error",
      "type": "ReactNode",
      "description": "Overrides the derived error."
    },
    {
      "name": "onReserve / pending",
      "type": "—",
      "description": "The action."
    },
    {
      "name": "sticky",
      "type": "boolean",
      "default": "true",
      "description": "Sticks while scrolling."
    },
    {
      "name": "labels",
      "type": "Partial<BookingWidgetLabels>",
      "description": "Every string, for translation: night(s), dates, guests, errors, price lines, Was. Defaults in defaultBookingWidgetLabels."
    }
  ],
  "states": [
    "data-state=idle|ready|error",
    "fee data-kind",
    "bar data-position=fixed|static"
  ],
  "tokens": [
    "card",
    "border",
    "input",
    "accent",
    "primary",
    "primary-foreground",
    "destructive",
    "muted-foreground",
    "z-header"
  ],
  "motion": [
    "enter-popover",
    "press",
    "hover"
  ],
  "accessibility": {
    "role": "region",
    "keyboard": [
      {
        "keys": "Tab",
        "action": "Dates, guests, action"
      },
      {
        "keys": "Enter / Space",
        "action": "Open the dates or guests panel"
      }
    ],
    "notes": [
      "The dates button is described by the error (a role=alert line) and carries data-invalid; a button can't take aria-invalid.",
      "With no dates, the action opens the calendar instead of failing.",
      "Prices use Intl currency formatting from the locale.",
      "A reversed range (checkout on or before check-in) reads as no dates: no total and no Reserve. A non-finite price or fee is never printed (no NaN)."
    ]
  },
  "registryDependencies": [
    "availability-calendar",
    "guest-picker",
    "button",
    "popover",
    "locale-provider"
  ],
  "dependencies": [],
  "example": "<BookingWidget nightlyPrice={132} currency=\"EUR\" dates={stay} onDatesChange={setStay} fees={fees} onReserve={reserve} />"
});
