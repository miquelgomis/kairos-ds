import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "ProductGrid",
  slug: "product-grid",
  kind: "core",
  group: "Commerce",
  summary: "A responsive list of product cards with a result header, loading skeletons in the cards' exact shape, and an empty state.",
  use: ["Category pages, search results, collections"],
  avoid: ["Mixed editorial layouts: use Grid", "Horizontal rails: use Carousel"],
  parts: [
    { name: "ProductGrid", slot: "product-grid", description: "The list; aria-busy while loading." },
    { name: "ProductGridItem", slot: "product-grid-item", description: "One cell." },
    { name: "ProductGridSkeleton", slot: "product-grid-skeleton", description: "Placeholder cells shaped like vertical ProductCards." },
    { name: "ProductGridEmpty", slot: "product-grid-empty", description: "Nothing matched, with one way out." },
    { name: "ProductGridHeader", slot: "product-grid-header", description: "Result count (status) and controls." },
  ],
  variants: [{ name: "columns", values: ["auto", "2", "3", "4", "5", "6"], default: "auto" }],
  props: [
    { name: "ProductGridEmpty.icon", type: "ReactNode", description: "Replace the search glass. Any icon source: lucide, heroicons, an inline SVG, an icon font span with data-icon, an <img>." },
    { name: "minItemWidth", type: "string", default: "\"13rem\"", description: "Narrowest card for auto columns." },
    { name: "loading", type: "boolean", default: "false", description: "Sets aria-busy." },
    { name: "label", type: "string", default: "\"Products\"", description: "Accessible name." },
    { name: "ProductGridSkeleton.count / ratio", type: "number", default: "8 / 0.8", description: "Placeholders and image ratio." },
    { name: "ProductGridHeader.count", type: "number", description: "Results, announced politely." },
    { name: "ProductGridHeader.labels", type: "Partial<ProductGridHeaderLabels>", description: "results(count, formatted): \"2 results\", for translation and plurals; the number is formatted in the locale." },
  ],
  states: ["data-columns", "aria-busy"],
  tokens: ["border", "muted-foreground", "foreground", "radius-2xl"],
  motion: ["enter-content", "loading"],
  accessibility: {
    role: "list",
    keyboard: [],
    notes: ["Skeletons are aria-hidden; loading is stated once with aria-busy.", "The result count is a status region, so filter changes are announced once."],
  },
  registryDependencies: ["utils", "locale-provider", "icons", "empty-state", "skeleton"],
  dependencies: [],
  example: `<ProductGridHeader count={24}><SortSelect /></ProductGridHeader>\n<ProductGrid loading={loading}>\n  {loading ? <ProductGridSkeleton count={8} /> : products.map((p) => <ProductGridItem key={p.id}><ProductCard>…</ProductCard></ProductGridItem>)}\n</ProductGrid>`,
});
