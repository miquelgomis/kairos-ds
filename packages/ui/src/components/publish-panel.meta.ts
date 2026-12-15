import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Publish panel",
  slug: "publish-panel",
  kind: "core",
  group: "Editor",
  summary:
    "The publish flow of a post: now or on a date, who can read it, whether it goes out by email and to whom, its address, then a review step that spells out every consequence before the one irreversible click.",
  use: [
    "Publishing posts and newsletters (Ghost, Substack style)",
    "Inside a Popover, Sheet or Dialog from the editor's Publish button",
  ],
  avoid: ["Simple save or submit buttons: a Button with pending is enough"],
  parts: [
    {
      name: "PublishPanel",
      slot: "publish-panel",
      description:
        "role=region; data-step settings|review|done. Focus moves to each step's heading.",
    },
    {
      name: "(summary)",
      slot: "publish-panel-summary",
      description:
        "The consequences: when, where, who can read it, who gets the email.",
    },
  ],
  variants: [],
  props: [
    { name: "labels", type: "PublishPanelLabelsInput", description: "Every string, for translation: headings, fields, the summary sentences, buttons, announcements; visibility words go under their value ({ visibility: { paid: { label } } }). Defaults in defaultPublishPanelLabels." },
    {
      name: "value / defaultValue / onValueChange",
      type: "PublishSettings",
      description: "{ when, scheduledAt, visibility, email, segment, slug }.",
    },
    {
      name: "onPublish",
      type: "(settings) => Promise<void> | void",
      description: "Reject with an Error to show its message; nothing is lost.",
    },
    {
      name: "siteUrl",
      type: "string",
      description: "Shown before the slug and in the summary.",
    },
    {
      name: "segments",
      type: "{ value, label, count }[]",
      description:
        "Email recipients with counts. Without them, email is hidden.",
    },
    {
      name: "status",
      type: '"draft" | "scheduled" | "published"',
      default: '"draft"',
      description: "Published turns the flow into Update.",
    },
    {
      name: "previewUrl / postTitle / onCancel",
      type: "various",
      description: "Preview link, summary text, close.",
    },
    {
      name: "slugify",
      type: "(text) => string",
      description: "ASCII, lowercase, hyphenated addresses.",
    },
  ],
  states: ["data-step", "aria-busy (publish button)"],
  tokens: [
    "foreground",
    "muted-foreground",
    "border",
    "input",
    "primary",
    "success",
    "success-foreground",
    "destructive",
    "radius-lg",
    "radius-full",
  ],
  motion: ["snap-in", "press"],
  accessibility: {
    role: "region",
    keyboard: [
      {
        keys: "Tab",
        action: "Moves through the settings",
      },
      {
        keys: "Enter",
        action: "Continue, then Publish",
      },
    ],
    notes: [
      "Each step moves focus to its heading.",
      "Scheduling in the past and a missing address are blocked with a message.",
      "The email consequence (count, cannot be unsent) is said before confirming.",
    ],
  },
  registryDependencies: [
    "utils",
    "announce",
    "format",
    "button",
    "date-time-picker",
    "field",
    "input",
    "locale-provider",
    "radio-group",
    "segmented-control",
    "select",
    "switch",
  ],
  dependencies: ["lucide-react"],
  example:
    '<PublishPanel\n  siteUrl="https://paper.blog"\n  postTitle="How we cut our build time in half"\n  defaultValue={{ slug: "build-time" }}\n  segments={[{ value: "all", label: "All subscribers", count: 1204 }]}\n  onPublish={(s) => api.publish(s)}\n/>',
});
