import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Markdown",
  slug: "markdown",
  kind: "agent",
  group: "Conversation",
  summary: "GitHub-flavoured Markdown typeset in Kairos, safe by default, and tolerant of half-streamed syntax.",
  use: ["Rendering model answers", "Any user- or model-authored Markdown: raw HTML is never rendered"],
  avoid: ["Rich text the person edits: use an editor", "Trusted HTML you control: render it directly"],
  parts: [
    { name: "Markdown", slot: "markdown", description: "The typeset block." },
    { name: "Markdown (table)", slot: "markdown-table", description: "Focusable, horizontally scrolling table region." },
    { name: "Markdown (task)", slot: "markdown-task", description: "Read-only task-list mark; data-state=checked|unchecked." },
  ],
  variants: [],
  props: [
    { name: "labels", type: "Partial<MarkdownLabels>", description: "Every string, for translation: newTab (after external links), done/todo (task items), table (scroll region name) and codeBlock (labels for fenced CodeBlocks). Defaults in defaultMarkdownLabels." },
    { name: "children", type: "string", description: "Markdown source." },
    { name: "streaming", type: "boolean", default: "false", description: "Close unfinished fences, code spans, emphasis, links and table rows before rendering." },
    { name: "components", type: "Components", description: "Override any element's renderer." },
    { name: "completeMarkdown(text)", type: "function", description: "The streaming repair on its own." },
    { name: "safeUrl(url)", type: "function", description: "Allows http(s), mailto, tel and relative URLs; drops the rest." },
  ],
  states: ["data-streaming"],
  tokens: ["foreground", "muted-foreground", "primary", "border", "input", "raised", "ring", "ink", "font-display", "font-mono", "text-heading-2", "text-heading-3", "text-heading-4", "text-body", "text-body-sm", "text-code", "text-overline", "text-caption"],
  motion: ["hover"],
  accessibility: {
    keyboard: [
      { keys: "Tab", action: "Moves through links, code blocks and wide tables" },
      { keys: "Arrow keys (table)", action: "Scroll a wide table" },
    ],
    notes: [
      "External links open in a new tab and say so to assistive tech.",
      "Task-list items speak \"Done:\" or \"To do:\" instead of exposing disabled checkboxes.",
      "Fenced code renders through CodeBlock, which takes filename=\"…\", {3-5} and showLineNumbers from the fence's info string.",
      "Raw HTML is skipped and javascript: or data: URLs are removed.",
      "Footnote ids are unique per instance, so several answers on a page never jump to each other's notes.",
      "Lists, task lists and quotes use logical padding and borders, so they mirror under dir=\"rtl\".",
    ],
  },
  registryDependencies: ["utils", "code-block"],
  dependencies: ["react-markdown", "remark-gfm"],
  example: `<Markdown streaming={isStreaming}>{answer}</Markdown>`,
});
