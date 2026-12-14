import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "ShowMore",
  slug: "show-more",
  kind: "core",
  group: "Typography",
  summary: "Long text clamped to a few lines with \"Read more\" that only appears when the text actually overflows, and \"Show less\" to collapse.",
  use: ["Listing descriptions, bios, reviews, product details"],
  avoid: ["Hiding whole sections: use Collapsible or Accordion", "Text that must be read in full (terms, warnings)"],
  parts: [
    { name: "ShowMore", slot: "show-more", description: "Root; data-state collapsed or expanded." },
    { name: "content", slot: "show-more-content", description: "The clamped text." },
    { name: "trigger", slot: "show-more-trigger", description: "The Read more / Show less button." },
  ],
  variants: [

  ],
  props: [
    { name: "lines", type: "number", default: "3", description: "Lines while collapsed." },
    { name: "moreLabel / lessLabel", type: "string", default: "\"Read more\" / \"Show less\"", description: "" },
    { name: "expanded / defaultExpanded / onExpandedChange", type: "boolean / boolean / function", description: "State." },
  ],
  states: ["data-state=collapsed|expanded"],
  tokens: ["foreground", "primary"],
  motion: ["release"],
  accessibility: {
    role: "button (aria-expanded)",
    keyboard: [
      { keys: "Enter / Space", action: "Expands or collapses" },
    ],
    notes: ["The button has aria-expanded and aria-controls; focus stays on it.", "The full text is in the DOM, so screen readers and find-in-page reach it even while clamped.", "Measured with a ResizeObserver: no button when the text fits."],
  },
  registryDependencies: ["icons"],
  dependencies: [],
  example: "<ShowMore lines={4}>{listing.description}</ShowMore>",
});
