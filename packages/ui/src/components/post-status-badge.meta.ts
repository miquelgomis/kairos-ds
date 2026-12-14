import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Post status badge",
  slug: "post-status-badge",
  kind: "core",
  group: "Editor",
  summary:
    "Draft, scheduled (with when), published or archived, plus who can read it; shape and words carry the meaning.",
  use: ["Post lists and admin tables", "The header of a post editor"],
  avoid: ["Agent run states: use StatusGlyph or Badge"],
  parts: [
    {
      name: "PostStatusBadge",
      slot: "post-status-badge",
      description: "data-status, data-visibility.",
    },
    {
      name: "(visibility)",
      slot: "post-status-badge-visibility",
      description: "Members, Paid or Private.",
    },
  ],
  variants: [
    {
      name: "status",
      values: ["draft", "scheduled", "published", "archived"],
      default: "draft",
    },
    {
      name: "visibility",
      values: ["public", "members", "paid", "private"],
      default: "public",
    },
  ],
  props: [
    {
      name: "date",
      type: "Date | number | string",
      description:
        "Scheduled for or published on, in the locale and time zone.",
    },
    {
      name: "icon",
      type: "ReactNode",
      description: "Replace the status mark (any source).",
    },
    {
      name: "label",
      type: "string",
      description: 'Override the word ("Sent").',
    },
  ],
  states: ["data-status", "data-visibility"],
  tokens: [
    "success",
    "success-foreground",
    "foreground",
    "muted-foreground",
    "border",
    "radius-full",
  ],
  motion: [],
  accessibility: {
    keyboard: [],
    notes: [
      "The mark is decorative; the text says the status.",
      "Draft is a dotted ring, scheduled a clock, published a filled check, archived a box.",
    ],
  },
  registryDependencies: ["utils", "format", "badge", "locale-provider"],
  dependencies: [],
  example:
    '<PostStatusBadge status="scheduled" date={new Date("2026-12-20T09:00")} visibility="paid" />',
});
