import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Grid",
  slug: "grid",
  kind: "core",
  group: "Layout",
  summary: "The grid system: 1–12 columns per breakpoint, auto-fit by minimum item width, and GridItem spans and starts per breakpoint. Viewport and container breakpoints, Tailwind v4 safe.",
  use: [
    "Page layouts: a 12-column grid with main content spanning 8 and a sidebar spanning 4",
    "Dashboards: KPI rows that go 1 → 2 → 4 columns",
    "Product and card grids, as a list (as=\"ul\")",
    "Grids that adapt to the space they get, not the screen (minItemWidth, or @md container breakpoints)",
  ],
  avoid: [
    "One line of items: use Stack or Cluster",
    "Bento mosaics as a substitute for structure (see VISION)",
    "Data with rows and columns that mean something: use Table",
  ],
  parts: [
    { name: "Grid", slot: "grid", description: "The grid container." },
    { name: "GridItem", slot: "grid-item", description: "A cell placed by span/start (and rowSpan/rowStart) per breakpoint." },
  ],
  variants: [
    { name: "autoFit", values: ["fill", "fit"], default: "fill", description: "With minItemWidth: keep empty tracks (fill) or stretch items (fit)." },
    { name: "flow", values: ["row", "column", "dense", "row-dense", "column-dense"], default: "row" },
  ],
  props: [
    { name: "cols", type: "Responsive<1…12 | \"none\" | string>", description: "Columns per breakpoint: `{ base: 1, md: 2, lg: 4 }`. Strings are grid-template-columns (\"16rem minmax(0,1fr)\")." },
    { name: "minItemWidth", type: "Responsive<Space>", description: "As many columns as fit, none narrower than this. Wins over cols where both are set." },
    { name: "rows", type: "Responsive<number | string>", description: "Equal rows, or grid-template-rows." },
    { name: "gap | gapX | gapY", type: "Responsive<Space>", default: "4", description: "Gutters on the spacing scale." },
    { name: "alignItems / justifyItems", type: '"start" | "center" | "end" | "stretch" (| "baseline")', default: '"stretch"', description: "Item alignment inside cells." },
    { name: "as / asChild", type: "React.ElementType / boolean", default: '"div"', description: "Polymorphism; ul/ol drop list markers." },
    { name: "GridItem span", type: 'Responsive<1…12 | "full" | "auto">', description: "Columns to span per breakpoint." },
    { name: "GridItem start", type: 'Responsive<1…13 | "auto">', description: "Start line per breakpoint." },
    { name: "GridItem rowSpan / rowStart", type: "Responsive<number | \"full\" | \"auto\">", description: "Row placement per breakpoint." },
  ],
  states: [],
  tokens: ["spacing"],
  motion: [],
  accessibility: {
    keyboard: [],
    notes: [
      "Placement never changes DOM order: keep the source in reading order so tab order and screen readers follow what people see.",
      "Breakpoint keys: base, sm, md, lg, xl, 2xl (viewport) and @sm, @md, @lg, @xl, @2xl (nearest @container).",
      "Every class is a static literal; values travel as CSS variables (--k-cols-md…), so Tailwind v4 sees all of them.",
    ],
  },
  registryDependencies: ["utils", "slot", "box"],
  dependencies: [],
  example: `<Grid cols={12} gap={{ base: 4, lg: 6 }}>\n  <GridItem span={{ base: "full", lg: 8 }}>Main</GridItem>\n  <GridItem span={{ base: "full", lg: 4 }}>Sidebar</GridItem>\n</Grid>\n\n<Grid as="ul" cols={{ base: 1, sm: 2, lg: 4 }}>\n  <li>Revenue</li>\n  <li>Orders</li>\n  <li>Conversion</li>\n  <li>Refunds</li>\n</Grid>`,
});
