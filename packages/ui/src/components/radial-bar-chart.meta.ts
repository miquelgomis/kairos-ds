import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Radial bar chart",
  slug: "radial-bar-chart",
  kind: "core",
  group: "Data display",
  summary: "Concentric progress rings, one per row, each filling toward its own maximum on a muted track, with a legend of values and shares.",
  use: ["Plan usage per resource (seats, storage, API calls)", "Goal progress for two to five teams"],
  avoid: ["One value: use ProgressRing or Gauge", "Comparing amounts precisely: rings of different radius distort length; use BarList"],
  parts: [
    { name: "RadialBarChart", slot: "radial-bar-chart", description: "The chart frame with the legend beside the rings." },
    { name: "RadialBarChart ring", slot: "radial-bar-chart-ring", description: "One ring; data-state=active when hovered or focused." },
  ],
  variants: [{ name: "legend", values: ["side", "bottom", "false"], default: "side" }],
  props: [
    { name: "data / index / value", type: "T[] / keyof T / keyof T", description: "Rows, their names and values." },
    { name: "maxKey / max", type: "keyof T / number", description: "Each ring's own maximum, or one shared maximum." },
    { name: "sweep", type: "number", default: "360", description: "Degrees of a full ring; 270 leaves a gap at the bottom." },
    { name: "thickness", type: "number", default: "12", description: "Ring thickness in the 200px drawing." },
    { name: "series", type: "Record<name, { label?; tone? }>", description: "Labels and tones per ring." },
    { name: "height", type: "number", default: "220", description: "Diameter in px." },
    { name: "labels", type: "Partial<RadialBarChartLabels>", description: "Every string, for translation: the frame (loading, keyboard hint, table toggle, empty) and the generated summary (summary, ring, point, columns). Defaults in defaultRadialBarChartLabels." },
  ],
  states: ["data-state=ready|refreshing|loading|empty"],
  tokens: ["chart-1", "chart-2", "chart-3", "chart-4", "chart-5", "muted", "muted-foreground", "foreground", "ring"],
  motion: ["animate-draw-stroke", "motion-hover"],
  accessibility: { role: "img", keyboard: [
      { keys: "Tab", action: "Focuses the plot; then the \"Show data as table\" toggle, hidden until focused" },
      { keys: "Arrow keys", action: "Move between parts, bring the part forward and read its amount and share" },
      { keys: "Home / End", action: "First / last part" },
      { keys: "Escape", action: "Clears the selection" },
    ], notes: ["Every ring is read as \"value of maximum (share)\"; the centre shows the active ring."] },
  registryDependencies: ["utils", "format", "chart-core", "locale-provider"],
  dependencies: [],
  example: `<RadialBarChart\n  label="Plan usage"\n  data={[{ name: "Seats", used: 42, limit: 50 }, { name: "Storage", used: 61, limit: 100 }]}\n  index="name"\n  value="used"\n  maxKey="limit"\n/>`,
});
