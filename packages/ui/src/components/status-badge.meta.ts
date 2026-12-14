import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Status badge",
  slug: "status-badge",
  kind: "core",
  group: "Status",
  summary: "A small pill for footers, user menus and help panels: the system state as glyph and words, linking to the status page.",
  use: ["\"All systems normal\" in a site footer", "The status line in a user menu or help widget"],
  avoid: ["Announcing trouble: use system-status-banner", "A component's state in a list: use StatusLabel"],
  parts: [{ name: "StatusBadge", slot: "status-badge", description: "A link (or span without href) with data-status." }],
  variants: [{ name: "status", values: ["operational", "degraded", "partial_outage", "major_outage", "maintenance", "unknown"], default: "—" }],
  props: [
    { name: "status", type: "ComponentStatus", description: "The state to show." },
    { name: "href", type: "string", description: "The status page." },
    { name: "asChild", type: "boolean", default: "false", description: "Style your own link (a router Link); the glyph is added before its content." },
    { name: "children", type: "ReactNode", description: "Replace the words." },
  ],
  states: ["data-status"],
  tokens: ["card", "border", "input", "accent", "foreground", "muted-foreground", "warning", "destructive", "info", "ring"],
  motion: ["press"],
  accessibility: {
    role: "link",
    keyboard: [{ keys: "Enter", action: "Opens the status page" }],
    notes: ["The state is in words; the glyph is decorative."],
  },
  registryDependencies: ["utils", "status-page", "status-page-provider", "status-legend"],
  dependencies: [],
  example: `<StatusBadge status="operational" href="https://status.example.com" />`,
});
