import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  "name": "BookingCalendarTimeline",
  "slug": "booking-calendar-timeline",
  "kind": "core",
  "group": "Booking",
  "summary": "A host's multi-calendar: listings as rows, days as columns, reservations as noon-to-noon bars, blocks hatched, prices in open nights; drag or use the keyboard to move and extend.",
  "use": [
    "Host and channel-manager dashboards",
    "Rooms, cars, desks, clinic chairs"
  ],
  "avoid": [
    "One listing: use AvailabilityCalendar in host mode"
  ],
  "parts": [
    {
      "name": "BookingCalendarTimeline",
      "slot": "booking-calendar-timeline",
      "description": "Scroll container."
    },
    {
      "name": "—",
      "slot": "booking-calendar-timeline-grid",
      "description": "The grid region."
    },
    {
      "name": "—",
      "slot": "booking-calendar-timeline-day",
      "description": "Day header; aria-current=date today."
    },
    {
      "name": "—",
      "slot": "booking-calendar-timeline-listing",
      "description": "Sticky row header."
    },
    {
      "name": "—",
      "slot": "booking-calendar-timeline-cell",
      "description": "Day cell with price."
    },
    {
      "name": "—",
      "slot": "booking-calendar-timeline-bar",
      "description": "Reservation bar; data-status."
    }
  ],
  "variants": [],
  "props": [
    {
      "name": "listings",
      "type": "TimelineListing[]",
      "description": "{ id, title, image?, subtitle? }."
    },
    {
      "name": "reservations",
      "type": "TimelineReservation[]",
      "description": "{ id, listingId, guest, checkIn, checkOut, status?: confirmed|pending|checked_in|blocked }."
    },
    {
      "name": "start",
      "type": "Date",
      "description": "First day."
    },
    {
      "name": "days",
      "type": "number",
      "default": "14",
      "description": "Columns."
    },
    {
      "name": "getPrice",
      "type": "(listingId, date) => number",
      "description": "Prices in open cells."
    },
    {
      "name": "editable",
      "type": "boolean",
      "default": "false",
      "description": "Drag and keyboard changes."
    },
    {
      "name": "onReservationChange",
      "type": "(id, { checkIn, checkOut }) => void",
      "description": "After a valid move."
    },
    {
      "name": "onReservationSelect",
      "type": "(id) => void",
      "description": "Bar clicked."
    }
  ],
  "states": [
    "bar data-status",
    "bar data-state=dragging"
  ],
  "tokens": [
    "card",
    "border",
    "foreground",
    "background",
    "muted-foreground"
  ],
  "motion": [
    "press",
    "hover"
  ],
  "accessibility": {
    "role": "region",
    "keyboard": [
      {
        "keys": "Tab",
        "action": "Move between reservation bars"
      },
      {
        "keys": "Left / Right",
        "action": "Move the stay by a day (editable)"
      },
      {
        "keys": "Shift + Left / Right",
        "action": "Change the checkout (editable)"
      },
      {
        "keys": "Enter",
        "action": "Select the reservation"
      }
    ],
    "notes": [
      "Bars are buttons named with listing, guest, status, dates and nights.",
      "Moves that would overlap another stay are refused and announced.",
      "Weekend columns and today are marked; today also with aria-current."
    ]
  },
  "registryDependencies": [
    "availability-calendar",
    "avatar",
    "locale-provider"
  ],
  "dependencies": [],
  "example": "<BookingCalendarTimeline listings={listings} reservations={stays} start={monday} editable onReservationChange={save} />"
});
