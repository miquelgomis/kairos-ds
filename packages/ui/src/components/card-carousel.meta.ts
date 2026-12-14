import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Card Carousel",
  slug: "card-carousel",
  kind: "core",
  group: "Media",
  summary: "A row of cards that pages sideways: one per view on phones, two on tablets, three or four on desktops, with the next card peeking in. Infinite loop and variable-width cards by prop.",
  use: ["Related articles, case studies, plans, team members", "Testimonials and quotes in a row", "Tags or chips of varied widths (variableWidth)"],
  avoid: ["Content people must compare side by side: use a grid", "Primary navigation", "Products: use Product Carousel (same component, commerce defaults)"],
  parts: [
    { name: "CardCarousel", slot: "card-carousel", description: "The region; sets cards per view, peek, align, loop and gap." },
    { name: "CardCarouselContent", slot: "carousel-content", description: "The track (inside carousel-viewport)." },
    { name: "CardCarouselItem", slot: "card-carousel-item", description: "A card's cell; named \"3 of 12\"; data-state=in-view|out-of-view." },
    { name: "CardCarouselHeader", slot: "card-carousel-header", description: "Title and controls on one line." },
    { name: "CardCarouselTitle", slot: "card-carousel-title", description: "Heading (level 2–4)." },
    { name: "CardCarouselNav", slot: "card-carousel-nav", description: "Compact previous/next; hidden when everything fits." },
    { name: "CardCarouselProgress", slot: "carousel-progress", description: "Track following the scroll position." },
  ],
  variants: [
    { name: "align", values: ["start", "center"], default: "start" },
    { name: "gap", values: ["sm", "md", "lg"], default: "md" },
  ],
  props: [
    { name: "label", type: "string", description: "Accessible name (required)." },
    { name: "perView", type: "number | { base, sm, md, lg, xl }", default: "{ base: 1, sm: 2, lg: 3, xl: 4 }", description: "Cards per view per breakpoint; fractions allowed." },
    { name: "peek", type: "boolean | string", default: "true", description: "Show part of the next card (12%, or any CSS length)." },
    { name: "align", type: "\"start\" | \"center\"", default: "\"start\"", description: "Where cards settle." },
    { name: "loop", type: "boolean", default: "false", description: "Infinite loop." },
    { name: "variableWidth", type: "boolean", default: "false", description: "Cards size to their content (free scrolling)." },
    { name: "dragFree", type: "boolean", description: "Momentum scrolling instead of settling. Default true with variableWidth." },
    { name: "direction", type: "\"ltr\" | \"rtl\"", description: "Reading direction; detected from the DOM when omitted." },
    { name: "opts", type: "EmblaOptionsType", description: "Extra Embla options." },
  ],
  states: ["data-align", "data-variable-width", "data-state=in-view|out-of-view (item)", "data-state=fits|scrollable (nav)"],
  tokens: ["border", "foreground", "accent", "ring", "font-display", "text-heading-3"],
  motion: ["press"],
  accessibility: {
    role: "region (carousel) with group (slide) children",
    keyboard: [
      { keys: "Left / Right", action: "Previous / next page from anywhere inside; mirrored in RTL" },
      { keys: "Tab", action: "Moves through the cards' links; a focused card scrolls into view" },
    ],
    notes: ["Cards are named by their position among all cards (\"3 of 12\"), not by page.", "Nothing is hidden from Tab: off-screen cards scroll in when focused.", "Card widths come from CSS, so there is no layout shift on load."],
  },
  registryDependencies: ["utils", "carousel", "carousel-dots"],
  dependencies: ["embla-carousel-react"],
  example: `<CardCarousel label="Case studies" perView={{ base: 1, md: 2, xl: 3 }}>\n  <CardCarouselHeader>\n    <CardCarouselTitle>Case studies</CardCarouselTitle>\n    <CardCarouselNav />\n  </CardCarouselHeader>\n  <CardCarouselContent>\n    {studies.map((s, i) => <CardCarouselItem key={s.id} index={i}><Card>…</Card></CardCarouselItem>)}\n  </CardCarouselContent>\n  <CardCarouselProgress />\n</CardCarousel>`,
});
