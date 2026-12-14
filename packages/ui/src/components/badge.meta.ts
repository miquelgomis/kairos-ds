import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Badge",
  slug: "badge",
  kind: "core",
  group: "Data display",
  summary: "A short, static label for status or provenance, set in the machine voice.",
  use: ["Marking provenance (AI-generated, edited by a person)", "Showing a status that does not change while viewed"],
  avoid: ["Counts that update live: use text with a live region", "Clickable, removable or selectable chips: use Tag"],
  parts: [
    { name: "Badge", slot: "badge", description: "The label." },
    { name: "(startIcon / endIcon)", slot: "badge-icon", description: "Decorative 12px icon wrapper; data-position is start or end." },
  ],
  variants: [{ name: "variant", values: ["neutral", "outline", "ai", "success", "warning", "danger", "moment"], default: "neutral" }],
  props: [
    { name: "asChild", type: "boolean", default: "false", description: "Render the child element with badge styles." },
    { name: "startIcon", type: "React.ReactNode", description: "Icon before the text, from any source; sized to 12px. Decorative." },
    { name: "endIcon", type: "React.ReactNode", description: "Icon after the text. Decorative." },
  ],
  states: ["data-variant"],
  tokens: ["muted", "foreground", "border", "ai", "ai-muted", "ai-border", "success", "success-foreground", "warning", "warning-foreground", "destructive", "destructive-foreground", "highlight", "highlight-foreground"],
  motion: [],
  accessibility: { keyboard: [], notes: ["Colour is never the only signal: the text carries the meaning.", "Icons are aria-hidden; svgs and [data-icon] children (icon fonts, images) are sized to 12px."] },
  registryDependencies: ["utils", "slot", "icon"],
  dependencies: ["class-variance-authority", "radix-ui"],
  example: `import { Sparkles } from "lucide-react";\n\n<Badge variant="ai" startIcon={<Sparkles />}>Generated</Badge>`,
});
