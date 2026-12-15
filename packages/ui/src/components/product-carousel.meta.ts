import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Product Carousel",
  slug: "product-carousel",
  kind: "core",
  group: "Commerce",
  summary: "A \"You may also like\" row: a heading, compact previous/next and ProductCards paging sideways, two per view on phones and up to five on wide screens.",
  use: ["Cross-sells on product and cart pages", "Recently viewed", "Collections on a home page"],
  avoid: ["Search results and category pages: use Product Grid", "More than about 20 products: link to the collection instead"],
  parts: [
    { name: "ProductCarousel", slot: "product-carousel", description: "Heading, nav, track and scroll progress." },
    { name: "ProductCarouselItem", slot: "product-carousel-item", description: "A product's cell; put a ProductCard inside." },
  ],
  variants: [],
  props: [
    { name: "title", type: "string", default: "\"You may also like\"", description: "Visible heading and accessible name." },
    { name: "headingLevel", type: "2 | 3 | 4", default: "2", description: "Heading level." },
    { name: "action", type: "ReactNode", description: "Link beside the title (\"Shop all\")." },
    { name: "perView", type: "CardsPerView", default: "{ base: 2, md: 3, lg: 4, xl: 5 }", description: "Products per view per breakpoint." },
    { name: "showProgress", type: "boolean", default: "true", description: "Scroll track under the row." },
    { name: "…CardCarouselProps", type: "", description: "peek, loop, align, gap, direction, opts." },
  ],
  states: ["data-state=in-view|out-of-view (item)", "data-state=fits|scrollable (nav)"],
  tokens: ["border", "foreground", "accent", "ring", "font-display", "text-heading-3"],
  motion: ["press"],
  accessibility: {
    role: "region (carousel) labelled by its heading",
    keyboard: [
      { keys: "Left / Right", action: "Previous / next page" },
      { keys: "Tab", action: "Each card's link and quick actions; focused cards scroll into view" },
    ],
    notes: ["The section is named by its visible heading.", "Products are named \"3 of 12\" as slides; the card title is the link.", "Images load lazily (ProductCardImage defaults to loading=\"lazy\")."],
  },
  registryDependencies: ["utils", "card-carousel"],
  dependencies: ["embla-carousel-react"],
  example: `<ProductCarousel title="You may also like" action={<Link href="/new">Shop new in</Link>}>\n  {products.map((p, i) => (\n    <ProductCarouselItem key={p.id} index={i}>\n      <ProductCard>\n        <ProductCardMedia><ProductCardImage src={p.image} alt={p.alt} /></ProductCardMedia>\n        <ProductCardBody><ProductCardTitle href={p.href}>{p.name}</ProductCardTitle><ProductCardPrice><Price amount={p.price} /></ProductCardPrice></ProductCardBody>\n      </ProductCard>\n    </ProductCarouselItem>\n  ))}\n</ProductCarousel>`,
});
