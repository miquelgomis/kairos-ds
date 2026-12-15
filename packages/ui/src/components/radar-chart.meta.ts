import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Radar chart",
  slug: "radar-chart",
  kind: "core",
  group: "Data display",
  summary: "A spider chart comparing a few profiles across the same measures, one spoke per measure, clockwise from the top.",
  use: ["Eval suite scores per model", "Skill profiles", "Product attributes against a competitor"],
  avoid: ["Exact comparison of values: use a grouped BarChart", "More than three profiles or more than eight spokes: use a table"],
  parts: [{ name: "RadarChart", slot: "radar-chart", description: "The chart frame: plot, legend, keyboard readout and data table toggle." }],
  variants: [{ name: "gridShape", values: ["polygon", "circle"], default: "polygon" }],
  props: [
    { name: "data / index", type: "T[] / keyof T", description: "One object per spoke and the field that names it." },
    { name: "series", type: "Record<key, { label; tone? }>", description: "Profiles to draw." },
    { name: "max", type: "number", description: "Top of the scale, e.g. 100 for scores." },
    { name: "dots", type: "boolean", default: "true", description: "Marker on every vertex." },
    { name: "label / format / valueFormatter", type: "string / preset / function", description: "Summary and formatting." },
    { name: "height", type: "number", default: "320", description: "Plot height in px." },
    { name: "labels", type: "Partial<ChartLabels>", description: "Every word of the generated summary and the frame (kind, highest/lowest, range, position, loading, keyboard hint, table toggle, empty, tooltip total), for translation." },
  ],
  states: ["data-state=ready|refreshing|loading|empty"],
  tokens: ["chart-1", "chart-2", "chart-3", "chart-4", "chart-5", "card", "border", "muted-foreground", "popover", "foreground", "ring"],
  motion: ["motion-hover"],
  accessibility: { role: "img", keyboard: [
      { keys: "Tab", action: "Focuses the plot; then the \"Show data as table\" toggle, hidden until focused" },
      { keys: "Left / Right arrow (Up / Down)", action: "Moves between data points, shows the tooltip and reads the values" },
      { keys: "Home / End", action: "First / last data point" },
      { keys: "Escape", action: "Clears the selection" },
    ], notes: ["Arrow keys move around the spokes; the focused spoke is drawn in the focus colour and its values are read."] },
  registryDependencies: ["utils", "chart", "locale-provider"],
  dependencies: ["recharts"],
  example: `<RadarChart\n  label="Eval scores by suite"\n  data={suites}\n  index="suite"\n  max={100}\n  series={{ current: { label: "Current model" }, candidate: { label: "Candidate" } }}\n/>`,
});
