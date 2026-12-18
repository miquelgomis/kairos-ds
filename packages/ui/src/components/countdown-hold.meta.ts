import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  "name": "CountdownHold",
  "slug": "countdown-hold",
  "kind": "core",
  "group": "Booking",
  "summary": "A reservation hold timer, \"We'll hold this price for 09:52\", that warns once when time runs low and says what happened when it ends.",
  "use": [
    "Checkout and payment-pending states for tickets, flights, stays"
  ],
  "avoid": [
    "Order cut-off times: use DeliveryEstimate",
    "Fake urgency: never"
  ],
  "parts": [
    {
      "name": "CountdownHold",
      "slot": "countdown-hold",
      "description": "Banner or inline chip; data-state=holding|warning|expired."
    }
  ],
  "variants": [
    {
      "name": "variant",
      "values": [
        "banner",
        "inline"
      ],
      "default": "banner"
    }
  ],
  "props": [
    {
      "name": "expiresAt",
      "type": "Date",
      "description": "Hold end."
    },
    {
      "name": "onExpire",
      "type": "() => void",
      "description": "Called once."
    },
    {
      "name": "warnAt",
      "type": "number",
      "default": "120",
      "description": "Seconds left when it turns to a warning."
    },
    {
      "name": "action",
      "type": "{ label, onSelect }",
      "description": "After expiry (\"Check price again\")."
    },
    {
      "name": "expiredContent",
      "type": "ReactNode",
      "description": "Replace the message."
    },
    {
      "name": "variant",
      "type": "\"banner\" | \"inline\"",
      "default": "\"banner\"",
      "description": "Shape."
    },
    {
      "name": "icon",
      "type": "ReactNode",
      "description": "Any icon."
    }
  ],
  "states": [
    "data-state=holding|warning|expired",
    "data-variant"
  ],
  "tokens": [
    "raised",
    "border",
    "card",
    "warning",
    "warning-foreground",
    "muted-foreground"
  ],
  "motion": [
    "hover"
  ],
  "accessibility": {
    "role": "timer",
    "keyboard": [
      {
        "keys": "Tab",
        "action": "Reach the action after expiry"
      }
    ],
    "notes": [
      "The clock is role=timer (not a live region); it is announced only at the warning threshold and at expiry.",
      "Renders --:-- until mounted so server and client agree.",
      "An invalid expiresAt renders nothing and never calls onExpire."
    ]
  },
  "registryDependencies": [
    "button",
    "icons"
  ],
  "dependencies": [],
  "example": "<CountdownHold expiresAt={holdUntil} action={{ label: \"Check price again\", onSelect: refresh }} />"
});
