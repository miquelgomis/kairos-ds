import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "System status banner",
  slug: "system-status-banner",
  kind: "core",
  group: "Status",
  summary: "The in-app side of the status page: a thin banner while something is degraded, down or under maintenance, with a countdown before planned work. Dismissing hides it until the status changes.",
  use: ["The top of a product while the status page reports trouble", "Maintenance warnings a day ahead"],
  avoid: ["The public page itself: use status-overall", "A quiet always-on indicator: use status-badge"],
  parts: [{ name: "SystemStatusBanner", slot: "system-status-banner", description: "A Banner (slot banner inside) with data-status." }],
  variants: [],
  props: [
    { name: "status", type: "ComponentStatus", description: "Force a state. Default: computed from components, incidents and maintenances." },
    { name: "components / incidents / maintenances", type: "StatusListItem[] / Incident[] / Maintenance[]", description: "Same data as the public page; map provider JSON with fromStatuspage, fromBetterStackResources, fromInstatusComponents." },
    { name: "title / description", type: "ReactNode", description: "Default: the worst open incident's title and its state." },
    { name: "href", type: "string", description: "The public status page (View status)." },
    { name: "maintenanceLead", type: "number", default: "86400000", description: "Show upcoming maintenance this many ms before it starts." },
    { name: "dismissible / storageKey", type: "boolean / string", default: "true / —", description: "Dismiss until the status changes; persist in localStorage." },
    { name: "now", type: "number", description: "Freeze now." },
  ],
  states: ["data-status", "data-variant (from banner)"],
  tokens: ["muted", "foreground", "muted-foreground", "warning", "destructive", "info", "border", "primary", "ring"],
  motion: ["snap-in"],
  accessibility: {
    role: "region",
    keyboard: [
      { keys: "Tab", action: "View status, then Dismiss" },
      { keys: "Enter / Space", action: "Activates" },
    ],
    notes: ["Renders nothing when operational.", "A banner that appears or changes after load is announced politely; the first render is not."],
  },
  registryDependencies: ["utils", "icons", "announce", "status-page", "status-page-provider", "banner", "incident-card", "locale-provider", "status-legend"],
  dependencies: [],
  example: `<SystemStatusBanner incidents={incidents} maintenances={maintenances} href="https://status.example.com" storageKey="status-banner" />`,
});
