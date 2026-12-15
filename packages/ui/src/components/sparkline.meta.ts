import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Sparkline",
  slug: "sparkline",
  kind: "core",
  group: "Data display",
  summary: "A tiny line, area or bar chart with no axes for tables, stat tiles and lists: it shows the shape, the number beside it shows the size.",
  use: ["The last 14 days next to a figure in a Stat or ChartCard", "A trend column in a DataTable", "Win and loss bars per row"],
  avoid: ["When the reader needs values or dates: use LineChart or BarChart", "As the only carrier of a number: put the value beside it"],
  parts: [
    { name: "Sparkline", slot: "sparkline", description: "The chart, role=img with a generated summary." },
    { name: "Sparkline point", slot: "sparkline-point", description: "The latest point, an HTML dot so it stays round when stretched." },
  ],
  variants: [
    { name: "variant", values: ["line", "area", "bar"], default: "line" },
    { name: "tone", values: ["pine", "blue", "green", "sun", "pink", "muted", "ink", "success", "warning", "danger", "info"], default: "pine" },
  ],
  props: [
    { name: "data", type: "number[] | object[]", description: "Values oldest first (compatible with StatSparkline's data)." },
    { name: "dataKey", type: "string", default: "\"value\"", description: "Field to read from objects." },
    { name: "highlight", type: "boolean", default: "false", description: "Latest point or bar in the highlight tone: only when the figure needs a person." },
    { name: "label", type: "string", description: "What it is: \"Spend, last 14 days\". Read before the summary." },
    { name: "decorative", type: "boolean", default: "false", description: "Hide it from assistive tech when the value beside it says everything." },
    { name: "reference", type: "number", description: "A dashed level (a target, yesterday)." },
    { name: "valueFormatter / format", type: "function / preset", description: "Formats the values in the summary." },
  ],
  states: ["data-variant"],
  tokens: ["chart-2", "chart-1", "card", "muted-foreground"],
  motion: [],
  accessibility: {
    role: "img",
    keyboard: [],
    notes: [
      "Its name is generated from the values: \"Spend, last 14 days: 14 points, up from $212 to $412, high $430, low $198\". No data table: the summary holds every number a sparkline can show.",
      "Pass decorative when the surrounding text already states the trend.",
    ],
  },
  registryDependencies: ["utils", "chart-core", "locale-provider"],
  dependencies: [],
  example: `<Sparkline data={[212, 230, 198, 260, 301, 288, 412]} label="Spend, last 7 days" format="currency" variant="area" />`,
});
