import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  "name": "ReservationCard",
  "slug": "reservation-card",
  "kind": "core",
  "group": "Booking",
  "summary": "One booking in a list: picture, place, dates, guests, status, code and the next action; the host version shows the guest and payout.",
  "use": [
    "Trips, bookings, appointments and ticket lists",
    "Host today and requests lists"
  ],
  "avoid": [
    "The full booking: use ReservationDetail"
  ],
  "parts": [
    {
      "name": "ReservationCard",
      "slot": "reservation-card",
      "description": "Article; data-status, data-perspective."
    },
    {
      "name": "—",
      "slot": "reservation-card-status",
      "description": "Status badge."
    },
    {
      "name": "—",
      "slot": "reservation-card-tracker",
      "description": "Compact tracker slot."
    },
    {
      "name": "—",
      "slot": "reservation-card-actions",
      "description": "Buttons."
    }
  ],
  "variants": [],
  "props": [
    {
      "name": "title / location / image",
      "type": "—",
      "description": "What and where."
    },
    {
      "name": "checkIn / checkOut",
      "type": "Date",
      "description": "Dates."
    },
    {
      "name": "status",
      "type": "upcoming | in_progress | completed | cancelled | pending | request",
      "description": "State."
    },
    {
      "name": "code",
      "type": "string",
      "description": "Confirmation code (mono)."
    },
    {
      "name": "perspective",
      "type": "\"guest\" | \"host\"",
      "default": "\"guest\"",
      "description": "Who looks."
    },
    {
      "name": "host / guest",
      "type": "{ name, avatar? }",
      "description": "The other person."
    },
    {
      "name": "amount",
      "type": "number",
      "description": "Total or payout."
    },
    {
      "name": "href",
      "type": "string",
      "description": "Stretched link."
    },
    {
      "name": "actions / tracker",
      "type": "ReactNode",
      "description": "Slots."
    },
    {
      "name": "labels",
      "type": "Partial<ReservationCardLabels>",
      "description": "Every string, for translation: statuses, Code, Dates, Guests, Hosted by, Payout, Total. Defaults in defaultReservationLabels."
    }
  ],
  "states": [
    "data-status",
    "data-perspective"
  ],
  "tokens": [
    "card",
    "border",
    "foreground",
    "muted-foreground",
    "success",
    "warning",
    "destructive",
    "highlight"
  ],
  "motion": [
    "hover",
    "press"
  ],
  "accessibility": {
    "role": "article",
    "keyboard": [
      {
        "keys": "Tab",
        "action": "Title link then actions"
      }
    ],
    "notes": [
      "Status is a text badge; the request status uses the highlight because the host must decide.",
      "Cancelled dates are struck through and stated in the badge.",
      "href and image go through sanitizeUrl / sanitizeImgElementSrc (SVG data images kept); an unsafe href renders the title as plain text."
    ]
  },
  "registryDependencies": [
    "avatar",
    "badge",
    "locale-provider"
  ],
  "dependencies": [],
  "example": "<ReservationCard title=\"Casa Azul\" checkIn={a} checkOut={b} status=\"upcoming\" code=\"HMX4RT2Q9P\" href=\"/trips/1\" />"
});
