import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "StatsSection",
  slug: "stats-section",
  kind: "core",
  group: "Marketing",
  summary: "A few measured facts, as a description list of large mono figures with labels and sources.",
  use: ["Company or product facts on a marketing page", "Results in a case study"],
  avoid: ["Live dashboards: use Stat", "Numbers without a source or a date"],
  parts: [
    { name: "StatsSection", slot: "stats-section", description: "Section and size container." },
    { name: "StatsSectionHeader / StatsSectionTitle / StatsSectionDescription", slot: "stats-section-header", description: "Heading block." },
    { name: "StatsSectionList", slot: "stats-section-list", description: "The description list." },
    { name: "StatsSectionItem", slot: "stats-section-item", description: "A label–value group." },
    { name: "StatsSectionLabel", slot: "stats-section-label", description: "The dt; drawn under the value." },
    { name: "StatsSectionValue", slot: "stats-section-value", description: "The dd figure, mono and tabular." },
    { name: "StatsSectionSource", slot: "stats-section-source", description: "Where the figure comes from, and when." },
  ],
  variants: [{ name: "columns", values: ["2", "3", "4"], default: "4", description: "On StatsSectionList." }],
  props: [{ name: "contained", type: "boolean", default: "true", description: "Constrain to max-w-7xl." }],
  states: [],
  tokens: ["foreground", "muted-foreground", "border", "font-mono", "text-display", "text-heading-1"],
  motion: [],
  accessibility: {
    role: "region with a description list",
    keyboard: [],
    notes: ["Source order is label then value, so screen readers say \"Teams using it: 4,200\"; the value is drawn first."],
  },
  registryDependencies: ["utils"],
  dependencies: [],
  example: `<StatsSection>\n  <StatsSectionList>\n    <StatsSectionItem>\n      <StatsSectionLabel>Teams in production</StatsSectionLabel>\n      <StatsSectionValue>4,200</StatsSectionValue>\n      <StatsSectionSource>Dec 2026</StatsSectionSource>\n    </StatsSectionItem>\n  </StatsSectionList>\n</StatsSection>`,
});
