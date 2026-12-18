import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  "name": "CancellationPolicy",
  "slug": "cancellation-policy",
  "kind": "core",
  "group": "Booking",
  "summary": "The refund ladder: what comes back if you cancel before each date, with a Today marker on the tier that applies now.",
  "use": [
    "Listing pages, checkout, booking detail",
    "Event tickets, airline fares, SaaS refund windows"
  ],
  "avoid": [
    "A one-line policy: plain text is enough"
  ],
  "parts": [
    {
      "name": "CancellationPolicy",
      "slot": "cancellation-policy",
      "description": "Container query root."
    },
    {
      "name": "—",
      "slot": "cancellation-policy-tier",
      "description": "One tier; data-refund=full|partial|none, data-state=past|current|upcoming."
    },
    {
      "name": "—",
      "slot": "cancellation-policy-today",
      "description": "The today marker."
    }
  ],
  "variants": [
    {
      "name": "orientation",
      "values": [
        "auto",
        "horizontal",
        "vertical"
      ],
      "default": "auto"
    }
  ],
  "props": [
    {
      "name": "tiers",
      "type": "RefundTier[]",
      "description": "{ until, refund (0–1), label?, description? }."
    },
    {
      "name": "checkIn",
      "type": "Date",
      "description": "End of the ladder."
    },
    {
      "name": "total / currency",
      "type": "number / string",
      "description": "Show amounts back."
    },
    {
      "name": "now",
      "type": "Date",
      "default": "device clock",
      "description": "Today."
    },
    {
      "name": "orientation",
      "type": "\"auto\" | \"horizontal\" | \"vertical\"",
      "default": "\"auto\"",
      "description": "Horizontal from 36rem."
    }
  ],
  "states": [
    "data-refund",
    "data-state"
  ],
  "tokens": [
    "foreground",
    "background",
    "card",
    "muted-foreground"
  ],
  "motion": [
    "snap-in"
  ],
  "accessibility": {
    "role": "list",
    "keyboard": [],
    "notes": [
      "Ordered list; the tier that applies now has aria-current=\"step\" and a Today label.",
      "Passed tiers keep full-contrast text, struck through with a Passed label; only the decorative track fades.",
      "Partial refunds are striped, not only lighter.",
      "Refund shares are held to 0–100%; tiers with an invalid date or share are dropped, and an invalid check-in renders nothing. A non-finite total hides the amounts."
    ]
  },
  "registryDependencies": [
    "locale-provider"
  ],
  "dependencies": [],
  "example": "<CancellationPolicy checkIn={checkIn} total={812} tiers={[{ until: twoWeeksBefore, refund: 1 }, { until: twoDaysBefore, refund: 0.5 }]} />"
});
