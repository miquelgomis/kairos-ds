import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  "name": "ProcessTracker",
  "slug": "process-tracker",
  "kind": "core",
  "group": "Booking",
  "summary": "Where a multi-stage process stands: done, current and upcoming stages, exceptions in words, an honest ETA and the event history.",
  "use": [
    "Applications in review (KYC, visa, loans), repairs, returns and refunds, food orders",
    "Any flow with stages that will happen, not only a log of what did"
  ],
  "avoid": [
    "A log of past events only: use Timeline",
    "Parcel delivery with stops and courier: use OrderTracker (same engine)",
    "Steps a person completes in a form: use Stepper"
  ],
  "parts": [
    {
      "name": "ProcessTracker",
      "slot": "process-tracker",
      "description": "Root section; context for the parts. Without children the variant picks a layout."
    },
    {
      "name": "ProcessTrackerStatus",
      "slot": "process-tracker-status",
      "description": "The headline sentence, display type."
    },
    {
      "name": "ProcessTrackerEta",
      "slot": "process-tracker-eta",
      "description": "Arrival window, Estimated or Confirmed, last update."
    },
    {
      "name": "ProcessTrackerStages",
      "slot": "process-tracker-stages",
      "description": "Ordered list of stages; horizontal from 36rem container width."
    },
    {
      "name": "—",
      "slot": "process-tracker-stage",
      "description": "One stage; data-status done|current|upcoming|skipped, data-exception."
    },
    {
      "name": "—",
      "slot": "process-tracker-marker",
      "description": "The stage dot; check when done, exception icon when in trouble."
    },
    {
      "name": "—",
      "slot": "process-tracker-connector",
      "description": "Line between stages; hazard stripes after a stage in trouble."
    },
    {
      "name": "ProcessTrackerException",
      "slot": "process-tracker-exception",
      "description": "Problem, cause and the one action."
    },
    {
      "name": "ProcessTrackerHistory",
      "slot": "process-tracker-history",
      "description": "Event log, newest first, grouped by day, collapsed to the latest few."
    },
    {
      "name": "—",
      "slot": "process-tracker-event",
      "description": "One event row."
    },
    {
      "name": "ProcessTrackerCompact",
      "slot": "process-tracker-compact",
      "description": "One row: status, segmented bar, ETA. Link or button with href / onOpen."
    },
    {
      "name": "ProcessTrackerBar",
      "slot": "process-tracker-bar",
      "description": "Thin segmented bar, decorative."
    },
    {
      "name": "ProcessTrackerActions",
      "slot": "process-tracker-actions",
      "description": "Row of buttons."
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
      "description": "{ id, label, status?, at?, detail?, icon? }. Presets: parcelStages, foodStages, reviewStages, repairStages, returnStages."
    },
    {
      "name": "current",
      "type": "string",
      "description": "Id of the stage in progress; earlier stages read as done."
    },
    {
      "name": "complete",
      "type": "boolean",
      "default": "false",
      "description": "Every stage finished; the final marker takes the highlight."
    },
    {
      "name": "exception",
      "type": "TrackerException",
      "description": "{ kind, title?, message?, at?, action? }. Kinds: delayed, failed_attempt, address_issue, held_customs, returned, lost, cancelled, action_needed, rejected, on_hold."
    },
    {
      "name": "eta",
      "type": "TrackerEta",
      "description": "{ from, to?, confidence?: \"estimated\" | \"confirmed\", updatedAt?, countdown? }. countdown shows minutes and never counts below zero."
    },
    {
      "name": "events",
      "type": "TrackerEvent[]",
      "description": "{ at, text, location?, source? } for the history."
    },
    {
      "name": "live",
      "type": "boolean",
      "default": "false",
      "description": "Following in real time: the current marker breathes and stage or ETA changes are announced once."
    },
    {
      "name": "variant",
      "type": "\"compact\" | \"card\" | \"page\"",
      "default": "\"card\"",
      "description": "Default layout when there are no children."
    },
    {
      "name": "headline",
      "type": "ReactNode",
      "description": "The sentence that matters. Default: the exception or current stage."
    },
    {
      "name": "labels",
      "type": "Partial<ProcessTrackerLabels>",
      "description": "Every word, for translation."
    },
    {
      "name": "locale",
      "type": "string",
      "default": "LocaleProvider",
      "description": "Dates and times."
    }
  ],
  "states": [
    "data-status=active|exception|complete",
    "data-variant",
    "data-live",
    "stage data-status=done|current|upcoming|skipped",
    "data-exception",
    "eta data-confidence"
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
    "destructive-foreground",
    "background"
  ],
  "motion": [
    "snap-in",
    "ping (live current marker, motion-safe)",
    "hover"
  ],
  "accessibility": {
    "keyboard": [
      {
        "keys": "Tab",
        "action": "Reach the exception action, history toggle and compact link"
      }
    ],
    "notes": [
      "Stages are an ordered list; the current one has aria-current=\"step\" and every stage states its status in text (\"Done, Mon 12 May 09:12\").",
      "Exceptions show an icon and hazard stripes, never colour alone.",
      "Live mode announces only stage, exception or ETA changes through the shared polite region, never position ticks.",
      "Times say Estimated unless the ETA is confirmed; relative times render after mount to avoid hydration mismatch.",
      "Only the final completed stage spends the highlight colour.",
      "An unknown current marks no stage as current, and with nothing done there is no headline (never the first stage as the status)."
    ]
  },
  "registryDependencies": [
    "utils",
    "icons",
    "button",
    "locale-provider",
    "relative-time"
  ],
  "dependencies": [],
  "example": "<ProcessTracker\n  stages={returnStages}\n  current=\"in_transit\"\n  eta={{ from: new Date(2026, 4, 14), confidence: \"estimated\" }}\n/>"
});
