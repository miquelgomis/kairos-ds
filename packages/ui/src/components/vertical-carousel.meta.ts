import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Vertical Carousel",
  slug: "vertical-carousel",
  kind: "core",
  group: "Media",
  summary: "Slides stacked top to bottom with a nav column: Up and Down move a slide, the wheel moves one slide per gesture and hands scrolling back to the page at either end.",
  use: ["Feature walkthroughs beside a product shot", "Short video reels", "Tall product images on desktop"],
  avoid: ["Long reading content: let the page scroll", "Phones as the main target: vertical swipes fight page scrolling"],
  parts: [
    { name: "VerticalCarousel", slot: "vertical-carousel", description: "The region (orientation vertical)." },
    { name: "VerticalCarouselContent", slot: "vertical-carousel-frame", description: "Frame and track; give it a height." },
    { name: "VerticalCarouselItem", slot: "vertical-carousel-item", description: "A slide, named \"2 of 5\"." },
    { name: "VerticalCarouselNav", slot: "vertical-carousel-nav", description: "Previous, dots and next in a column." },
  ],
  variants: [],
  props: [
    { name: "label", type: "string", description: "Accessible name (required)." },
    { name: "wheel", type: "boolean", default: "true", description: "Move with the wheel or trackpad." },
    { name: "loop", type: "boolean", default: "false", description: "Wrap around." },
    { name: "height", type: "string", default: "\"h-96\"", description: "VerticalCarouselContent: Tailwind height class." },
    { name: "dots", type: "boolean", default: "true", description: "VerticalCarouselNav: show dots." },
  ],
  states: ["data-orientation=vertical", "data-wheel", "data-state=active|inactive (item)"],
  tokens: ["border", "foreground", "accent", "ring"],
  motion: ["press", "morph"],
  accessibility: {
    role: "region (carousel) with group (slide) children",
    keyboard: [
      { keys: "Up / Down", action: "Previous / next slide from anywhere inside" },
      { keys: "Tab", action: "Previous button, dots (current), next button, then slide content" },
    ],
    notes: ["The wheel is only captured while there is a slide to move to, so it never traps page scrolling.", "One slide per wheel gesture, however long the trackpad's inertia runs."],
  },
  registryDependencies: ["utils", "carousel", "carousel-dots"],
  dependencies: ["embla-carousel-react"],
  example: `<VerticalCarousel label="How it works">\n  <VerticalCarouselContent height="h-[28rem]">\n    {steps.map((s, i) => <VerticalCarouselItem key={s.id} index={i}>{s.body}</VerticalCarouselItem>)}\n  </VerticalCarouselContent>\n  <VerticalCarouselNav />\n</VerticalCarousel>`,
});
