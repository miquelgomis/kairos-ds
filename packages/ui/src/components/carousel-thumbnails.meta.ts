import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Carousel Thumbnails",
  slug: "carousel-thumbnails",
  kind: "core",
  group: "Media",
  summary: "A thumbnail strip synced with the main carousel, as on product pages: the strip scrolls by itself and always keeps the current thumbnail in view.",
  use: ["Product galleries", "Property and portfolio photos", "Any carousel where seeing the other slides helps choose"],
  avoid: ["Fewer than three images: dots are enough", "Images that look alike at 64px: use numbers"],
  parts: [
    { name: "CarouselThumbnails", slot: "carousel-thumbnails", description: "Draggable strip (its own Embla) holding the toolbar." },
    { name: "CarouselThumbnails (list)", slot: "carousel-thumbnails-list", description: "role=toolbar." },
    { name: "CarouselThumbnail", slot: "carousel-thumbnail", description: "A button with the small image, aria-current=true when current; framed in 2px foreground when current." },
  ],
  variants: [{ name: "orientation", values: ["horizontal", "vertical"], default: "horizontal", description: "Strip below the slide, or a column beside it." }],
  props: [
    { name: "index", type: "number", description: "CarouselThumbnail: the slide it selects." },
    { name: "src / alt", type: "string", description: "Thumbnail file and its name (describe the picture)." },
    { name: "children", type: "ReactNode", description: "Custom thumbnail content instead of src (a swatch, a video frame)." },
    { name: "label", type: "string", default: "\"Choose image\"", description: "Name of the toolbar." },
    { name: "labels", type: "Partial<CarouselThumbnailLabels>", description: "CarouselThumbnail: position(current, total), the name used when alt is empty (\"Image 2 of 5\"). Defaults in defaultCarouselThumbnailLabels." },
  ],
  states: ["data-state=active|inactive", "aria-current=true (current)", "data-orientation"],
  tokens: ["border", "foreground", "ring", "radius-lg"],
  motion: ["hover"],
  accessibility: {
    role: "toolbar / button (aria-current)",
    keyboard: [
      { keys: "Tab", action: "Lands on the current thumbnail" },
      { keys: "Left / Right (Up / Down when vertical)", action: "Select the previous / next image; mirrored in RTL" },
      { keys: "Home / End", action: "First / last image" },
    ],
    notes: ["Thumbnails are named by alt; the img inside has alt=\"\" so the name is not read twice. An empty alt names the thumbnail by position (\"Image 2 of 5\").", "The current state is a 2px inner ring, so selection never shifts layout.", "Thumbnails load lazily."],
  },
  registryDependencies: ["utils", "carousel"],
  dependencies: ["embla-carousel-react"],
  example: `<Carousel label="Product images">\n  <CarouselContent>{images.map((img, i) => <CarouselItem key={img.src} index={i}><img src={img.src} alt={img.alt} /></CarouselItem>)}</CarouselContent>\n  <CarouselThumbnails>\n    {images.map((img, i) => <CarouselThumbnail key={img.src} index={i} src={img.thumb} alt={img.alt} />)}\n  </CarouselThumbnails>\n</Carousel>`,
});
