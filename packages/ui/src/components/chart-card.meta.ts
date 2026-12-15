import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Chart card",
  slug: "chart-card",
  kind: "core",
  group: "Data display",
  summary: "A card that frames one chart: the metric's name, its value and change, a slot for a period select, the chart and a footer.",
  use: ["Dashboard tiles: MRR, orders, token spend", "A chart with the number it explains"],
  avoid: ["A figure without a chart: use Stat", "Filters that scope several charts: put them in one row above the cards"],
  parts: [
    { name: "ChartCard", slot: "chart-card", description: "The card (a Card; takes its variant and size)." },
    { name: "ChartCardHeader", slot: "chart-card-header", description: "Title block, with actions at the end." },
    { name: "ChartCardTitle", slot: "chart-card-title", description: "The metric's name (h3)." },
    { name: "ChartCardDescription", slot: "chart-card-description", description: "What is counted and for which period." },
    { name: "ChartCardValue", slot: "chart-card-value", description: "The headline figure, with the delta on its baseline." },
    { name: "ChartCardDelta", slot: "chart-card-delta", description: "Change with an arrow and words; colour says good or bad." },
    { name: "ChartCardActions", slot: "chart-card-actions", description: "A period select or segmented control." },
    { name: "ChartCardContent", slot: "chart-card-content", description: "The chart." },
    { name: "ChartCardFooter", slot: "chart-card-footer", description: "Source, update time, a link." },
  ],
  variants: [
    { name: "variant", values: ["outline", "elevated", "filled", "ghost"], default: "outline", description: "From Card." },
    { name: "size", values: ["sm", "md", "lg"], default: "md", description: "From Card." },
  ],
  props: [
    { name: "ChartCardDelta value", type: "number", description: "Signed change as a ratio: 0.12 for +12%." },
    { name: "ChartCardDelta upIsGood", type: "boolean", default: "true", description: "false for cost, churn, latency." },
    { name: "ChartCardDelta period", type: "string", description: "The comparison: \"vs last month\"." },
    { name: "ChartCardDelta format", type: "(abs: number) => string", description: "Print the magnitude yourself." },
    { name: "ChartCardDelta.labels", type: "Partial<ChartCardDeltaLabels>", description: "The direction read before the change (up, down, flat), for translation. Defaults in defaultChartCardDeltaLabels." },
  ],
  states: ["data-direction=up|down|flat", "data-trend=good|bad|neutral (delta)"],
  tokens: ["card", "border", "foreground", "muted-foreground", "success", "destructive"],
  motion: [],
  accessibility: {
    keyboard: [],
    notes: ["The title is an h3; the delta's direction is read in words (\"Up 12% vs last month\"), never by colour alone."],
  },
  registryDependencies: ["utils", "format", "card", "icons", "locale-provider"],
  dependencies: [],
  example: `<ChartCard>\n  <ChartCardHeader>\n    <ChartCardTitle>Monthly recurring revenue</ChartCardTitle>\n    <ChartCardValue>\n      $48,200 <ChartCardDelta value={0.064} period="vs November" />\n    </ChartCardValue>\n  </ChartCardHeader>\n  <ChartCardContent>\n    <LineChart data={months} index="month" series={{ mrr: { label: "MRR" } }} format="currency" height={180} />\n  </ChartCardContent>\n</ChartCard>`,
});
