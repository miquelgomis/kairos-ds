import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "ProductGallery",
  slug: "product-gallery",
  kind: "core",
  group: "Commerce",
  summary: "Product images: a main view that swipes on touch, thumbnails, arrow-key browsing and an in-place zoom on hover or click.",
  use: ["The image column of a product page", "Quick-view dialogs"],
  avoid: ["Generic slide shows: use Carousel", "A single image: use AspectRatio"],
  parts: [
    { name: "ProductGallery", slot: "product-gallery", description: "Root section (carousel); renders Main and Thumbnails when it has no children." },
    { name: "ProductGalleryMain", slot: "product-gallery-main", description: "Main image area with arrows and counter." },
    { name: "—", slot: "product-gallery-viewport", description: "Focusable Embla viewport (arrow keys, Enter to zoom)." },
    { name: "—", slot: "product-gallery-slide", description: "One image slide." },
    { name: "—", slot: "product-gallery-zoom", description: "Magnified layer." },
    { name: "ProductGalleryCounter", slot: "product-gallery-counter", description: "\"2 / 5\" as a small pill, announced politely." },
    { name: "ProductGalleryThumbnails", slot: "product-gallery-thumbnails", description: "Thumbnail buttons, one tab stop." },
    { name: "—", slot: "product-gallery-thumbnail", description: "A thumbnail; aria-current on the shown image." },
  ],
  variants: [
    { name: "zoom", values: ["click", "hover", "none"], default: "click" },
    { name: "thumbnails", values: ["bottom", "left", "none"], default: "bottom" },
  ],
  props: [
    { name: "images", type: "{ src, alt, srcSet?, zoomSrc?, thumbSrc? }[]", description: "The images, in order." },
    { name: "index / defaultIndex / onIndexChange", type: "number", description: "Shown image." },
    { name: "ratio", type: "number", default: "0.8", description: "Image ratio, width ÷ height." },
    { name: "label", type: "string", default: "\"Product images\"", description: "Accessible name." },
    { name: "labels", type: "Partial<ProductGalleryLabels>", description: "Every string, for translation: gallery and slide names, role descriptions, arrows, counter and thumbnails; numbers arrive formatted in the locale. Defaults in defaultProductGalleryLabels." },
  ],
  states: ["data-state=active|inactive (slides, thumbnails)", "data-state=on|off (zoom)", "aria-current"],
  tokens: ["foreground", "card", "border", "raised", "ring", "radius-2xl"],
  motion: ["layout", "hover", "press"],
  accessibility: {
    role: "region (carousel)",
    keyboard: [
      { keys: "ArrowLeft / ArrowRight", action: "Previous / next image (main view and thumbnails)" },
      { keys: "Home / End", action: "First / last image" },
      { keys: "Enter / Space", action: "Toggle zoom (click mode)" },
      { keys: "Escape", action: "Leave zoom" },
    ],
    notes: [
      "Inactive slides are aria-hidden; the counter announces \"Image 2 of 5\" politely.",
      "Swipe is handled by Embla and paused while zoomed, so panning does not change slides.",
      "Arrow buttons are pointer affordances (tabIndex -1); the keyboard uses the viewport and thumbnails.",
      "An image src, zoomSrc or thumbSrc that is not http(s), relative, blob: or an image data: URL (raster or SVG) is not loaded.",
    ],
  },
  registryDependencies: ["utils", "icons"],
  dependencies: ["embla-carousel-react"],
  example: `<ProductGallery images={[{ src: "/watch-1.jpg", alt: "Field watch, dial" }, { src: "/watch-2.jpg", alt: "Field watch, caseback" }]} zoom="hover" />`,
});
