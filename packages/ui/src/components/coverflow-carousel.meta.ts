import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Coverflow Carousel",
  slug: "coverflow-carousel",
  kind: "core",
  group: "Media",
  summary: "A centred carousel where the current slide stands forward and its neighbours step back, smaller and dimmer, following a drag frame by frame. A plain carousel under reduced motion.",
  use: ["Album, book or poster covers", "Choosing one design among several", "Portfolio highlights"],
  avoid: ["Text-heavy cards: the side cards are dimmed", "More than about 12 items", "Anything where the 3D effect is the point rather than the content"],
  parts: [
    { name: "CoverflowCarousel", slot: "coverflow-carousel", description: "The region; centred, optional loop." },
    { name: "CoverflowCarouselContent", slot: "carousel-content", description: "The track; writes each slide's distance from the centre." },
    { name: "CoverflowCarouselItem", slot: "coverflow-carousel-item", description: "A slide cell (72% → 52% → 40% of the width)." },
    { name: "CoverflowCarouselItem (card)", slot: "coverflow-carousel-card", description: "The scaled, dimmed (and with depth=deep, turned) face." },
  ],
  variants: [{ name: "depth", values: ["subtle", "deep"], default: "subtle", description: "Scale and dim, or also turn the side slides up to 24°." }],
  props: [
    { name: "label", type: "string", description: "Accessible name (required)." },
    { name: "depth", type: "\"subtle\" | \"deep\"", default: "\"subtle\"", description: "Strength of the effect." },
    { name: "loop", type: "boolean", default: "false", description: "Wrap around." },
    { name: "direction", type: "\"ltr\" | \"rtl\"", description: "Reading direction; detected when omitted." },
    { name: "labels", type: "Partial<CarouselLabels>", description: "Words of the carousel, for translation (passed to Carousel): role descriptions, card names \"3 of 12\", Previous / Next; numbers arrive formatted in the locale. Defaults in defaultCarouselLabels." },
  ],
  states: ["data-depth", "data-effect=on|off (slide)", "--cf-d / --cf-a (signed / absolute distance from centre)", "data-state=active|inactive"],
  tokens: ["foreground", "border", "accent", "ring"],
  motion: ["press"],
  accessibility: {
    role: "region (carousel) with group (slide) children",
    keyboard: [
      { keys: "Left / Right", action: "Previous / next slide" },
      { keys: "Tab", action: "Moves through content in slides; focused slides centre themselves" },
    ],
    notes: ["Side slides never drop below 55% opacity and are never blurred, so they stay legible.", "Under data-motion=\"reduced|off\" or the OS setting the scale, dim and turn are removed entirely.", "The effect is driven by scroll position, not by a timed animation."],
  },
  registryDependencies: ["utils", "carousel", "carousel-autoplay", "card-carousel"],
  dependencies: ["embla-carousel-react"],
  example: `<CoverflowCarousel label="Covers" depth="deep" loop>\n  <CoverflowCarouselContent>\n    {covers.map((c, i) => <CoverflowCarouselItem key={c.id} index={i}><img src={c.src} alt={c.title} /></CoverflowCarouselItem>)}\n  </CoverflowCarouselContent>\n  <CarouselControls className="justify-center" />\n</CoverflowCarousel>`,
});
