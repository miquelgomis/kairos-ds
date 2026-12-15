import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Status response time",
  slug: "status-response-time",
  kind: "core",
  group: "Status",
  summary: "Latency for a component or region over 24 h, 7 or 30 days: p50 and p95 lines, a dashed target and shaded incident windows, on the Kairos line chart.",
  use: ["The optional performance section of a status page", "Endpoint latency in a developer portal"],
  avoid: ["Up or down history: use uptime-bar", "Arbitrary charts: use line-chart directly"],
  parts: [
    { name: "StatusResponseTime", slot: "status-response-time", description: "Card with title, current values, range control and chart." },
    { name: "(current)", slot: "status-response-time-current", description: "Latest p50 and p95." },
  ],
  variants: [],
  props: [
    { name: "labels", type: "Partial<StatusResponseTimeLabels>", description: "Every string, for translation: title, threshold, range names by key, timeRange (picker name), incident(i, fmt) and chart(title, range). The title and thresholdLabel props still win. Defaults in defaultStatusResponseTimeLabels." },
    { name: "data", type: "Record<range, ResponseTimePoint[]> | ResponseTimePoint[]", description: "Samples ({ at, p50, p95 }) per range." },
    { name: "ranges / range / defaultRange / onRangeChange", type: "string", description: "Ranges offered in a segmented control." },
    { name: "threshold / thresholdLabel", type: "number / string", default: "— / \"Target\"", description: "A dashed reference line in ms." },
    { name: "incidents", type: "{ from, to, label }[]", description: "Shaded windows, snapped to the nearest samples." },
    { name: "title", type: "ReactNode", default: "\"Response time\"", description: "Card title; also the chart label." },
    { name: "showP95 / height", type: "boolean / number", default: "auto / 220", description: "Toggle p95; plot height." },
  ],
  states: [],
  tokens: ["card", "card-foreground", "border", "muted-foreground", "foreground", "chart-2", "chart-4", "muted"],
  motion: [],
  accessibility: {
    role: "region",
    keyboard: [
      { keys: "Left / Right", action: "Moves between ranges in the segmented control" },
      { keys: "Tab, then arrows", action: "Reads the chart point by point (line chart)" },
    ],
    notes: ["The line chart brings a spoken summary and a data table.", "Values are formatted as milliseconds in the locale."],
  },
  registryDependencies: ["utils", "format", "status-page", "line-chart", "locale-provider", "segmented-control"],
  dependencies: ["recharts"],
  example: `<StatusResponseTime title="API response time" data={{ "24h": day, "7d": week }} threshold={800} />`,
});
