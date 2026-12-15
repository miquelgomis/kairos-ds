import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Combo chart",
  slug: "combo-chart",
  kind: "core",
  group: "Data display",
  summary: "Bars and lines on one plot: volume as bars, a rate or average as a line, with an optional right axis labelled with its series.",
  use: ["Orders as bars with conversion rate as a line", "Requests as bars with p95 latency as a line", "Actuals as bars against a target line"],
  avoid: [
    "Two series of the same unit: keep one axis (leave axis unset)",
    "When the reader must compare the two scales: a second axis invents correlations; prefer two charts stacked",
  ],
  parts: [{ name: "ComboChart", slot: "combo-chart", description: "The chart frame; data-dual-axis is set when a right axis is drawn." }],
  variants: [],
  props: [
    { name: "data / index", type: "T[] / keyof T", description: "Rows and the category field." },
    { name: "series", type: "Record<key, { label; tone?; type?: \"bar\" | \"line\"; axis?: \"left\" | \"right\"; dashed? }>", description: "Bars (default) and lines; axis right adds a second, labelled axis." },
    { name: "format / valueFormatter", type: "preset | function", description: "Left axis values." },
    { name: "rightFormat / rightValueFormatter", type: "preset | function", description: "Right axis values (a rate, a duration)." },
    { name: "referenceLines", type: "{ value, label }[]", description: "Dashed lines on the left axis." },
    { name: "height", type: "number", default: "280", description: "Plot height in px." },
    { name: "labels", type: "Partial<ChartLabels>", description: "Every word of the generated summary and the frame (kind, highest/lowest, range, position, loading, keyboard hint, table toggle, empty, tooltip total), for translation." },
  ],
  states: ["data-state=ready|refreshing|loading|empty", "data-dual-axis"],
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
    notes: ["With two axes, each axis is titled with its series and every value is formatted in its own unit in tooltips, the readout and the table."],
  },
  registryDependencies: ["utils", "chart", "locale-provider", "line-chart"],
  dependencies: ["recharts"],
  example: `<ComboChart\n  label="Orders and conversion by week"\n  data={weeks}\n  index="week"\n  series={{ orders: { label: "Orders" }, conversion: { label: "Conversion", type: "line", axis: "right" } }}\n  rightFormat="percent"\n/>`,
});
