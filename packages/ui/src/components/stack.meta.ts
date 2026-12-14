import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Stack",
  slug: "stack",
  kind: "core",
  group: "Layout",
  summary: "Children in one line with even spacing, vertical by default, with optional hairline dividers that follow the axis even when it changes per breakpoint.",
  use: ["Form fields, settings rows, card contents, sidebars", "A row on wide screens that becomes a column on phones", "Lists with dividers between items"],
  avoid: ["Items that should wrap onto several lines: use Cluster", "Two-dimensional layouts: use Grid"],
  parts: [
    { name: "Stack", slot: "stack", description: "The flex container." },
    { name: "HStack", slot: "hstack", description: "Horizontal Stack, centred on the cross axis." },
    { name: "VStack", slot: "vstack", description: "Vertical Stack." },
    { name: "(divider)", slot: "stack-divider", description: "Inserted between children when divider is true; an <li> inside lists." },
  ],
  variants: [],
  props: [
    { name: "direction", type: 'Responsive<"column" | "row" | "column-reverse" | "row-reverse">', default: '"column"', description: "Axis per breakpoint." },
    { name: "gap", type: "Responsive<Space>", default: "4", description: "Space between children." },
    { name: "divider", type: "boolean | ReactNode", default: "false", description: "A rule between children, or your own node." },
    { name: "align | justify | wrap | p | px | py", type: "Responsive<…>", description: "As in Flex." },
    { name: "as / asChild", type: "React.ElementType / boolean", default: '"div"', description: "Polymorphism. With ul/ol, dividers render as list items." },
  ],
  states: [],
  tokens: ["spacing", "border"],
  motion: [],
  accessibility: { keyboard: [], notes: ["Dividers are aria-hidden (role none in lists), so list item counts stay right."] },
  registryDependencies: ["utils", "slot", "box", "flex"],
  dependencies: [],
  example: `<Stack gap={3} divider>\n  <p>Shipping</p>\n  <p>Returns</p>\n  <p>Warranty</p>\n</Stack>`,
});
