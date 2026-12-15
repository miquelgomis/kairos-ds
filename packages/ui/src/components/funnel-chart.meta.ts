import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Funnel chart",
  slug: "funnel-chart",
  kind: "core",
  group: "Data display",
  summary: "Conversion steps as bars that shrink from the first step, with each step's share of the first and the drop-off between steps.",
  use: ["Checkout: visited, added to cart, started checkout, paid", "Signup and activation", "An agent pipeline: requests, tool calls, approved, shipped"],
  avoid: ["Steps without an order: use BarList", "Change over time: use LineChart of the conversion rate"],
  parts: [
    { name: "FunnelChart", slot: "funnel-chart", description: "The chart frame." },
    { name: "FunnelChart step", slot: "funnel-chart-step", description: "One step row; data-state=active when hovered or focused." },
    { name: "FunnelChart bar", slot: "funnel-chart-bar", description: "The bar, on a one-hue ordinal ramp." },
    { name: "FunnelChart drop", slot: "funnel-chart-drop", description: "Conversion from the previous step and how many were lost." },
  ],
  variants: [{ name: "align", values: ["start", "center"], default: "start", description: "Left-aligned bars, or the classic centred funnel." }],
  props: [
    { name: "data / index / value", type: "T[] / keyof T / keyof T", description: "Steps in order, their names and counts." },
    { name: "tone", type: "ChartTone", default: "\"pine\"", description: "Hue of the ordinal ramp." },
    { name: "dropOff", type: "boolean", default: "true", description: "Show the conversion and loss between steps." },
    { name: "label / format / valueFormatter", type: "string / preset / function", description: "Summary and formatting." },
    { name: "labels", type: "Partial<FunnelChartLabels>", description: "Every string, for translation: the frame (loading, keyboard hint, table toggle, empty) and the generated summary (summary, biggestDrop, point, step, columns, ofPrevious, continue, lost). Defaults in defaultFunnelChartLabels." },
  ],
  states: ["data-state=ready|refreshing|loading|empty", "data-align"],
  tokens: ["chart-2", "card", "muted", "muted-foreground", "foreground", "popover", "ring"],
  motion: ["animate-draw-x", "motion-hover"],
  accessibility: {
    role: "img",
    keyboard: [
      { keys: "Tab", action: "Focuses the funnel; then the \"Show data as table\" toggle" },
      { keys: "Up / Down (Left / Right) arrow", action: "Moves between steps and reads count, share of the first step and conversion from the previous one" },
      { keys: "Home / End", action: "First / last step" },
      { keys: "Escape", action: "Clears the selection" },
    ],
    notes: ["The summary names the overall conversion and the step with the biggest drop."],
  },
  registryDependencies: ["utils", "format", "chart-core", "locale-provider", "icons"],
  dependencies: [],
  example: `<FunnelChart\n  label="Checkout funnel, December"\n  data={[\n    { step: "Visited product", count: 48210 },\n    { step: "Added to cart", count: 9120 },\n    { step: "Paid", count: 2840 },\n  ]}\n  index="step"\n  value="count"\n/>`,
});
