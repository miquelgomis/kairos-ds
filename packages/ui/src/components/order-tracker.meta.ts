import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  "name": "OrderTracker",
  "slug": "order-tracker",
  "kind": "core",
  "group": "Booking",
  "summary": "Order tracking: stages from ordered to delivered, the live stage, ETA, the courier's stops, exceptions, history, proof of delivery and split parcels.",
  "use": [
    "Order pages and \"Where's my order\" after checkout",
    "Order lists (compact) and account home (card)",
    "Food delivery and any last-mile tracking"
  ],
  "avoid": [
    "Pre-purchase arrival estimates: use DeliveryEstimate",
    "Non-delivery processes: use ProcessTracker presets"
  ],
  "parts": [
    {
      "name": "OrderTracker",
      "slot": "order-tracker",
      "description": "Root; ProcessTracker with parcel stages and courier data."
    },
    {
      "name": "OrderTrackerStatus",
      "slot": "order-tracker-status",
      "description": "\"Out for delivery · stop 5 of 6\"."
    },
    {
      "name": "OrderTrackerEta",
      "slot": "order-tracker-eta",
      "description": "Window, Estimated/Confirmed, updated."
    },
    {
      "name": "OrderTrackerStages",
      "slot": "order-tracker-stages",
      "description": "The stages list."
    },
    {
      "name": "OrderTrackerStops",
      "slot": "order-tracker-stops",
      "description": "\"2 stops away\" with one segment per stop; yours outlined."
    },
    {
      "name": "OrderTrackerCourier",
      "slot": "order-tracker-courier",
      "description": "Photo, name, vehicle, contact."
    },
    {
      "name": "OrderTrackerMap",
      "slot": "order-tracker-map",
      "description": "Slot for a map adapter or image."
    },
    {
      "name": "OrderTrackerException",
      "slot": "order-tracker-exception",
      "description": "Problem with its action."
    },
    {
      "name": "OrderTrackerHistory",
      "slot": "order-tracker-history",
      "description": "Carrier event log."
    },
    {
      "name": "OrderTrackerProof",
      "slot": "order-tracker-proof",
      "description": "Photo, received by, left at."
    },
    {
      "name": "OrderTrackerParcels",
      "slot": "order-tracker-parcels",
      "description": "Tabs \"Package 1 of 2\"."
    },
    {
      "name": "OrderTrackerActions",
      "slot": "order-tracker-actions",
      "description": "Change delivery, report a problem, start a return."
    },
    {
      "name": "OrderTrackerCompact",
      "slot": "order-tracker-compact",
      "description": "One-row variant for lists."
    }
  ],
  "variants": [
    {
      "name": "variant",
      "values": [
        "compact",
        "card",
        "page"
      ],
      "default": "card"
    }
  ],
  "props": [
    {
      "name": "stages",
      "type": "TrackerStage[]",
      "default": "parcelStages",
      "description": "Ordered → packed → shipped → out for delivery → delivered."
    },
    {
      "name": "current / complete / exception / eta / events / live / variant",
      "type": "—",
      "description": "Same as ProcessTracker."
    },
    {
      "name": "delivery",
      "type": "TrackerLive",
      "description": "{ stopsAway?, totalStops?, courier?: { name, avatar?, vehicle? } }. With totalStops the headline names the stop."
    },
    {
      "name": "orderLabels",
      "type": "Partial<OrderTrackerLabels>",
      "description": "Stop, courier and proof wording."
    }
  ],
  "states": [
    "data-status=active|exception|complete",
    "data-variant=compact|card|page",
    "data-live",
    "stage data-status"
  ],
  "tokens": [
    "foreground",
    "muted-foreground",
    "card",
    "border",
    "raised",
    "highlight",
    "highlight-foreground",
    "warning",
    "warning-foreground",
    "destructive",
    "background"
  ],
  "motion": [
    "snap-in",
    "ping (live, motion-safe)",
    "hover"
  ],
  "accessibility": {
    "keyboard": [
      {
        "keys": "Tab",
        "action": "Courier contact, actions, history toggle"
      },
      {
        "keys": "Arrow keys",
        "action": "Switch parcels (OrderTrackerParcels tabs)"
      }
    ],
    "notes": [
      "Builds on ProcessTracker: stages are an ordered list with aria-current=\"step\" and text states.",
      "The stops bar is decorative; the sentence above it carries the count.",
      "Live updates announce only stage and ETA changes.",
      "Delivered is the human moment: only that marker uses the highlight.",
      "An unknown current marks no stage as current and shows no status headline."
    ]
  },
  "registryDependencies": [
    "process-tracker",
    "avatar",
    "button",
    "tabs",
    "locale-provider"
  ],
  "dependencies": [],
  "example": "<OrderTracker\n  current=\"out_for_delivery\"\n  live\n  eta={{ from: today14h, to: today16h, confidence: \"confirmed\" }}\n  delivery={{ stopsAway: 1, totalStops: 6, courier: { name: \"Marta Ruiz\" } }}\n/>"
});
