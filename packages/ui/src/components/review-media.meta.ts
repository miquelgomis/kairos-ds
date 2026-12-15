import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "ReviewMedia",
  slug: "review-media",
  kind: "core",
  group: "Reviews",
  summary: "Photos people attached to their reviews, as a scrolling strip or grid that opens the full-screen lightbox, with a +n tile.",
  use: ["\"Customer photos\" above product reviews", "Guest photos on stay and place pages"],
  avoid: ["The seller's own product photos: use ProductGallery", "Photos of one review: use ReviewPhotos"],
  parts: [{ name: "ReviewMedia", slot: "review-media", description: "Section with heading, count and thumbnails." }],
  variants: [{ name: "layout", values: ["strip", "grid"], default: "strip" }],
  props: [
    { name: "photos", type: "{ src, alt, caption?, credit? }[]", description: "credit becomes the caption in the viewer." },
    { name: "max / total", type: "number", default: "6", description: "Thumbnails before +n; the full count when more are on the server." },
    { name: "onShowAll", type: "() => void", description: "Last tile action when not all photos are loaded." },
    { name: "labels", type: "Partial<ReviewMediaLabels>", description: "Every string, for translation: title, tile names, and the viewer's words (viewer); numbers arrive formatted in the locale. Defaults in defaultReviewMediaLabels." },
  ],
  states: [],
  tokens: ["border", "card", "ink", "ink-foreground", "muted-foreground"],
  motion: ["overlay (lightbox)"],
  accessibility: {
    role: "region",
    keyboard: [
      { keys: "Enter / Space", action: "Open a photo" },
      { keys: "Arrows / Escape", action: "Move and close in the viewer" },
    ],
    notes: ["Thumbnails are named \"Open photo 3 of 24: …\"; the viewer returns focus to the last photo seen.", "The strip scrolls inside itself, never the page."],
  },
  registryDependencies: ["utils", "format", "lightbox-carousel", "locale-provider"],
  dependencies: [],
  example: `<ReviewMedia photos={[{ src: "/r/1.jpg", alt: "Balcony at sunset", credit: "From Ines R." }]} total={24} />`,
});
