import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Container",
  slug: "container",
  kind: "core",
  group: "Layout",
  summary: "Centres content at a maximum width with responsive side gutters. Widths equal the breakpoint tokens, plus a reading measure.",
  use: ["The outer frame of a page or a section", "A reading column for articles (size=\"prose\")", "A CSS container for container breakpoints (query)"],
  avoid: ["Full-bleed bands: use Section (it contains its children for you)", "Spacing between siblings: use Stack"],
  parts: [{ name: "Container", slot: "container", description: "The centred frame. Exposes data-size." }],
  variants: [
    { name: "size", values: ["xs", "sm", "md", "lg", "xl", "2xl", "prose", "full"], default: "xl", description: "sm–2xl equal the breakpoints (40–96rem); xs 32rem; prose 68ch; full has no maximum." },
    { name: "gutter", values: ["none", "sm", "md", "lg"], default: "md", description: "Side padding; md grows 16 → 24 → 32px across sm and lg." },
  ],
  props: [
    { name: "as", type: "React.ElementType", default: '"div"', description: "Element to render (main, section…)." },
    { name: "asChild", type: "boolean", default: "false", description: "Merge onto the single child." },
    { name: "query", type: "boolean", default: "false", description: "Make it a CSS container so children can use @sm…@2xl breakpoints." },
  ],
  states: ["data-size"],
  tokens: ["spacing"],
  motion: [],
  accessibility: { keyboard: [], notes: ["Purely presentational; render it as main or section when it is the landmark."] },
  registryDependencies: ["utils", "slot"],
  dependencies: ["class-variance-authority"],
  example: `<Container as="main" size="lg">\n  <h1>Orders</h1>\n</Container>`,
});
