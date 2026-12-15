import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Area chart",
  slug: "area-chart",
  kind: "core",
  group: "Data display",
  summary: "Volume over time as a flat wash under a 2px line: overlapping, stacked, stacked to 100%, or a range band between two fields.",
  use: [
    "Volume that adds up: token spend by model per day, sessions by channel",
    "Share over time: a 100% stack",
    "Uncertainty around a line: a p10–p90 band",
  ],
  avoid: [
    "Comparing exact values between series: use LineChart",
    "Few categories: use BarChart",
    "More than five stacked series: fold the tail into \"Other\"",
  ],
  parts: [{ name: "AreaChart", slot: "area-chart", description: "The chart frame: plot, legend, keyboard readout and data table toggle." }],
  variants: [
    { name: "type", values: ["default", "stacked", "percent"], default: "default", description: "Overlapping, stacked, or stacked to 100%." },
    { name: "curve", values: ["monotone", "linear", "step", "natural"], default: "monotone" },
  ],
  props: [
    { name: "data / index", type: "T[] / keyof T", description: "Rows and the x field." },
    { name: "series", type: "Record<key, { label; tone?; range?: [lowKey, highKey] }>", description: "Areas to draw. range draws a band between two fields." },
    { name: "label", type: "string", description: "What the chart shows. Feeds the summary and table caption." },
    { name: "valueFormatter / format", type: "function | preset", description: "Value formatting through LocaleProvider." },
    { name: "endLabels", type: "boolean | \"auto\"", default: "\"auto\"", description: "Names at the area ends past two series." },
    { name: "referenceLines / referenceBands", type: "array", description: "Dashed targets and shaded ranges." },
    { name: "texture", type: "boolean | \"auto\"", default: "\"auto\"", description: "Textured fills for stacks past two series." },
    { name: "height", type: "number", default: "260", description: "Plot height in px." },
    { name: "labels", type: "Partial<ChartLabels>", description: "Every word of the generated summary and the frame (kind, highest/lowest, range, position, loading, keyboard hint, table toggle, empty, tooltip total), for translation." },
  ],
  states: ["data-state=ready|refreshing|loading|empty", "data-type"],
  tokens: ["chart-1", "chart-2", "chart-3", "chart-4", "chart-5", "card", "muted", "muted-foreground", "rule", "border", "popover", "foreground", "ring"],
  motion: ["motion-hover"],
  accessibility: {
    role: "img",
    keyboard: [
      { keys: "Tab", action: "Focuses the plot; then the \"Show data as table\" toggle, hidden until focused" },
      { keys: "Left / Right arrow (Up / Down)", action: "Moves between data points, shows the tooltip and reads the values" },
      { keys: "Home / End", action: "First / last data point" },
      { keys: "Escape", action: "Clears the selection" },
    ],
    notes: ["Fills are flat washes of the series tone, never gradients; the line on top carries the value.", "Range bands are read as \"low to high\" in the readout and table."],
  },
  registryDependencies: ["utils", "format", "chart", "locale-provider", "line-chart"],
  dependencies: ["recharts"],
  example: `<AreaChart\n  label="Token spend by model"\n  data={days}\n  index="day"\n  type="stacked"\n  series={{ opus: { label: "Opus" }, sonnet: { label: "Sonnet" }, haiku: { label: "Haiku" } }}\n  format="currency"\n/>`,
});
