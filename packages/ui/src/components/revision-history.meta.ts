import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Revision history",
  slug: "revision-history",
  kind: "core",
  group: "Editor",
  summary:
    "Saved versions of a post: who and when, autosave or deliberate, a word-level comparison with the current text or the version before, a preview, and restore behind a confirmation.",
  use: [
    "Post and document history (WordPress revisions, Google Docs versions)",
    "Recovering text after a bad edit",
  ],
  avoid: [
    "Code diffs: use DiffView",
    "An audit of who did what across a system: use AuditLog",
  ],
  parts: [
    {
      name: "RevisionHistory",
      slot: "revision-history",
      description: "data-view list|detail (the phone shows one at a time).",
    },
    {
      name: "(list)",
      slot: "revision-history-list",
      description:
        "nav of versions grouped by day; aria-current on the chosen one.",
    },
    {
      name: "(item)",
      slot: "revision-history-item",
      description: "A version: author avatar, time or name, kind.",
    },
    {
      name: "(detail)",
      slot: "revision-history-detail",
      description: "Heading, Restore, compare switch.",
    },
    {
      name: "(diff)",
      slot: "revision-history-diff",
      description: "Paragraphs with <ins> and <del> words.",
    },
    {
      name: "(preview)",
      slot: "revision-history-preview",
      description: "The version as text, or renderPreview.",
    },
  ],
  variants: [],
  props: [
    {
      name: "revisions",
      type: "Revision[]",
      description:
        "Newest first: { id, createdAt, author?, kind, label?, content }.",
    },
    {
      name: "current",
      type: "string",
      description: 'Text now, for "Compare with now".',
    },
    {
      name: "selectedId / defaultSelectedId / onSelectedIdChange",
      type: "string",
      description: "The chosen version.",
    },
    {
      name: "onRestore",
      type: "(revision) => Promise<void> | void",
      description: "Restore (confirmed first).",
    },
    {
      name: "renderPreview",
      type: "(revision) => ReactNode",
      description: "Custom preview.",
    },
    {
      name: "diffText",
      type: "(before, after) => DiffPart[][]",
      description: "Paragraph then word diff.",
    },
    { name: "labels", type: "Partial<RevisionHistoryLabels>", description: "Every string, for translation: kind names, Today/Yesterday, buttons, compare modes, added(count, n)/removed(count, n) with numbers in the locale, diff prefixes for screen readers, the restore dialog with restoreDescription({ label, when }). Defaults in defaultRevisionHistoryLabels." },
  ],
  states: ["data-view", "aria-current"],
  tokens: [
    "highlight",
    "highlight-foreground",
    "success",
    "destructive",
    "card",
    "border",
    "foreground",
    "muted-foreground",
    "accent",
    "radius-lg",
    "radius-2xl",
  ],
  motion: ["press", "hover"],
  accessibility: {
    keyboard: [
      {
        keys: "Tab / Enter",
        action: "Pick a version; focus moves to its heading",
      },
      {
        keys: "Arrow keys (compare switch)",
        action: "Compare with now, changes made, preview",
      },
    ],
    notes: [
      'Added and removed words carry hidden "[added]" and "[removed]" labels, not only colour.',
      "Restore asks first and says the current text is kept.",
    ],
  },
  registryDependencies: [
    "utils",
    "announce",
    "format",
    "alert-dialog",
    "avatar",
    "badge",
    "button",
    "locale-provider",
    "segmented-control",
  ],
  dependencies: ["lucide-react"],
  example:
    "<RevisionHistory revisions={versions} current={editorText} onRestore={(v) => restore(v.id)} />",
});
