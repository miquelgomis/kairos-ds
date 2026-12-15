import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Chart",
  slug: "chart",
  kind: "core",
  group: "Data display",
  summary:
    "The chart foundation: a validated token palette, textures, formatting and the accessible frame every Kairos chart shares, plus ChartContainer for hand-built Recharts charts.",
  use: [
    "A chart the ready-made ones do not cover: compose Recharts (imported from \"recharts\") inside ChartContainer",
    "Building your own chart with the shared frame: ChartFrame gives the summary, keyboard readout, data table toggle and states",
  ],
  avoid: [
    "Bars, lines, areas, donuts and the rest: use BarChart, LineChart, AreaChart, DonutChart… which already wire everything",
    "One number: use Stat or ChartCard with a Sparkline",
    "A ninth series: fold the tail into \"Other\"; the palette never generates hues",
    "Status tones (success, warning, danger, info) for ordinary series: they mean good or bad",
  ],
  parts: [
    { name: "ChartContainer", slot: "chart", description: "Sizes a Recharts chart and exposes --color-<key> per series from config." },
    { name: "ChartTooltip", slot: "chart-tooltip", description: "Recharts Tooltip; pass content={<ChartTooltipContent />}." },
    { name: "ChartTooltipContent", slot: "chart-tooltip", description: "Value first, series name after, a line key per row (chart-tooltip-item)." },
    { name: "ChartLegend", slot: "chart-legend", description: "Recharts Legend; pass content={<ChartLegendContent />}." },
    { name: "ChartLegendContent", slot: "chart-legend", description: "Swatches and labels (chart-legend-item)." },
    { name: "ChartFrame", slot: "chart-frame", description: "Accessible shell: role=img plot (chart-plot), live readout (chart-live), legend, table toggle (chart-table-toggle) and table (chart-table)." },
    { name: "ChartLegendList", slot: "chart-legend", description: "HTML legend with swatches that mirror the marks, optional values and shares." },
    { name: "ChartSwatch", slot: "chart-swatch", description: "A legend key: rect, line, dashed or point shape, with texture." },
    { name: "ChartPatterns", slot: "chart-patterns", description: "SVG textures, one per series, for fills that must not rest on colour alone." },
    { name: "ChartDataTable", slot: "chart-table", description: "The chart's numbers as a table." },
    { name: "ChartKeyboardCursor", slot: "chart-keyboard-cursor", description: "Keyboard focus mark inside a Recharts chart (band, line or point)." },
  ],
  variants: [
    {
      name: "tone",
      values: ["pine", "blue", "green", "sun", "pink", "highlight", "ink", "muted", "success", "warning", "danger", "info"],
      default: "categorical order",
      description: "Per series. Untoned series take pine → blue → green → sun → pink; slots 6–8 repeat the first hues with a texture.",
    },
    { name: "indicator", values: ["line", "dot", "dashed"], default: "line", description: "ChartTooltipContent key." },
  ],
  props: [
    { name: "config", type: "Record<string, { label, tone?, icon? }>", description: "ChartContainer: one entry per series key; draw with fill/stroke=\"var(--color-<key>)\"." },
    { name: "aria-label", type: "string", description: "What the chart shows." },
    { name: "initialDimension", type: "{ width, height }", description: "Size before measuring, for tests. It makes Recharts draw on the server, which breaks prerendering under Next.js cacheComponents: leave it out in apps." },
    { name: "valueFormatter / labelFormatter", type: "function", description: "ChartTooltipContent: format values and the heading." },
    { name: "showShare / showTotal", type: "boolean", description: "ChartTooltipContent: share of the row total, and a total row." },
    { name: "useChartFormatter(valueFormatter?, format?)", type: "hook", description: "One formatter from LocaleProvider: \"number\", \"compact\", \"percent\" (ratios), \"currency\" or Intl options." },
    { name: "describeChart(options)", type: "function", description: "Builds the spoken summary: \"Bar chart, revenue by month, highest Mar 12,400 €, lowest Aug 7,100 €\"." },
    { name: "sequentialColor(t) / divergingColor(t)", type: "function", description: "Token-derived scales for heatmaps: one hue, or two hues around a neutral midpoint." },
    { name: "ChartLabels / defaultChartLabels", type: "type / object", description: "Words of the frame and the generated summary. ChartFrame and describeChart take labels; every ready-made chart forwards its labels prop." },
  ],
  states: ["data-state=ready|refreshing|loading|empty (ChartFrame)", "data-active / data-inactive (legend item)"],
  tokens: ["chart-1", "chart-2", "chart-3", "chart-4", "chart-5", "foreground", "muted", "muted-foreground", "card", "border", "rule", "popover", "popover-foreground", "ring", "input", "accent", "success", "warning", "destructive", "info"],
  motion: ["motion-hover", "pressable"],
  accessibility: {
    role: "img",
    keyboard: [
      { keys: "Tab", action: "Focuses the plot (ChartFrame), then the \"Show data as table\" toggle, visible on focus" },
      { keys: "Arrow keys", action: "Move between data points; the tooltip follows and a live region reads the values" },
      { keys: "Home / End", action: "First / last point" },
      { keys: "Escape", action: "Clears the selection" },
    ],
    notes: [
      "The categorical order was validated with the dataviz palette checks on the card surface in both themes: adjacent pairs clear ΔE 10.9 (dark) and 11.4 (light) under protan and deutan simulation, 15.7 and 19.0 under normal vision.",
      "Past two series, fills get textures (ChartPatterns) and lines get end labels, so identity never rests on colour alone.",
      "Reduced motion (OS setting or data-motion) turns chart animation off.",
    ],
  },
  registryDependencies: ["utils", "format", "locale-provider", "chart-core"],
  dependencies: ["recharts"],
  example: `import { Bar, BarChart, XAxis } from "recharts";\n\nconst config = { spend: { label: "Spend" }, budget: { label: "Budget", tone: "highlight" } } satisfies ChartConfig;\n\n<ChartContainer config={config} aria-label="Daily token spend">\n  <BarChart data={days}>\n    <XAxis dataKey="day" />\n    <Bar dataKey="spend" fill="var(--color-spend)" radius={[4, 4, 0, 0]} />\n    <ChartTooltip content={<ChartTooltipContent />} />\n  </BarChart>\n</ChartContainer>`,
});
