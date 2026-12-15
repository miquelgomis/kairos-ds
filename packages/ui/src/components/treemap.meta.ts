import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Treemap",
  slug: "treemap",
  kind: "core",
  group: "Data display",
  summary: "Rectangles sized by value in a squarified layout, optionally coloured by group, with names and values printed where they fit.",
  use: ["Spend by model or by team", "Disk usage by folder", "Revenue by product within categories"],
  avoid: ["Fewer than five parts: use DonutChart or BarList", "Exact comparison: use a horizontal BarChart"],
  parts: [
    { name: "Treemap", slot: "treemap", description: "The chart frame." },
    { name: "Treemap tile", slot: "treemap-tile", description: "One tile; data-state=active when hovered or focused." },
  ],
  variants: [],
  props: [
    { name: "data / index / value", type: "T[] / keyof T / keyof T", description: "Rows, their names and sizes." },
    { name: "group", type: "keyof T", description: "Field that groups tiles; each group takes a tone and a legend entry." },
    { name: "series", type: "Record<group, { label?; tone? }>", description: "Labels and tones per group." },
    { name: "label / format / valueFormatter", type: "string / preset / function", description: "Summary and formatting." },
    { name: "height", type: "number", default: "300", description: "Plot height in px." },
    { name: "labels", type: "Partial<TreemapLabels>", description: "Every string, for translation: the frame (loading, keyboard hint, table toggle, empty) and the generated summary (summary, part, point, columns). Defaults in defaultTreemapLabels." },
  ],
  states: ["data-state=ready|refreshing|loading|empty"],
  tokens: ["chart-2", "chart-4", "chart-5", "chart-3", "chart-1", "card", "foreground", "muted-foreground", "popover", "ring"],
  motion: [],
  accessibility: {
    role: "img",
    keyboard: [
      { keys: "Tab", action: "Focuses the plot; then the \"Show data as table\" toggle, hidden until focused" },
      { keys: "Arrow keys", action: "Move between parts, bring the part forward and read its amount and share" },
      { keys: "Home / End", action: "First / last part" },
      { keys: "Escape", action: "Clears the selection" },
    ],
    notes: ["Tiles are tonal washes with a solid edge in the group tone, so names stay readable in both themes.", "Arrow keys walk the tiles from largest to smallest."],
  },
  registryDependencies: ["utils", "format", "chart-core", "locale-provider"],
  dependencies: [],
  example: `<Treemap label="Token spend by agent" data={agents} index="agent" value="spend" group="team" format="currency" />`,
});
