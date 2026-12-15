import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Incident updates",
  slug: "incident-updates",
  kind: "core",
  group: "Status",
  summary: "The update log of one incident, newest first: stage as glyph and word, local time with UTC on hover, a markdown body and the component changes, with a pinned postmortem.",
  use: ["The incident page of a status site", "Incident detail in an admin"],
  avoid: ["Generic activity: use timeline or activity-feed", "A one-line summary: use incident-card"],
  parts: [
    { name: "IncidentUpdates", slot: "incident-updates", description: "Root." },
    { name: "(postmortem)", slot: "incident-updates-postmortem", description: "Pinned section above the updates." },
    { name: "(list)", slot: "incident-updates-list", description: "Ordered list with a rail." },
    { name: "(update)", slot: "incident-update", description: "One update; data-stage." },
    { name: "(stage)", slot: "incident-update-stage", description: "The stage word." },
    { name: "(body)", slot: "incident-update-body", description: "Markdown body." },
    { name: "(changes)", slot: "incident-update-changes", description: "\"API → Partial outage\" lines." },
  ],
  variants: [],
  props: [
    { name: "updates", type: "IncidentUpdate[]", description: "Any order." },
    { name: "components", type: "{ id, name }[]", description: "Names for changed components." },
    { name: "postmortem", type: "string | ReactNode", description: "Markdown or your own node, pinned on top." },
    { name: "order", type: "\"newest\" | \"oldest\"", default: "\"newest\"", description: "Sort order." },
    { name: "renderBody", type: "(update) => ReactNode", description: "Replace the Markdown renderer." },
  ],
  states: ["data-stage on updates"],
  tokens: ["card", "background", "border", "rule", "muted-foreground", "foreground", "success", "warning", "destructive", "info"],
  motion: [],
  accessibility: {
    role: "list",
    keyboard: [{ keys: "Tab", action: "Moves through links in the bodies" }],
    notes: ["Stages are words with a glyph; the glyph is decorative.", "Times use <time dateTime> with UTC in the title."],
  },
  registryDependencies: ["utils", "icons", "status-page", "status-page-provider", "incident-card", "locale-provider", "basic-markdown", "status-legend"],
  dependencies: [],
  example: `<IncidentUpdates updates={incident.updates} components={components} postmortem={incident.postmortem} />`,
});
