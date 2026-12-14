import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Verification Badge",
  slug: "verification-badge",
  kind: "core",
  group: "Trust & control",
  summary: "A small, honest trust mark (identity, email, phone, business) that always says what it means and opens what was checked.",
  use: [
    "Profiles, listings, seller pages, reviews"
  ],
  avoid: [
    "Status of a process: use Badge or StatusGlyph"
  ],
  parts: [
    {
      "name": "VerificationBadge",
      "slot": "verification-badge",
      "description": "The mark (button when it has details)."
    },
    {
      "name": "Details",
      "slot": "verification-badge-details",
      "description": "Popover with what was checked."
    }
  ],
  variants: [
    {
      "name": "kind",
      "values": [
        "identity",
        "email",
        "phone",
        "business",
        "custom"
      ],
      "default": "identity"
    },
    {
      "name": "status",
      "values": [
        "verified",
        "pending",
        "unverified"
      ],
      "default": "verified"
    },
    {
      "name": "size",
      "values": [
        "sm",
        "md"
      ],
      "default": "md"
    }
  ],
  props: [
    {
      "name": "label",
      "type": "string",
      "description": "Override the text."
    },
    {
      "name": "icon",
      "type": "ReactNode",
      "description": "Any icon."
    },
    {
      "name": "details",
      "type": "ReactNode",
      "description": "What exactly was checked."
    },
    {
      "name": "verifiedAt",
      "type": "Date",
      "description": "When."
    }
  ],
  states: [
    "data-kind",
    "data-status"
  ],
  tokens: [
    "card",
    "border",
    "foreground",
    "muted-foreground",
    "success"
  ],
  motion: [
    "press",
    "enter-popover"
  ],
  accessibility: {
    "role": "button (with details)",
    "keyboard": [
      {
        "keys": "Enter / Space",
        "action": "Opens the details"
      },
      {
        "keys": "Escape",
        "action": "Closes them"
      }
    ],
    "notes": [
      "Always a word, never colour alone.",
      "Pending and unverified use dashed outlines, not just grey."
    ]
  },
  registryDependencies: [
    "utils",
    "icons",
    "format",
    "locale-provider",
    "popover"
  ],
  dependencies: [],
  example: "<VerificationBadge kind=\"identity\" details=\"Government ID and a selfie, matched by Veriff.\" verifiedAt={new Date(2025, 3, 2)} />",
});
