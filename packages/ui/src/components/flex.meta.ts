import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Flex",
  slug: "flex",
  kind: "core",
  group: "Layout",
  summary: "The flexbox primitive with every axis responsive: direction, align, justify, wrap, gap and padding per breakpoint, plus FlexItem for grow, shrink and basis.",
  use: ["Layouts that need the raw axes: media objects, split headers, responsive row-to-column switches", "A child that must grow or keep its size (FlexItem)"],
  avoid: ["Evenly spaced siblings: use Stack", "Wrapping tags or buttons: use Cluster", "Two-dimensional layouts: use Grid"],
  parts: [
    { name: "Flex", slot: "flex", description: "The flex container." },
    { name: "FlexItem", slot: "flex-item", description: "A child with grow, shrink, basis and alignSelf; min-width 0 so text can truncate." },
  ],
  variants: [],
  props: [
    { name: "direction", type: 'Responsive<"row" | "column" | "row-reverse" | "column-reverse">', description: "Main axis per breakpoint." },
    { name: "align", type: 'Responsive<"start" | "center" | "end" | "stretch" | "baseline">', description: "align-items per breakpoint." },
    { name: "justify", type: 'Responsive<"start" | "center" | "end" | "between" | "around" | "evenly">', description: "justify-content per breakpoint." },
    { name: "wrap", type: 'Responsive<boolean | "reverse">', description: "flex-wrap per breakpoint." },
    { name: "gap | gapX | gapY", type: "Responsive<Space>", description: "Gaps on the spacing scale." },
    { name: "p | px | py", type: "Responsive<Space>", description: "Padding on the spacing scale." },
    { name: "inline", type: "boolean", default: "false", description: "inline-flex." },
    { name: "as / asChild", type: "React.ElementType / boolean", description: "Polymorphism." },
    { name: "FlexItem grow | shrink | basis | alignSelf", type: "boolean | number / Space | \"auto\" / align", description: "Flex child sizing." },
  ],
  states: [],
  tokens: ["spacing"],
  motion: [],
  accessibility: {
    keyboard: [],
    notes: ["Reversed directions change the visual order only; keep the DOM in reading and tab order."],
  },
  registryDependencies: ["utils", "slot", "box"],
  dependencies: [],
  example: `<Flex direction={{ base: "column", sm: "row" }} align={{ sm: "center" }} gap={4}>\n  <FlexItem grow>Order #1042 · 3 items</FlexItem>\n  <FlexItem shrink={false}>€128.00</FlexItem>\n</Flex>`,
});
