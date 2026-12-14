import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Badge",
  slug: "badge",
  kind: "core",
  group: "Data display",
  summary: "A short, static label for status or provenance, set in the machine voice.",
  use: ["Marking provenance (AI-generated, edited by a person)", "Showing a status that does not change while viewed"],
  avoid: ["Counts that update live: use text with a live region", "Clickable filters: use ToggleGroup or Button"],
  parts: [{ name: "Badge", slot: "badge", description: "The label." }],
  variants: [{ name: "variant", values: ["neutral", "outline", "ai", "success", "warning", "danger", "moment"], default: "neutral" }],
  props: [{ name: "asChild", type: "boolean", default: "false", description: "Render the child element with badge styles." }],
  states: ["data-variant"],
  tokens: ["muted", "muted-foreground", "border", "ai", "ai-muted", "ai-border", "success", "warning", "destructive", "moment-muted", "moment-border"],
  motion: [],
  accessibility: { keyboard: [], notes: ["Colour is never the only signal: the text carries the meaning."] },
  registryDependencies: ["utils", "slot"],
  dependencies: ["class-variance-authority"],
  example: `<Badge variant="ai">Generated</Badge>`,
});
