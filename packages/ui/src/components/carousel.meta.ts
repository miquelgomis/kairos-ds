import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Carousel",
  slug: "carousel",
  kind: "core",
  group: "Data display",
  summary: "Slides moved one at a time with buttons, arrow keys or drag, and a counter that says where you are.",
  use: ["Comparing generated variants one by one", "Product images", "Onboarding cards"],
  avoid: ["Content people must see all of: lay it out in a grid", "Auto-rotating banners: they hide content and steal attention"],
  parts: [
    { name: "Carousel", slot: "carousel", description: "Region with aria-roledescription=\"carousel\"." },
    { name: "CarouselContent", slot: "carousel-content", description: "The track, inside carousel-viewport." },
    { name: "CarouselItem", slot: "carousel-item", description: "A slide; pass index to name it \"2 of 5\"." },
    { name: "CarouselPrevious", slot: "carousel-previous", description: "Previous button." },
    { name: "CarouselNext", slot: "carousel-next", description: "Next button." },
    { name: "CarouselCounter", slot: "carousel-counter", description: "\"2 / 5\" with tabular figures, a polite live region." },
    { name: "CarouselControls", slot: "carousel-controls", description: "Previous, counter and next on one line." },
  ],
  variants: [{ name: "orientation", values: ["horizontal", "vertical"], default: "horizontal" }],
  props: [
    { name: "label", type: "string", description: "Accessible name (required)." },
    { name: "opts", type: "EmblaOptionsType", description: "Embla options (loop, align…)." },
    { name: "plugins", type: "EmblaPluginType[]", description: "Embla plugins." },
    { name: "direction", type: "\"ltr\" | \"rtl\"", description: "Reading direction. Default: opts.direction, then the dir prop, then the closest dir attribute (ancestor or <html>), read after mount. Exposed as data-direction." },
    { name: "setApi", type: "(api) => void", description: "Receive the Embla API." },
    { name: "index", type: "number", description: "CarouselItem: zero-based position." },
    { name: "labels", type: "Partial<CarouselLabels>", description: "Words of the carousel and its parts, for translation: role descriptions, slide names, Previous / Next and the counter; numbers arrive formatted in the locale. Defaults in defaultCarouselLabels." },
  ],
  states: ["data-orientation", "data-direction", "data-state=active|inactive (item)", "aria-disabled (buttons at the ends)"],
  tokens: ["border", "accent", "foreground", "muted-foreground", "ring"],
  motion: ["press"],
  accessibility: {
    role: "region (carousel)",
    keyboard: [
      { keys: "Left / Right arrow", action: "Previous / next slide (Up / Down when vertical), from anywhere inside the carousel" },
      { keys: "Tab", action: "Moves to the buttons and to content inside slides" },
    ],
    notes: ["Slides are groups named \"n of m\".", "End buttons stay focusable with aria-disabled.", "The counter announces the position after a change.", "In right-to-left pages the slides run right to left and the arrow keys follow.", "The root and viewport are min-w-0, so a carousel never widens a grid or flex parent."],
  },
  registryDependencies: ["utils", "icons", "button"],
  dependencies: ["embla-carousel-react"],
  example: `<Carousel label="Generated variants">\n  <CarouselContent>\n    {variants.map((v, i) => <CarouselItem key={v.id} index={i}>{v.preview}</CarouselItem>)}\n  </CarouselContent>\n  <CarouselControls />\n</Carousel>`,
});
