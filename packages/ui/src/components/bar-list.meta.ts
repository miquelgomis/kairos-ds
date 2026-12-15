import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Bar list",
  slug: "bar-list",
  kind: "core",
  group: "Data display",
  summary: "Ranked rows with a bar behind each name and the value at the end, like top pages or referrers. Plain HTML: rows can be links or buttons.",
  use: ["Top pages, referrers, countries", "Best-selling products", "Most used tools by an agent"],
  avoid: ["Change over time: use BarChart or LineChart", "Parts of a whole at a glance: use DonutChart"],
  parts: [
    { name: "BarList", slot: "bar-list", description: "The list and the optional expand button." },
    { name: "BarList item", slot: "bar-list-item", description: "One row (a link, a button or static)." },
    { name: "BarList bar", slot: "bar-list-bar", description: "The wash behind the name, sized to the value." },
    { name: "BarList name / value", slot: "bar-list-name", description: "The name and the value (bar-list-value)." },
    { name: "BarList toggle", slot: "bar-list-toggle", description: "Shows the rows past limit." },
  ],
  variants: [{ name: "sort", values: ["descending", "ascending", "none"], default: "descending" }],
  props: [
    { name: "items", type: "{ name; value; href?; icon?; key? }[]", description: "Rows." },
    { name: "valueFormatter / format", type: "function / preset", description: "Value formatting through LocaleProvider." },
    { name: "showShare", type: "boolean", default: "false", description: "Each row's share of the total." },
    { name: "tone", type: "ChartTone", default: "\"pine\"", description: "Tone of the bars." },
    { name: "limit", type: "number", description: "Rows shown before \"Show all\"." },
    { name: "onItemSelect", type: "(item) => void", description: "Rows without href become buttons." },
    { name: "renderLink", type: "(item, children) => ReactElement", description: "Render row links with your router's Link." },
    { name: "aria-label", type: "string", description: "Name of the list: \"Top pages\"." },
    { name: "labels", type: "Partial<BarListLabels>", description: "Every string, for translation: Show all n / Show fewer (showAllLabel wins). Defaults in defaultBarListLabels." },
  ],
  states: ["aria-expanded on the toggle"],
  tokens: ["chart-2", "foreground", "muted-foreground", "accent", "accent-foreground", "ring"],
  motion: ["motion-layout", "motion-hover", "pressable"],
  accessibility: {
    role: "list",
    keyboard: [
      { keys: "Tab", action: "Moves through linked or selectable rows, then the toggle" },
      { keys: "Enter / Space", action: "Opens a row link or selects a row" },
    ],
    notes: ["Names and values are text, so the list itself is the accessible table; bars are decorative."],
  },
  registryDependencies: ["utils", "format", "chart-core", "slot", "locale-provider"],
  dependencies: [],
  example: `<BarList\n  aria-label="Top pages"\n  items={[{ name: "/pricing", value: 18420, href: "/pricing" }, { name: "/docs/agents", value: 9310 }]}\n  format="compact"\n  showShare\n/>`,
});
