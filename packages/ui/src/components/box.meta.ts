import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Box",
  slug: "box",
  kind: "core",
  group: "Layout",
  summary: "The polymorphic base of the layout system: one element with responsive padding, an optional surface and the element you choose.",
  use: [
    "A padded, semantic element (section, article, aside, li) without writing classes",
    "A tinted or bordered panel inside a layout",
    "Building your own layout primitive on the shared responsive engine (layoutTables, responsiveLayout)",
  ],
  avoid: [
    "Spacing siblings: use Stack, Cluster or Grid",
    "Centring a page: use Container",
    "A titled surface with header and footer: use Card",
  ],
  parts: [{ name: "Box", slot: "box", description: "The element. Renders `as` (default div) or its child with asChild." }],
  variants: [
    { name: "surface", values: ["none", "background", "card", "muted", "raised"], default: "none", description: "Background and text colour pair." },
    { name: "rounded", values: ["none", "sm", "md", "lg", "xl", "2xl", "3xl", "full"], default: "none" },
  ],
  props: [
    { name: "as", type: "React.ElementType", default: '"div"', description: "Element to render." },
    { name: "asChild", type: "boolean", default: "false", description: "Merge onto the single child." },
    { name: "p | px | py", type: "Responsive<Space>", description: 'Padding on the spacing scale, per breakpoint: `p={{ base: 4, md: 8 }}`. Numbers are multiples of --spacing (density applies); strings pass through ("2rem").' },
    { name: "border", type: "boolean", default: "false", description: "Hairline border." },
  ],
  states: [],
  tokens: ["background", "foreground", "card", "card-foreground", "muted", "raised", "border", "spacing", "radius-sm", "radius-md", "radius-lg", "radius-xl"],
  motion: [],
  accessibility: {
    keyboard: [],
    notes: ["Choose the element with `as` so landmarks and lists stay meaningful; Box adds no role of its own."],
  },
  registryDependencies: ["utils", "slot"],
  dependencies: [],
  example: `<Box as="aside" p={{ base: 4, md: 6 }} surface="muted" rounded="lg">\n  Free shipping on orders over €50.\n</Box>`,
});
