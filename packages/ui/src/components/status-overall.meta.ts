import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Status overall",
  slug: "status-overall",
  kind: "core",
  group: "Status",
  summary: "The banner a status page leads with: the worst current state in one sentence, its glyph, when the data was fetched and a link to the open incident.",
  use: ["The top of a public status page", "A status summary card in an admin or help center"],
  avoid: ["In-app notices: use system-status-banner", "Footers and menus: use status-badge"],
  parts: [
    { name: "StatusOverall", slot: "status-overall", description: "A labelled section with data-status." },
    { name: "(glyph)", slot: "status-overall-glyph", description: "The state's glyph, large; snaps in when the state changes." },
    { name: "(title)", slot: "status-overall-title", description: "\"All systems operational\", \"Partial outage\"…" },
    { name: "(description)", slot: "status-overall-description", description: "Optional line under the title." },
    { name: "(updated)", slot: "status-overall-updated", description: "\"Last updated 2 minutes ago\" (UTC on hover) and the refresh button." },
    { name: "(refresh)", slot: "status-overall-refresh", description: "Re-fetch now, when onRefresh is given." },
    { name: "(link)", slot: "status-overall-link", description: "\"View incident\", while one is open." },
  ],
  variants: [{ name: "status", values: ["operational", "degraded", "partial_outage", "major_outage", "maintenance", "unknown"], default: "computed", description: "Set it, or let it follow components, incidents and maintenances." }],
  props: [
    { name: "status", type: "ComponentStatus", description: "Force a state. Default: overallStatus() of the data." },
    { name: "components / incidents / maintenances", type: "StatusListItem[] / Incident[] / Maintenance[]", description: "Data to compute the state from. An open incident's impact outranks component states; maintenance shows only when nothing is broken." },
    { name: "updatedAt", type: "Date | string | number", description: "When the data was fetched; shown as relative time." },
    { name: "refreshInterval / onRefresh", type: "number / () => void | Promise", description: "Auto re-fetch every n ms, plus a refresh button." },
    { name: "incidentHref", type: "(incident) => string", description: "Where \"View incident\" goes. Default incident.href." },
    { name: "title / description", type: "ReactNode", description: "Override the sentence; add a line." },
    { name: "headingLevel", type: "1 | 2 | 3", default: "2", description: "Heading level of the title." },
  ],
  states: ["data-status", "aria-busy while refreshing"],
  tokens: ["card", "card-foreground", "border", "warning", "destructive", "info", "muted-foreground", "input", "accent", "ring"],
  motion: ["snap-in", "press"],
  accessibility: {
    role: "region",
    keyboard: [{ keys: "Tab", action: "Moves to refresh and View incident" }],
    notes: [
      "A change of state is announced politely through announce(); the first render is not.",
      "The time is relative with the local and UTC times in its title.",
    ],
  },
  registryDependencies: ["utils", "icons", "announce", "format", "status-page", "status-page-provider", "locale-provider", "relative-time", "status-legend"],
  dependencies: [],
  example: `<StatusOverall components={items} incidents={incidents} updatedAt={fetchedAt} />`,
});
