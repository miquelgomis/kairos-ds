import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "LoadingOverlay",
  slug: "loading-overlay",
  kind: "core",
  group: "Feedback",
  summary: "Covers a region (a card, a form, a table) while it is busy: a quiet veil, a moving or measured bar with a label, interaction blocked and the region marked busy.",
  use: ["A panel refreshing in place", "A form submitting when the button alone isn't enough"],
  avoid: ["First load with a known layout: use skeletons", "The whole page: use LoadingBar"],
  parts: [
    { name: "LoadingOverlay", slot: "loading-overlay", description: "Root; aria-busy while loading." },
    { name: "content", slot: "loading-overlay-content", description: "The children, inert while loading." },
    { name: "veil", slot: "loading-overlay-veil", description: "The overlay." },
  ],
  variants: [

  ],
  props: [
    { name: "loading", type: "boolean", description: "" },
    { name: "label", type: "string", default: "\"Loading\"", description: "Shown and spoken once." },
    { name: "progress", type: "number", description: "0–1 when known; NaN shows the moving bar." },
    { name: "delay", type: "number", default: "150", description: "ms before it appears." },
  ],
  states: ["data-state=loading|idle", "aria-busy"],
  tokens: ["background", "foreground"],
  motion: ["fade-in", "loading"],
  accessibility: {
    role: "progressbar",
    keyboard: [],
    notes: ["The covered content is inert: no focus, no clicks. Focus that was inside goes back to the same element when loading ends.", "The label is announced once when the veil appears."],
  },
  registryDependencies: ["announce"],
  dependencies: [],
  example: "<LoadingOverlay loading={refreshing} label=\"Refreshing orders\"><OrdersTable /></LoadingOverlay>",
});
