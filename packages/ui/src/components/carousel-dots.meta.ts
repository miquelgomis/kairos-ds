import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Carousel Dots",
  slug: "carousel-dots",
  kind: "core",
  group: "Media",
  summary: "Pagination for a carousel as a toolbar of buttons: dots, numbers or a segmented track, plus a continuous scroll track for free-scrolling rows.",
  use: ["Showing how many slides there are and jumping to one", "Short carousels (up to about 10 pages)", "CarouselProgress: long or free-scrolling rows of cards"],
  avoid: ["Dozens of slides: use the counter or thumbnails", "As the only navigation on touch: keep Previous/Next"],
  parts: [
    { name: "CarouselDots", slot: "carousel-dots", description: "Toolbar (role=toolbar) with one button per snap (page)." },
    { name: "CarouselDots (mark)", slot: "carousel-dot", description: "Each mark; data-state=active|past|future." },
    { name: "CarouselProgress", slot: "carousel-progress", description: "Decorative track that follows the scroll position." },
  ],
  variants: [{ name: "variant", values: ["dots", "numbers", "progress"], default: "dots", description: "Marks (the current one a pink pill), 01 02 03 with the pink underline, or a segmented track filled to the current slide." }],
  props: [
    { name: "variant", type: "\"dots\" | \"numbers\" | \"progress\"", default: "\"dots\"", description: "Look of the marks." },
    { name: "getLabel", type: "(index, count) => string", default: "Slide n of m", description: "Name of each mark." },
    { name: "label", type: "string", default: "\"Choose slide\"", description: "Name of the toolbar." },
  ],
  states: ["data-variant", "data-state=active|past|future (mark)", "aria-current=true (current mark)", "data-state=scrollable|static (progress)"],
  tokens: ["foreground", "primary", "muted-foreground", "ring"],
  motion: ["morph", "release", "layout", "hover"],
  accessibility: {
    role: "toolbar / button (aria-current)",
    keyboard: [
      { keys: "Tab", action: "Lands on the current mark only (roving tabindex)" },
      { keys: "Left / Right (Up / Down when vertical)", action: "Select the previous / next slide and move focus; wraps; mirrored in RTL" },
      { keys: "Home / End", action: "First / last slide" },
    ],
    notes: ["Marks are buttons named \"Slide 3 of 8\", the current one aria-current=true: no tab panel stands behind them, so they are not tabs.", "Follows the carousel's orientation.", "CarouselProgress is aria-hidden; the counter or marks carry the position.", "Renders nothing with fewer than two pages."],
  },
  registryDependencies: ["utils", "carousel"],
  dependencies: ["embla-carousel-react"],
  example: `<Carousel label="Plans">\n  <CarouselContent>…</CarouselContent>\n  <div className="mt-3 flex items-center justify-between">\n    <CarouselDots variant="numbers" />\n    <div className="flex gap-2"><CarouselPrevious /><CarouselNext /></div>\n  </div>\n</Carousel>`,
});
