import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Heatmap",
  slug: "heatmap",
  kind: "core",
  group: "Data display",
  summary: "A grid of cells coloured by value: a calendar of daily activity, or a matrix of two dimensions, on a sequential or diverging scale.",
  use: ["Contributions or runs per day over a year", "Traffic by hour and weekday", "Eval score change per model and suite (diverging)"],
  avoid: ["Exact values for few cells: use a table", "A trend: use LineChart"],
  parts: [
    { name: "Heatmap", slot: "heatmap", description: "The chart frame with the colour-step legend." },
    { name: "Heatmap cell", slot: "heatmap-cell", description: "One cell; data-state=active when hovered or focused." },
    { name: "Heatmap legend", slot: "heatmap-legend", description: "Less to more (or minimum to maximum around the midpoint)." },
  ],
  variants: [
    { name: "variant", values: ["calendar", "matrix"], default: "calendar" },
    { name: "scale", values: ["sequential", "diverging"], default: "sequential" },
  ],
  props: [
    { name: "data", type: "T[]", description: "One object per day (calendar) or per cell (matrix)." },
    { name: "index", type: "keyof T", description: "Calendar: the date field (Date or ISO string)." },
    { name: "x / y", type: "keyof T", description: "Matrix: column and row fields." },
    { name: "value", type: "keyof T", description: "Cell value." },
    { name: "center", type: "number", default: "0", description: "Midpoint of a diverging scale." },
    { name: "tone", type: "ChartTone", default: "\"pine\"", description: "Hue of the sequential scale." },
    { name: "levels", type: "number", default: "5", description: "Colour steps." },
    { name: "from / to", type: "Date", description: "Calendar range. Default: the data's first and last dates." },
    { name: "showValues", type: "boolean", default: "true up to 12 columns", description: "Print values in matrix cells." },
    { name: "xLabel / yLabel / unit", type: "string", description: "Names read in the readout and the table." },
  ],
  states: ["data-state=ready|refreshing|loading|empty", "data-variant"],
  tokens: ["chart-2", "chart-1", "chart-4", "muted", "card", "muted-foreground", "foreground", "border", "popover", "ring"],
  motion: [],
  accessibility: {
    role: "img",
    keyboard: [
      { keys: "Tab", action: "Focuses the grid; then the \"Show data as table\" toggle" },
      { keys: "Left / Right arrow", action: "Previous / next week (calendar) or column (matrix)" },
      { keys: "Up / Down arrow", action: "Previous / next day (calendar) or row (matrix)" },
      { keys: "Home / End", action: "First / last cell" },
      { keys: "Escape", action: "Clears the selection" },
    ],
    notes: ["The calendar starts weeks on the locale's first day (LocaleProvider).", "Sequential steps are one hue mixed with the surface; diverging steps are two hues around a neutral midpoint."],
  },
  registryDependencies: ["utils", "format", "chart-core", "locale-provider"],
  dependencies: [],
  example: `<Heatmap label="Agent runs per day" data={days} index="date" value="runs" unit="runs" />`,
});
