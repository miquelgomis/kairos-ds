import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Editor outline",
  slug: "editor-outline",
  kind: "core",
  group: "Editor",
  summary:
    "The document's headings while writing: click to jump, the heading under the caret is marked, and skipped levels are flagged.",
  use: [
    "A side panel in a long-form editor",
    "A table of contents for any list of headings",
  ],
  avoid: [
    "Reader-facing tables of contents on published pages: render your own nav from the HTML",
  ],
  parts: [
    {
      name: "EditorOutline",
      slot: "editor-outline",
      description: "nav with an ordered list.",
    },
    {
      name: "(item)",
      slot: "editor-outline-item",
      description:
        "data-level; aria-current=location for the heading under the caret.",
    },
    {
      name: "(empty)",
      slot: "editor-outline-empty",
      description: "Shown when there are no headings.",
    },
  ],
  variants: [],
  props: [
    {
      name: "editor",
      type: "Editor | null",
      description: "Live headings (or from context).",
    },
    {
      name: "headings",
      type: "{ id, level, text }[]",
      description: "Or a fixed list.",
    },
    {
      name: "onNavigate",
      type: "(heading) => void",
      description: "After the jump.",
    },
    {
      name: "title",
      type: "ReactNode | null",
      default: '"Outline"',
      description: "Heading above the list.",
    },
    {
      name: "warnSkippedLevels",
      type: "boolean",
      default: "true",
      description: "Flag H2 → H4.",
    },
    { name: "labels", type: "Partial<EditorOutlineLabels>", description: "Every string, for translation: title, empty state, empty heading, skips(from, to) with levels in the locale, skipsLevel. title and aria-label still win. Defaults in defaultEditorOutlineLabels." },
  ],
  states: ["aria-current", "data-level"],
  tokens: [
    "foreground",
    "muted-foreground",
    "accent",
    "primary",
    "destructive",
    "radius-md",
  ],
  motion: ["press", "hover"],
  accessibility: {
    role: "navigation",
    keyboard: [
      {
        keys: "Tab / Enter",
        action: "Jump to a heading; the caret moves there",
      },
    ],
    notes: ['Skipped levels carry a hidden ", skips a heading level" label.'],
  },
  registryDependencies: ["utils", "rich-text-editor"],
  dependencies: ["@tiptap/react", "lucide-react"],
  example: "<EditorOutline editor={editor} />",
});
