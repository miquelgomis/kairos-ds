import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Divider with label",
  slug: "divider-with-label",
  kind: "core",
  group: "Layout",
  summary: "A hairline rule with words on it: \"or\" between sign-in methods, a date in a conversation, \"New\" above unread items.",
  use: ["Alternatives: \"or continue with\"", "Date breaks in a message list (variant=\"mono\")", "Marking where unread or new items begin"],
  avoid: ["A plain rule: use Separator", "Section titles: use a heading"],
  parts: [
    { name: "DividerWithLabel", slot: "divider-with-label", description: "The row. Exposes data-orientation and data-align." },
    { name: "(rule)", slot: "divider-with-label-rule", description: "The two decorative hairlines." },
    { name: "(label)", slot: "divider-with-label-label", description: "The text." },
  ],
  variants: [
    { name: "align", values: ["start", "center", "end"], default: "center" },
    { name: "orientation", values: ["horizontal", "vertical"], default: "horizontal" },
    { name: "variant", values: ["default", "mono"], default: "default", description: "mono is kept for compatibility and renders as the overline style." },
  ],
  props: [],
  states: ["data-orientation", "data-align"],
  tokens: ["border", "muted-foreground"],
  motion: [],
  accessibility: {
    keyboard: [],
    notes: ["Not a role=separator (its children would be hidden from screen readers); the rules are aria-hidden and the label is read as text."],
  },
  registryDependencies: ["utils"],
  dependencies: [],
  example: `<DividerWithLabel>or</DividerWithLabel>\n<DividerWithLabel variant="mono" align="start">Today · 14:02</DividerWithLabel>`,
});
