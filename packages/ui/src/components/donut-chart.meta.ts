import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Donut chart",
  slug: "donut-chart",
  kind: "core",
  group: "Data display",
  summary: "Parts of one whole at a glance: a donut with the total in the centre, a pie, or a half donut, with a legend of values and shares.",
  use: ["How one whole splits into two to six parts: sales by channel, spend by model", "A headline total with its composition"],
  avoid: [
    "Comparing close values or ranking parts: use a horizontal BarChart or BarList",
    "Change over time: use a stacked BarChart or AreaChart",
    "One ratio against a limit: use Gauge or ProgressRing",
  ],
  parts: [
    { name: "DonutChart", slot: "donut-chart", description: "The chart frame with the legend beside the plot when there is room." },
    { name: "DonutChart segment", slot: "donut-chart-segment", description: "One part; data-state=active when hovered or focused." },
    { name: "DonutChart centre", slot: "donut-chart-center", description: "Total, or the active part's amount and share." },
  ],
  variants: [
    { name: "variant", values: ["donut", "pie", "half"], default: "donut" },
    { name: "legend", values: ["side", "bottom", "false"], default: "side" },
  ],
  props: [
    { name: "data", type: "T[]", description: "One object per part." },
    { name: "index / value", type: "keyof T", description: "The field that names a part and the field with its amount." },
    { name: "series", type: "Record<name, { label?; tone? }>", description: "Labels and tones per part. Colours follow the part, never its rank." },
    { name: "maxParts", type: "number", default: "6", description: "Parts past this fold into \"Other\" (muted)." },
    { name: "otherLabel", type: "string", default: "\"Other\"", description: "Name of the folded part." },
    { name: "centerLabel / centerValue", type: "string / ReactNode", default: "\"Total\" / the total", description: "Centre caption and figure." },
    { name: "label / format / valueFormatter", type: "string / preset / function", description: "Summary and formatting." },
    { name: "texture", type: "boolean | \"auto\"", default: "\"auto\"", description: "Textures per part past two parts." },
    { name: "height", type: "number", default: "240", description: "Diameter of the plot in px (it shrinks with its container)." },
    { name: "labels", type: "Partial<DonutChartLabels>", description: "Every string, for translation: the frame (loading, keyboard hint, table toggle, empty) and the generated summary (kinds, summary(kind, label, total, parts), part, point, columns, other). Defaults in defaultDonutChartLabels." },
  ],
  states: ["data-state=ready|refreshing|loading|empty", "data-variant", "data-state=active on the active segment"],
  tokens: ["chart-1", "chart-2", "chart-3", "chart-4", "chart-5", "card", "muted", "muted-foreground", "popover", "foreground", "ring"],
  motion: ["motion-hover"],
  accessibility: {
    role: "img",
    keyboard: [
      { keys: "Tab", action: "Focuses the plot; then the \"Show data as table\" toggle, hidden until focused" },
      { keys: "Arrow keys", action: "Move between parts, bring the part forward and read its amount and share" },
      { keys: "Home / End", action: "First / last part" },
      { keys: "Escape", action: "Clears the selection" },
    ],
    notes: ["The summary lists every part with its amount and share, largest first.", "The legend prints each part's amount and share, so no value depends on hover."],
  },
  registryDependencies: ["utils", "format", "chart-core", "locale-provider"],
  dependencies: [],
  example: `<DonutChart\n  label="Sales by channel"\n  data={channels}\n  index="channel"\n  value="sales"\n  format="currency"\n/>`,
});
