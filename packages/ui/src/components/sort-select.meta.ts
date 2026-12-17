import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "SortSelect",
  slug: "sort-select",
  kind: "core",
  group: "Commerce",
  summary: "How results are ordered: a compact select whose trigger reads as a sentence, \"Sort by Price, low to high\".",
  use: ["Above product grids and search results"],
  avoid: ["Sorting table columns: use DataTable headers"],
  parts: [{ name: "SortSelect", slot: "sort-select", description: "The select trigger; options from Select." }],
  variants: [],
  props: [
    { name: "icon", type: "ReactNode", description: "Decorative icon before the label. Any icon source: lucide, heroicons, an inline SVG, an icon font span with data-icon, an <img>." },
    { name: "options", type: "{ value, label }[]", default: "defaultSortOptions", description: "Featured, Newest, Price ↑, Price ↓, Top rated." },
    { name: "label", type: "string", default: "\"Sort by\"", description: "Visible prefix and accessible name." },
    { name: "value / defaultValue / onValueChange", type: "string", description: "Chosen order." },
    { name: "labels", type: "Partial<SortSelectLabels>", description: "Every string, for translation: the Sort by prefix (the label prop wins) and the default orders' names under options (used when options is not passed). Defaults in defaultSortSelectLabels." },
  ],
  states: ["data-state=open|closed"],
  tokens: ["input", "muted-foreground", "foreground", "popover", "accent", "z-popover"],
  motion: ["enter-popover", "exit-popover"],
  accessibility: {
    role: "combobox",
    keyboard: [
      { keys: "Enter / Space / ArrowDown", action: "Open" },
      { keys: "Arrow keys", action: "Move through orders" },
      { keys: "Enter", action: "Choose" },
      { keys: "Escape", action: "Close" },
    ],
    notes: ["Named by its visible words: \"Sort by Price, low to high\"."],
  },
  registryDependencies: ["utils", "select"],
  dependencies: [],
  example: `<SortSelect defaultValue="featured" onValueChange={setSort} />`,
});
