import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Highlight",
  slug: "highlight",
  kind: "core",
  group: "Typography",
  summary: "Marked text (<mark>) for search matches and passages someone pointed at, plus HighlightText to mark every match of a query in a string.",
  use: ["Search results and filtered lists (HighlightText)", "A passage an agent cited (tone=\"ai\")", "A human's annotation in a document"],
  avoid: ["Emphasis: use <strong> or <em>", "Status: use Badge"],
  parts: [
    { name: "Highlight", slot: "highlight", description: "The <mark>. Exposes data-tone." },
    { name: "HighlightText", slot: "highlight-text", description: "A string with every match of query wrapped in Highlight." },
  ],
  variants: [{ name: "tone", values: ["default", "ai", "muted"], default: "default", description: "default is the pink highlight, ai an underlined AI tint, muted a neutral tint." }],
  props: [
    { name: "HighlightText text", type: "string", description: "The full text." },
    { name: "HighlightText query", type: "string | string[]", description: "Term or terms to mark; regex characters are escaped." },
    { name: "HighlightText caseSensitive", type: "boolean", default: "false", description: "Match case." },
  ],
  states: ["data-tone"],
  tokens: ["primary", "ai-muted", "ai-border", "muted", "foreground"],
  motion: [],
  accessibility: { keyboard: [], notes: ["<mark> is not announced by every screen reader; when the mark matters, say so in text too (\"3 matches\")."] },
  registryDependencies: ["utils"],
  dependencies: [],
  example: `<HighlightText text="Linen overshirt in washed oak" query="linen" />\n<p>The agent changed <Highlight tone="ai">the session timeout</Highlight>.</p>`,
});
