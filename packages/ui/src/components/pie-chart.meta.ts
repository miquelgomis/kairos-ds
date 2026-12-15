import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Pie chart",
  slug: "pie-chart",
  kind: "core",
  group: "Data display",
  summary: "Parts of one whole as slices of a pie, with a legend of values and shares; the same API as DonutChart.",
  use: ["Two to five parts of one whole read at a glance", "Small multiples where a donut hole would waste space"],
  avoid: ["Close values or more than six parts: use a horizontal BarChart", "A headline total: DonutChart prints it in the centre"],
  parts: [{ name: "PieChart", slot: "pie-chart", description: "A DonutChart with variant=\"pie\"; segments use donut-chart-segment." }],
  variants: [{ name: "legend", values: ["side", "bottom", "false"], default: "side" }],
  props: [
    { name: "data / index / value", type: "T[] / keyof T / keyof T", description: "Parts, their names and amounts." },
    { name: "series / maxParts / otherLabel", type: "see DonutChart", description: "Tones, folding into \"Other\"." },
    { name: "height", type: "number", default: "220", description: "Diameter in px." },
    { name: "labels", type: "Partial<DonutChartLabels>", description: "Every string, for translation: the frame (loading, keyboard hint, table toggle, empty) and the generated summary (kinds, summary(kind, label, total, parts), part, point, columns, other). Defaults in defaultDonutChartLabels." },
  ],
  states: ["data-state=ready|refreshing|loading|empty"],
  tokens: ["chart-1", "chart-2", "chart-3", "chart-4", "chart-5", "card", "muted", "muted-foreground", "popover", "foreground", "ring"],
  motion: ["motion-hover"],
  accessibility: { role: "img", keyboard: [
      { keys: "Tab", action: "Focuses the plot; then the \"Show data as table\" toggle, hidden until focused" },
      { keys: "Arrow keys", action: "Move between parts, bring the part forward and read its amount and share" },
      { keys: "Home / End", action: "First / last part" },
      { keys: "Escape", action: "Clears the selection" },
    ], notes: ["Hover or arrow keys show a tooltip with the slice's amount and share."] },
  registryDependencies: ["utils", "chart-core", "locale-provider", "donut-chart"],
  dependencies: [],
  example: `<PieChart label="Tickets by priority" data={tickets} index="priority" value="count" />`,
});
