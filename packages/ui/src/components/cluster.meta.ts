import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Cluster",
  slug: "cluster",
  kind: "core",
  group: "Layout",
  summary: "A wrapping row of items of different widths (tags, chips, buttons, metadata) that flows onto new lines with even gaps.",
  use: ["Tags and filter chips", "Button groups that must wrap on phones", "Metadata rows: author · date · reading time"],
  avoid: ["One fixed line: use HStack", "Equal-width cells: use Grid"],
  parts: [{ name: "Cluster", slot: "cluster", description: "The wrapping flex row." }],
  variants: [],
  props: [
    { name: "gap | gapX | gapY", type: "Responsive<Space>", default: "2", description: "Space between items and lines." },
    { name: "align", type: "Responsive<FlexAlign>", default: '"center"', description: "Cross-axis alignment." },
    { name: "justify", type: "Responsive<FlexJustify>", description: "Main-axis distribution." },
    { name: "as / asChild", type: "React.ElementType / boolean", default: '"div"', description: "Use ul for lists of tags or links." },
  ],
  states: [],
  tokens: ["spacing"],
  motion: [],
  accessibility: { keyboard: [], notes: ["Render as ul with li children when the items are a list."] },
  registryDependencies: ["utils", "slot", "box", "flex"],
  dependencies: [],
  example: `<Cluster as="ul" gap={2}>\n  <li>Linen</li>\n  <li>Oak</li>\n  <li>Made in Porto</li>\n</Cluster>`,
});
