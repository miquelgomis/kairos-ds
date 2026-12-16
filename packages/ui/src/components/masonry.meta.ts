import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Masonry",
  slug: "masonry",
  kind: "core",
  group: "Layout",
  summary: "A masonry layout: tiles of any height packed into as many columns as fit, no breakpoints to set, with featured tiles that span two or three columns like highlighted photos.",
  use: [
    "Photo galleries with mixed portrait and landscape shots, a few shown larger (featured)",
    "Boards of cards, notes, quotes or components whose heights differ",
    "Moodboards and inspiration walls where packing beats strict rows",
  ],
  avoid: [
    "Tiles of the same height, or rows that must line up: use Grid",
    "Thumbnails at one ratio that open in a lightbox: use Gallery",
    "Content read in a strict order (steps, a timeline, ranked results): masonry moves tiles to the shortest column; use Stack or Grid",
    "Bento mosaics as a substitute for structure (see VISION)",
  ],
  parts: [
    { name: "Masonry", slot: "masonry", description: "The container: a CSS grid of auto-fill columns and fine rows. A list (ul) by default." },
    { name: "MasonryItem", slot: "masonry-item", description: "One tile (li inside a list). No chrome: put an image, a card or any component inside." },
    { name: "MasonryImage", slot: "image", description: "An Image for a tile: full width, its own ratio held before it loads, cover fit, rounded-xl." },
  ],
  variants: [],
  props: [
    { name: "minColumnWidth", type: "Responsive<Space>", default: '"14rem"', description: "As many columns as fit, none narrower than this: any CSS length or a spacing step." },
    { name: "columns", type: "Responsive<number>", description: "Force a column count (1–12), per breakpoint if you like. Wins over minColumnWidth where set." },
    { name: "gap", type: "Responsive<Space>", default: "4", description: "Space between tiles, both ways." },
    { name: "dense", type: "boolean", default: "true", description: "Back-fill holes left by wide tiles. Can show a later tile before an earlier one; false keeps the visual order closer to the DOM order." },
    { name: "as / asChild", type: "React.ElementType / boolean", default: '"ul"', description: "The container element; items render as li inside ul/ol and as div otherwise." },
    { name: "MasonryItem colSpan", type: "1 | 2 | 3", default: "1", description: "Columns to span. Shrinks to the columns there are, so it never overflows on a phone." },
    { name: "MasonryItem featured", type: "boolean", default: "false", description: "Show the tile larger: two columns wide (unless colSpan says otherwise). Media keep their ratio, so photos are about twice as tall; content tiles are as tall as their content." },
    { name: "MasonryItem as / asChild", type: "React.ElementType / boolean", default: '"li" in a list, else "div"', description: "Polymorphism for the tile." },
    { name: "MasonryImage", type: "ImageProps", description: "Image props. Give width and height (or ratio) so the tile holds its height before the image loads." },
  ],
  states: ["data-state (Masonry): pending | ready", "data-span (MasonryItem)", "data-featured (MasonryItem)"],
  tokens: ["spacing"],
  motion: [],
  accessibility: {
    role: "list (ul/li) by default; plain divs with as=\"div\"",
    keyboard: [{ keys: "Tab", action: "Moves through the tiles' focusable content in DOM order" }],
    notes: [
      "DOM order is the reading and Tab order. Masonry places each tile in the shortest column, and dense packing (the default) can show a later tile above an earlier one; set dense={false} when the order matters.",
      "Tiles are measured with a ResizeObserver and span fine grid rows; they re-measure when they resize or an image loads. Without JavaScript (or before hydration) it is a plain grid with no spans: nothing overlaps.",
      "Give images width and height (or a ratio) so the layout does not jump while they load.",
      "Works right to left: columns follow the writing direction.",
      "Purely layout: no animation, so nothing to reduce.",
    ],
  },
  registryDependencies: ["utils", "slot", "box", "grid", "image"],
  dependencies: [],
  example: `<Masonry minColumnWidth="14rem" gap={4} aria-label="Spring collection">\n  <MasonryItem featured>\n    <MasonryImage src="/p/1.jpg" width={1200} height={1500} alt="Linen overshirt, front" />\n  </MasonryItem>\n  <MasonryItem>\n    <MasonryImage src="/p/2.jpg" width={1200} height={800} alt="Stoneware mugs on a shelf" />\n  </MasonryItem>\n  <MasonryItem>\n    <Card>…</Card>\n  </MasonryItem>\n</Masonry>`,
});
