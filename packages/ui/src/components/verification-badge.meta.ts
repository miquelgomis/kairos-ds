import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Verification Badge",
  slug: "verification-badge",
  kind: "core",
  group: "Directory",
  summary: "A small, honest trust mark (identity, email, phone, business, or a tiered n-of-N seal) that always says what it means, when it expires and what was not checked; plus a criteria table per level.",
  use: [
    "Profiles, listings, seller pages, reviews",
    "Tiered trust levels (level / of): a seal with n-of-N pips, level name, verified and expiry dates, a methodology link",
    "VerificationCriteria: what each level requires and where each criterion stands"
  ],
  avoid: [
    "Status of a process: use Badge or StatusGlyph",
    "A \"Listed on\" mark for unverified entries: it reads as a seal. Show status=\"unverified\" with missing and basis instead"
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
      "description": "Popover with what was checked, dates, what is missing (verification-badge-missing) and the methodology link (verification-badge-methodology)."
    },
    {
      "name": "VerificationLevelPips",
      "slot": "verification-level-pips",
      "description": "n of N pips; filled pips use success, empty ones foreground/15. Decorative."
    },
    {
      "name": "VerificationCriteria",
      "slot": "verification-criteria",
      "description": "Table of level x criterion x status x date (verification-criteria-row, verification-criteria-status); one card per row in narrow containers."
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
        "unverified",
        "expired"
      ],
      "default": "verified"
    },
    {
      "name": "size",
      "values": [
        "sm",
        "md",
        "lg"
      ],
      "default": "md"
    }
  ],
  props: [
    { name: "labels", type: "VerificationBadgeLabelsInput", description: "Every string, for translation: badge text by kind for verified, pending, unverified and expired; tier texts; the details popover. label, levelName and methodologyLabel win. VerificationCriteria takes its own labels (headings, status words). Numbers and dates arrive in the locale. Defaults in defaultVerificationBadgeLabels and defaultVerificationCriteriaLabels." },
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
    },
    {
      "name": "level / of / levelName",
      "type": "number / number / string",
      "description": "Tier reached, number of tiers, name of the tier. Shows pips; text defaults to \"Level 2 of 3\"."
    },
    {
      "name": "expiresAt",
      "type": "Date",
      "description": "Past it the badge turns expired on its own (dashed, faded pips)."
    },
    {
      "name": "methodologyHref / methodologyLabel",
      "type": "string / string",
      "description": "Link to how verification works."
    },
    {
      "name": "missing / basis",
      "type": "ReactNode[] / ReactNode",
      "description": "What is not checked yet, and what the shown information rests on."
    },
    {
      "name": "criteria / levels / caption (VerificationCriteria)",
      "type": "{ level; criterion; status: met | not-met | pending | unchecked; checkedAt?; note? }[] / string[] / ReactNode",
      "description": "Rows, level names (1-based) and the table's accessible name."
    }
  ],
  states: [
    "data-kind",
    "data-status",
    "data-level"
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
      "Pending and unverified use dashed outlines, not just grey.",
      "Pips are decorative; the level is said in words (sr-only when a level name replaces it).",
      "Never overclaims: an expired check says expired, an unverified one lists what is missing.",
      "Levels stay green and neutral, never pink: pink is the visitor's action."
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
