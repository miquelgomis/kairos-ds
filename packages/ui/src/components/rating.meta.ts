import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Rating",
  slug: "rating",
  kind: "core",
  group: "Inputs",
  summary: "Stars to give a score (whole or half) or to display one, with optional value and count.",
  use: ["Rating an answer, a product, a support conversation", "Showing an average score with the number of ratings"],
  avoid: ["Binary feedback on an AI answer: thumbs up/down are faster and clearer", "Precise scores: use NumberField or Slider"],
  parts: [
    { name: "Rating", slot: "rating", description: "Root." },
    { name: "(internal)", slot: "rating-control", description: "The stars: role slider when interactive, role img when read-only." },
    { name: "(internal)", slot: "rating-item", description: "One star cell." },
    { name: "(internal)", slot: "rating-star", description: "The glyph; data-fill full | half | empty." },
    { name: "(internal)", slot: "rating-value", description: "Printed value and count." },
  ],
  variants: [
    { name: "size", values: ["sm", "md", "lg"], default: "md" },
    { name: "tone", values: ["ink", "accent"], default: "ink", description: "Accent spends the colour on a rating the person is giving." },
  ],
  props: [
    { name: "value / defaultValue", type: "number", description: "0 to max." },
    { name: "onValueChange", type: "(value: number) => void", description: "Called on commit." },
    { name: "max", type: "number", default: "5", description: "Stars." },
    { name: "step", type: "0.5 | 1", default: "1", description: "Half stars or whole." },
    { name: "readOnly", type: "boolean", default: "false", description: "Display only." },
    { name: "showValue / count", type: "boolean / number", description: "Print \"4.5 (128)\"." },
    { name: "getValueText", type: "(value, max) => string", description: "Spoken value." },
    { name: "name", type: "string", description: "Hidden input for native forms." },
  ],
  states: ["data-state (idle | previewing)", "data-fill"],
  tokens: ["foreground", "primary", "border", "muted-foreground", "ring", "radius-sm"],
  motion: ["press"],
  accessibility: {
    role: "slider (interactive) / img (read-only)",
    keyboard: [
      { keys: "ArrowRight / ArrowUp", action: "Increase by one step" },
      { keys: "ArrowLeft / ArrowDown", action: "Decrease by one step" },
      { keys: "Home / End", action: "Clear / full score" },
      { keys: "0–9", action: "Jump to that many stars" },
    ],
    notes: [
      "A slider, not a radio group, so half values work with one tab stop.",
      "Pointer hover previews without committing; clicking the current value clears it.",
      "Read-only ratings are one image with a text alternative (\"4.5 out of 5 stars\"), not five.",
      "The printed value and count follow LocaleProvider (\"4,5 (1.284)\" in es-ES).",
    ],
  },
  registryDependencies: ["utils", "field", "locale-provider"],
  dependencies: [],
  example: `<Rating defaultValue={4} aria-label="Rate this answer" />\n<Rating value={4.5} step={0.5} readOnly showValue count={128} />`,
});
