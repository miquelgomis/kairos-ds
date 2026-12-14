import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Inline code",
  slug: "inline-code",
  kind: "core",
  group: "Typography",
  summary: "A short piece of code in running text (a function, a flag, a path) in the machine voice.",
  use: ["Function names, CLI flags, file paths and keys inside sentences", "Values in dense tables (variant=\"plain\")"],
  avoid: ["Multi-line code: use CodeBlock", "Keyboard shortcuts: use Kbd"],
  parts: [{ name: "InlineCode", slot: "inline-code", description: "The <code>. Exposes data-variant." }],
  variants: [{ name: "variant", values: ["default", "plain"], default: "default" }],
  props: [],
  states: ["data-variant"],
  tokens: ["muted", "foreground", "font-mono", "radius-xs"],
  motion: [],
  accessibility: { keyboard: [], notes: ["Long tokens break anywhere so they never overflow their container."] },
  registryDependencies: ["utils"],
  dependencies: [],
  example: `<p>Run <InlineCode>pnpm dev</InlineCode> and open <InlineCode>localhost:3000</InlineCode>.</p>`,
});
