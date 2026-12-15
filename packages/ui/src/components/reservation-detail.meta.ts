import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  "name": "ReservationDetail",
  "slug": "reservation-detail",
  "kind": "core",
  "group": "Booking",
  "summary": "Booking detail parts: header with copyable code, itinerary, host, address that unlocks, check-in steps, sections, receipt, actions and a cancel dialog with the refund shown first.",
  "use": [
    "Trip and booking detail pages, tickets, appointments"
  ],
  "avoid": [
    "The list row: use ReservationCard"
  ],
  "parts": [
    {
      "name": "ReservationDetail",
      "slot": "reservation-detail",
      "description": "Stack."
    },
    {
      "name": "ReservationDetailHeader",
      "slot": "reservation-detail-header",
      "description": "Title, status, code copy."
    },
    {
      "name": "ReservationDetailItinerary",
      "slot": "reservation-detail-itinerary",
      "description": "Check-in / checkout."
    },
    {
      "name": "ReservationDetailHost",
      "slot": "reservation-detail-host",
      "description": "Person and actions."
    },
    {
      "name": "ReservationDetailSection",
      "slot": "reservation-detail-section",
      "description": "Titled block, accepts an icon."
    },
    {
      "name": "ReservationDetailAddress",
      "slot": "reservation-detail-address",
      "description": "Address or unlock note, map, maps link."
    },
    {
      "name": "ReservationDetailInstructions",
      "slot": "reservation-detail-instructions",
      "description": "Numbered check-in steps."
    },
    {
      "name": "ReservationDetailReceipt",
      "slot": "reservation-detail-receipt",
      "description": "Paid lines and total."
    },
    {
      "name": "ReservationDetailActions",
      "slot": "reservation-detail-actions",
      "description": "Buttons."
    },
    {
      "name": "ReservationCancelDialog",
      "slot": "reservation-cancel-dialog",
      "description": "Cancel with refund preview."
    }
  ],
  "variants": [],
  "props": [
    { "name": "ReservationDetailHeader.headingAs", "type": "\"h1\" | \"h2\" | \"h3\" | \"h4\" | \"h5\" | \"h6\"", "default": "\"h1\"", "description": "Element for the title. Default \"h1\"; \"h2\" under another h1." },
    {
      "name": "code",
      "type": "string",
      "description": "Copyable code."
    },
    {
      "name": "revealed",
      "type": "boolean",
      "default": "true",
      "description": "Address visibility."
    },
    {
      "name": "steps",
      "type": "CheckInStep[]",
      "description": "Check-in steps."
    },
    {
      "name": "lines",
      "type": "ReceiptLine[]",
      "description": "Receipt."
    },
    {
      "name": "total / refund / onConfirm",
      "type": "—",
      "description": "Cancel dialog."
    },
    {
      "name": "labels",
      "type": "per part",
      "description": "Every part with words takes labels for translation: Header { code, copy, copied }, Itinerary { checkIn, checkOut, after, before }, Address { openInMaps, hidden }, Receipt { total, receipt }, CancelDialog Partial<ReservationCancelDialogLabels> (defaults in defaultReservationCancelDialogLabels)."
    }
  ],
  "states": [
    "address data-state=revealed|hidden",
    "receipt line data-kind"
  ],
  "tokens": [
    "card",
    "border",
    "raised",
    "highlight",
    "highlight-foreground",
    "foreground",
    "muted-foreground",
    "destructive"
  ],
  "motion": [
    "snap-in",
    "enter-overlay",
    "press"
  ],
  "accessibility": {
    "keyboard": [
      {
        "keys": "Tab",
        "action": "Copy, actions, links"
      },
      {
        "keys": "Escape",
        "action": "Close the cancel dialog"
      }
    ],
    "notes": [
      "The copy button is named and announces \"Copied\".",
      "The cancel dialog states the refund before the decision; the confirm button says the amount."
    ]
  },
  "registryDependencies": [
    "avatar",
    "badge",
    "button",
    "dialog",
    "reservation-card",
    "locale-provider",
    "icons"
  ],
  "dependencies": [],
  "example": "<ReservationDetail>\n  <ReservationDetailHeader title=\"Your stay at Casa Azul\" status=\"upcoming\" code=\"HMX4RT2Q9P\" />\n  <ReservationDetailItinerary checkIn={a} checkOut={b} />\n</ReservationDetail>"
});
