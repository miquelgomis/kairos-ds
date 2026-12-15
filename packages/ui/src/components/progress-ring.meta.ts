import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Progress ring",
  slug: "progress-ring",
  kind: "core",
  group: "Data display",
  summary: "One value as a ring on a muted track, with the share or your own text in the middle. Pure SVG.",
  use: ["Setup or profile completion", "A quota in a compact row", "A score next to a list item"],
  avoid: ["A value with good and bad bands: use Gauge", "Long-running work with known steps: use Progress or StepList"],
  parts: [
    { name: "ProgressRing", slot: "progress-ring", description: "The ring (role=progressbar or meter)." },
    { name: "ProgressRing indicator", slot: "progress-ring-indicator", description: "The filled arc." },
    { name: "ProgressRing value", slot: "progress-ring-value", description: "The printed share or children." },
  ],
  variants: [
    { name: "size", values: ["sm", "md", "lg"], default: "md", description: "32, 48 or 80px; a number sets px." },
    { name: "tone", values: ["pine", "blue", "green", "sun", "pink", "success", "warning", "danger", "info"], default: "pine" },
  ],
  props: [
    { name: "value / max", type: "number", default: "– / 100", description: "Current amount and the amount that fills the ring." },
    { name: "label", type: "string", description: "Accessible name: what it measures." },
    { name: "showValue", type: "boolean", default: "true from md", description: "Print the share (or children) in the middle." },
    { name: "children", type: "ReactNode", description: "Replaces the printed share, e.g. \"3/5\"." },
    { name: "valueText", type: "string", description: "Spoken value. Default: the share." },
    { name: "thickness", type: "number", description: "Ring thickness in px." },
    { name: "role", type: "\"progressbar\" | \"meter\"", default: "\"progressbar\"", description: "progressbar for work moving to completion, meter for a level." },
  ],
  states: ["data-state=progress|complete"],
  tokens: ["muted", "chart-2", "foreground"],
  motion: ["motion-layout"],
  accessibility: { role: "progressbar", keyboard: [], notes: ["aria-valuenow, min, max and valuetext are set; the printed share is hidden from assistive tech to avoid reading it twice."] },
  registryDependencies: ["utils", "format", "chart-core", "locale-provider"],
  dependencies: [],
  example: `<ProgressRing value={72} label="Profile complete" size="lg" />`,
});
