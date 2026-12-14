import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Heading",
  slug: "heading",
  kind: "core",
  group: "Typography",
  summary: "A heading whose outline level (h1–h6) and visual size are set separately, mapped to the type-scale tokens; display and statement sizes speak in the human (serif) voice.",
  use: ["Every page and section title", "A visually large heading that is low in the outline (level 3, size display)", "A display line that is not a heading at all (as=\"p\")"],
  avoid: ["Page titles in app pages: PageHeaderTitle already renders the h1", "Bold body text as a fake heading: use a real level"],
  parts: [{ name: "Heading", slot: "heading", description: "The heading element. Exposes data-level and data-size." }],
  variants: [
    { name: "size", values: ["display", "statement", "h1", "h2", "h3", "h4", "h5", "h6"], default: "the level's size", description: "display (serif, 64px, steps to 36px on phones), statement (serif, 26px), h1–h4 heading tokens, h5/h6 body sizes in semibold." },
    { name: "tone", values: ["default", "muted"], default: "default" },
    { name: "wrap", values: ["balance", "pretty", "none"], default: "balance" },
  ],
  props: [
    { name: "level", type: "1 | 2 | 3 | 4 | 5 | 6", default: "2", description: "Renders h1–h6." },
    { name: "as", type: "React.ElementType", description: "Another element; overrides level." },
    { name: "asChild", type: "boolean", default: "false", description: "Merge onto the single child." },
    { name: "truncate", type: "boolean", default: "false", description: "One line with an ellipsis." },
  ],
  states: ["data-level", "data-size"],
  tokens: ["foreground", "muted-foreground", "text-display", "text-statement", "text-heading-1", "text-heading-2", "text-heading-3", "text-heading-4", "font-serif"],
  motion: [],
  accessibility: {
    role: "heading",
    keyboard: [],
    notes: ["Choose the level from the outline, never from the size; do not skip levels.", "When truncating, put the full text in a title or tooltip."],
  },
  registryDependencies: ["utils", "slot"],
  dependencies: ["class-variance-authority"],
  example: `<Heading level={1} size="display">Interfaces for the moment that matters.</Heading>\n<Heading level={2}>Pricing</Heading>\n<Heading level={3} size="h4" tone="muted">Billing details</Heading>`,
});
