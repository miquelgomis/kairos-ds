import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Visually hidden",
  slug: "visually-hidden",
  kind: "core",
  group: "Typography",
  summary: "Content for screen readers and agents only, kept in the accessibility tree; optionally visible on focus for skip links.",
  use: ["Labels for icon-only controls", "Headings that structure a page whose layout already shows the structure", "Context for a bare number (\"3 unread messages\")"],
  avoid: ["Hiding content from everyone: use the hidden attribute", "Hiding decorative icons: use aria-hidden"],
  parts: [{ name: "VisuallyHidden", slot: "visually-hidden", description: "The sr-only span (or child with asChild)." }],
  variants: [],
  props: [
    { name: "asChild", type: "boolean", default: "false", description: "Hide your own element (e.g. an h2)." },
    { name: "focusable", type: "boolean", default: "false", description: "Becomes visible while focused." },
  ],
  states: [],
  tokens: [],
  motion: [],
  accessibility: { keyboard: [], notes: ["Agents read the accessibility tree: what you put here is part of the interface."] },
  registryDependencies: ["utils", "slot"],
  dependencies: [],
  example: `<button type="button">\n  <TrashIcon aria-hidden />\n  <VisuallyHidden>Delete order #1042</VisuallyHidden>\n</button>`,
});
