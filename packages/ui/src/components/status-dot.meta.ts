import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "StatusDot",
  slug: "status-dot",
  kind: "core",
  group: "Data display",
  summary: "A presence or service status as a shaped dot with its word (online, away, busy, offline; operational, degraded, down, maintenance), and Presence to put it on an avatar.",
  use: ["Who is online in chat, team lists and marketplaces", "Service health on status pages and footers", "Presence on avatars"],
  avoid: ["Agent run status: use StatusGlyph / StepList", "Counts: use Badge"],
  parts: [
    { name: "StatusDot", slot: "status-dot", description: "Root; data-status." },
    { name: "mark", slot: "status-dot-mark", description: "The shaped svg dot." },
    { name: "label", slot: "status-dot-label", description: "The status word." },
    { name: "Presence", slot: "presence", description: "Wraps an avatar." },
    { name: "Presence dot", slot: "presence-dot", description: "The corner dot, role=img with the status word." },
  ],
  variants: [
    { name: "status", values: ["online", "away", "busy", "offline", "operational", "degraded", "down", "maintenance"], default: "—" },
    { name: "size", values: ["sm", "md", "lg"], default: "md", description: "8, 10, 12px." },
  ],
  props: [
    { name: "label", type: "ReactNode | false", description: "Visible text; false hides it and labels the dot for screen readers." },
    { name: "status (Presence)", type: "online | away | busy | offline", description: "" },
    { name: "placement (Presence)", type: "bottom-end | top-end", default: "bottom-end", description: "" },
  ],
  states: ["data-status"],
  tokens: ["success", "warning", "destructive", "info", "muted-foreground", "background"],
  motion: [],
  accessibility: {
    role: "img (when unlabelled)",
    keyboard: [],
    notes: ["Shape first: filled (online), half (away/degraded), barred (busy/down), ring (offline), ring with dot (maintenance). Readable without colour.", "No pulse: presence is a state, not an event."],
  },
  registryDependencies: [],
  dependencies: [],
  example: "<StatusDot status=\"online\" />\n<Presence status=\"away\"><Avatar>…</Avatar></Presence>",
});
