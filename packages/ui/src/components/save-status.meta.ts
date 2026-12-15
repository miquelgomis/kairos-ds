import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Save status",
  slug: "save-status",
  kind: "core",
  group: "Editor",
  summary:
    "Where a draft stands: saved and when, saving, unsaved, offline, failed with a retry, or changed elsewhere.",
  use: [
    "Autosaving editors and long forms",
    "Next to the title in an editor header or in the toolbar's end slot",
  ],
  avoid: ["Toasts for every save: the status is the quiet, constant answer"],
  parts: [
    {
      name: "SaveStatus",
      slot: "save-status",
      description: "data-status; aria-busy while saving.",
    },
    {
      name: "(icon)",
      slot: "save-status-icon",
      description: "Status icon, overridable per status (any source).",
    },
    {
      name: "(text)",
      slot: "save-status-text",
      description: "Message, with RelativeTime when saved.",
    },
  ],
  variants: [
    {
      name: "status",
      values: ["saved", "saving", "unsaved", "offline", "error", "conflict"],
      default: "saved",
    },
  ],
  props: [
    {
      name: "savedAt",
      type: "Date | number | string",
      description: '"Saved · 2 min. ago", kept current.',
    },
    {
      name: "onRetry",
      type: "() => void",
      description: "Retry button on error.",
    },
    {
      name: "onResolve",
      type: "() => void",
      description: "Review button on conflict.",
    },
    { name: "labels", type: "Partial<SaveStatusLabels>", description: "Every string, for translation: the message per status (saved, saving, unsaved, offline, error, conflict), retry and review. Defaults in defaultSaveStatusLabels." },
    {
      name: "icons",
      type: "Partial<Record<status, ReactNode>>",
      description: "Override the icon per status.",
    },
    {
      name: "announceChanges",
      type: "boolean",
      default: "true",
      description: 'Speak changes (never "saving"); errors assertively.',
    },
  ],
  states: ["data-status", "aria-busy"],
  tokens: [
    "muted-foreground",
    "foreground",
    "destructive",
    "warning",
    "radius-full",
  ],
  motion: ["progress"],
  accessibility: {
    keyboard: [
      {
        keys: "Tab",
        action: "Reaches Retry or Review when shown",
      },
    ],
    notes: [
      "Status changes are announced through the shared live region.",
      "Busy is a moving bar, not a spinner.",
    ],
  },
  registryDependencies: ["utils", "announce", "button", "relative-time"],
  dependencies: ["lucide-react"],
  example:
    '<SaveStatus status="saved" savedAt={lastSaved} />\n<SaveStatus status="error" onRetry={save} />',
});
