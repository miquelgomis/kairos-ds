import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Stat",
  slug: "stat",
  kind: "core",
  group: "Data display",
  summary: "A key figure: mono label, value, change since a previous period, and an optional sparkline of its recent shape.",
  use: ["KPI rows on dashboards: spend, runs, success rate, latency", "Summaries above a chart or table"],
  avoid: ["Consumption against a limit: use UsageMeter", "Trends people must read precisely: use Chart", "Decorative bento grids of numbers"],
  parts: [
    { name: "Stat", slot: "stat", description: "Root." },
    { name: "StatLabel", slot: "stat-label", description: "What is measured, in mono overline." },
    { name: "StatValue", slot: "stat-value", description: "The figure, with tabular digits." },
    { name: "StatDelta", slot: "stat-delta", description: "Change with arrow and words; colour says good or bad news." },
    { name: "StatDescription", slot: "stat-description", description: "Context." },
    { name: "StatSparkline", slot: "stat-sparkline", description: "A small line of recent values; the end point can be highlighted." },
  ],
  variants: [],
  props: [
    { name: "value", type: "number", description: "StatDelta: signed change (0.12 = +12%)." },
    { name: "upIsGood", type: "boolean", default: "true", description: "StatDelta: false for cost, latency, error rate." },
    { name: "format", type: "(abs: number) => string", description: "StatDelta: how to print the magnitude." },
    { name: "period", type: "string", description: "StatDelta: \"vs last week\"." },
    { name: "data", type: "number[]", description: "StatSparkline values." },
    { name: "highlight", type: "boolean", default: "false", description: "StatSparkline: vermilion end point, when this figure needs a person." },
    { name: "label", type: "string", description: "StatSparkline: text alternative; omit to keep it decorative." },
  ],
  states: ["data-direction=up|down|flat", "data-trend=good|bad|neutral"],
  tokens: ["foreground", "muted-foreground", "success", "destructive", "chart-2", "primary", "font-mono", "text-heading-2"],
  motion: [],
  accessibility: {
    keyboard: [],
    notes: ["The delta says \"Up\" or \"Down\" to screen readers; colour only signals good or bad news.", "The sparkline is decorative unless labelled."],
  },
  registryDependencies: ["utils", "icons"],
  dependencies: [],
  example: `<Stat>\n  <StatLabel>Spend, 7 days</StatLabel>\n  <StatValue>$412.80</StatValue>\n  <StatDelta value={0.08} upIsGood={false} period="vs last week" />\n  <StatSparkline data={[52, 61, 58, 70, 64, 55, 59]} />\n</Stat>`,
});
