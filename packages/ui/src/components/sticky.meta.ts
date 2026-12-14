import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Sticky",
  slug: "sticky",
  kind: "core",
  group: "Layout",
  summary: "Keeps its content in view while the page or a scroll container moves, sits under the sticky site header on its own, and sets data-stuck while it is pinned.",
  use: [
    "A section header or filter bar that stays at the top of a long list",
    "A summary or \"Buy\" bar pinned to the bottom of a phone screen (side=\"bottom\")",
    "A side column in a Flex or Stack row that should stay in view",
    "Any pinned element whose look changes when it pins: add a shadow or a border with data-stuck",
  ],
  avoid: [
    "A whole sidebar beside main content: use StickySidebarLayout, or GridItem sticky in your own Grid",
    "The site header itself: SiteHeader and AppShellHeader are already sticky and publish their height",
    "Floating actions over content: use a fixed position or BackToTop",
  ],
  parts: [
    { name: "Sticky", slot: "sticky", description: "The pinned element. Aligns to the start of a flex or grid row." },
    { name: "(sentinel)", slot: "sticky-sentinel", description: "A hidden 1px marker inside it that tells when it pins. Not focusable, not announced." },
  ],
  variants: [
    { name: "side", values: ["top", "bottom"], default: "top", description: "The edge it sticks to." },
    { name: "offset", values: ["header", "none"], default: "header", description: "Add --kairos-header-height to top, so it sits under a sticky header." },
  ],
  props: [
    { name: "top", type: "Space", default: "0", description: "Distance from the top edge: a spacing step or any CSS length." },
    { name: "bottom", type: "Space", default: "0", description: "Distance from the bottom edge, with side=\"bottom\"." },
    { name: "onStuckChange", type: "(stuck: boolean) => void", description: "Called when it pins and unpins." },
    { name: "scrollContainer", type: "RefObject<HTMLElement | null>", description: "The scroll element, when it is not the nearest scrolling ancestor (stuck detection only)." },
    { name: "as / asChild", type: "React.ElementType / boolean", default: '"div"', description: "Render an aside, nav or header, or merge onto your own element." },
  ],
  states: ["data-stuck", "data-state=\"stuck|static\"", "data-side"],
  tokens: ["z-sticky", "spacing", "--kairos-header-height"],
  motion: ["motion-hover (shadow and border as it pins)"],
  accessibility: {
    keyboard: [],
    notes: [
      "It never changes DOM or focus order: content stays in reading order.",
      "Keep pinned content short. A pinned bar taller than a quarter of the screen hides what people scroll to read; WCAG 2.4.11 asks that focused elements are not hidden under it, so give scroll targets scroll-margin-top equal to the bar.",
      "data-stuck comes from an IntersectionObserver on a 1px sentinel; it updates without scroll listeners and is absent where IntersectionObserver is not available.",
      "Sticky only sticks inside its nearest scrolling ancestor, and never when an ancestor has overflow: hidden.",
    ],
  },
  registryDependencies: ["utils", "slot", "box"],
  dependencies: [],
  example: `<Sticky top={4} className="rounded-full border border-border bg-background p-1 data-stuck:shadow-sm">\n  <FilterChips />\n</Sticky>\n\n<Sticky side="bottom" offset="none" className="border-t border-border bg-background p-3">\n  <Button className="w-full">Pay €64.00</Button>\n</Sticky>`,
});
