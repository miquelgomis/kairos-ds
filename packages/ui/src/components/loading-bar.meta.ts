import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "LoadingBar",
  slug: "loading-bar",
  kind: "core",
  group: "Feedback",
  summary: "A thin progress bar at the top of the page for route changes and slow fetches: it trickles while waiting, completes, then fades.",
  use: ["Route transitions in SPAs and Next.js apps", "A slow fetch that replaces the page"],
  avoid: ["Progress of one task in a panel: use Progress", "Region loading: use LoadingOverlay or skeletons"],
  parts: [
    { name: "LoadingBar", slot: "loading-bar", description: "role=progressbar; data-state running or done." },
    { name: "fill", slot: "loading-bar-fill", description: "The bar." },
  ],
  variants: [
    { name: "tone", values: ["default", "ai"], default: "default" },
    { name: "position", values: ["fixed", "absolute"], default: "fixed" },
  ],
  props: [
    { name: "loading", type: "boolean", description: "" },
    { name: "progress", type: "number", description: "0–1 when known; NaN or Infinity trickles, as if unknown." },
    { name: "delay", type: "number", default: "120", description: "ms before it shows." },
    { name: "label", type: "string", default: "\"Loading page\"", description: "" },
  ],
  states: ["data-state=running|done", "aria-busy"],
  tokens: ["foreground", "ai", "z-toast"],
  motion: ["layout", "release"],
  accessibility: {
    role: "progressbar",
    keyboard: [],
    notes: ["Named \"Loading page\"; aria-valuenow only when progress is known.", "Delayed so fast navigations show nothing."],
  },
  registryDependencies: [],
  dependencies: [],
  example: "<LoadingBar loading={isNavigating} />",
});
