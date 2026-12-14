import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Text",
  slug: "text",
  kind: "core",
  group: "Typography",
  summary: "Body text on the type scale with size, tone, weight, voice, alignment, truncation and line clamping as props, on any element.",
  use: ["Paragraphs, descriptions, helper and metadata text", "Product names cut to two lines in a grid (lineClamp)", "Prices and counters with tabular figures"],
  avoid: ["Headings: use Heading", "Long CMS content: use Prose", "Code: use InlineCode"],
  parts: [{ name: "Text", slot: "text", description: "The element. Exposes data-size and data-tone." }],
  variants: [
    { name: "size", values: ["lg", "md", "sm", "xs", "label", "overline", "inherit"], default: "md", description: "body-lg, body, body-sm, caption, label, overline (small semibold, sentence case)." },
    { name: "tone", values: ["default", "subtle", "muted", "danger", "success", "info", "inherit"], default: "default" },
    { name: "weight", values: ["regular", "medium", "semibold", "bold"], default: "the size's weight" },
    { name: "font", values: ["sans", "display", "mono", "serif"], default: "sans", description: "sans for the interface, display for headlines, mono for machine text. serif is kept for compatibility and renders as display." },
    { name: "align", values: ["start", "center", "end"], default: "start" },
    { name: "wrap", values: ["balance", "pretty", "nowrap"], default: "normal" },
  ],
  props: [
    { name: "as", type: "React.ElementType", default: '"p"', description: "Element to render." },
    { name: "asChild", type: "boolean", default: "false", description: "Merge onto the single child." },
    { name: "truncate", type: "boolean", default: "false", description: "One line with an ellipsis." },
    { name: "lineClamp", type: "1 | 2 | 3 | 4 | 5 | 6", description: "Cut after n lines." },
    { name: "tabular", type: "boolean", default: "false", description: "Tabular figures." },
  ],
  states: ["data-size", "data-tone"],
  tokens: ["foreground", "muted-foreground", "destructive", "success", "info", "text-body-lg", "text-body", "text-body-sm", "text-caption", "text-label", "text-overline"],
  motion: [],
  accessibility: {
    keyboard: [],
    notes: ["Tone is never the only signal: say \"Failed\", do not only colour it.", "Clamped or truncated text is still read in full by screen readers."],
  },
  registryDependencies: ["utils", "slot"],
  dependencies: ["class-variance-authority"],
  example: `<Text size="lg">The agent moved cookie parsing into one helper.</Text>\n<Text as="span" size="sm" tone="muted" tabular>Updated 4 min ago</Text>\n<Text lineClamp={2}>Linen overshirt in washed oak, relaxed fit, horn buttons</Text>`,
});
