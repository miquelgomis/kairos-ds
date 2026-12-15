import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Markdown editor",
  slug: "markdown-editor",
  kind: "core",
  group: "Editor",
  summary:
    "Plain Markdown in a textarea with a formatting toolbar, shortcuts, list continuation on Enter, and a live preview (or both side by side) rendered by Markdown.",
  use: [
    "Docs, READMEs, changelogs and developer-facing content",
    "People who prefer the source to WYSIWYG",
  ],
  avoid: ["Writers who expect formatting as they type: use RichTextEditor"],
  parts: [
    {
      name: "MarkdownEditor",
      slot: "markdown-editor",
      description: "data-view write|preview|split.",
    },
    {
      name: "(action)",
      slot: "markdown-editor-action",
      description: "Toolbar button with tooltip and aria-keyshortcuts.",
    },
    {
      name: "(textarea)",
      slot: "markdown-editor-textarea",
      description: "The source.",
    },
    {
      name: "(preview)",
      slot: "markdown-editor-preview",
      description: "Rendered with Markdown (safe, no raw HTML).",
    },
    {
      name: "(footer)",
      slot: "markdown-editor-footer",
      description: "Word count and limit.",
    },
  ],
  variants: [
    {
      name: "view",
      values: ["write", "preview", "split"],
      default: "write",
      description:
        "Split is side by side from md up; on phones it falls back to write.",
    },
  ],
  props: [
    {
      name: "value / defaultValue / onValueChange",
      type: "string",
      description: "The Markdown.",
    },
    {
      name: "actions",
      type: "MarkdownAction[]",
      default: "markdownActions",
      description: "wrap, line prefix or block actions with shortcuts.",
    },
    {
      name: "characterLimit",
      type: "number",
      description: "Shown in the footer.",
    },
    {
      name: "minHeight / maxHeight",
      type: "number | string",
      default: '"12rem"',
      description: "Size of the panes.",
    },
    {
      name: "applyMarkdownAction",
      type: "(textarea, action) => void",
      description: "Use the actions on your own textarea.",
    },
    { name: "labels", type: "Partial<MarkdownEditorLabels>", description: "Every string, for translation: toolbar and view names, Write/Preview/Split, empty preview, actions and insert (by action id), wordCount (the footer)." },
  ],
  states: ["data-view"],
  tokens: [
    "card",
    "input",
    "border",
    "ring",
    "foreground",
    "muted-foreground",
    "accent",
    "radius-lg",
  ],
  motion: ["press", "hover"],
  accessibility: {
    keyboard: [
      {
        keys: "Mod+B / Mod+I / Mod+K / Mod+E",
        action: "Bold, italic, link, code",
      },
      {
        keys: "Mod+Shift+7 / 8 / 9",
        action: "Numbered, bulleted, checklist",
      },
      {
        keys: "Mod+Shift+X / Mod+Shift+.",
        action: "Strikethrough, quote",
      },
      {
        keys: "Enter in a list",
        action: "Continues the list; on an empty item, ends it",
      },
    ],
    notes: [
      "Edits go through insertText where supported, so the browser's undo works.",
      "The textarea is labelled; the preview is a labelled region.",
    ],
  },
  registryDependencies: [
    "utils",
    "kbd",
    "markdown",
    "segmented-control",
    "toggle",
    "tooltip",
    "word-count",
    "editor-context",
  ],
  dependencies: ["radix-ui", "lucide-react"],
  example:
    '<MarkdownEditor label="Changelog entry" defaultValue={"## Fixed\\n\\n- Export works again"} defaultView="split" />',
});
