import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Maintenance notice",
  slug: "maintenance-notice",
  kind: "core",
  group: "Status",
  summary: "A maintenance window: local time range (UTC on hover) and duration, a countdown before it starts or the elapsed time while it runs, affected components, and an Add to calendar file built in the browser.",
  use: ["Scheduled maintenance on a status page", "Planned work in an admin or customer portal"],
  avoid: ["Unplanned problems: use incident-card", "An in-app strip: use system-status-banner (it handles maintenance too)"],
  parts: [
    { name: "MaintenanceNotice", slot: "maintenance-notice", description: "An article; data-status is scheduled, in_progress or completed (live)." },
    { name: "(title)", slot: "maintenance-notice-title", description: "Heading with the maintenance glyph." },
    { name: "(status)", slot: "maintenance-notice-status", description: "Phase pill: glyph + word." },
    { name: "(window)", slot: "maintenance-notice-window", description: "Local range with UTC in the title, and the duration." },
    { name: "(countdown)", slot: "maintenance-notice-countdown", description: "\"Starts in 2 days\" or \"25 min elapsed\"." },
    { name: "(calendar)", slot: "maintenance-notice-calendar", description: "An <a download> with an RFC 5545 .ics file." },
  ],
  variants: [],
  props: [
    { name: "maintenance", type: "Maintenance", description: "The window (lib/status-page)." },
    { name: "components", type: "{ id, name }[]", description: "Names for the affected ids." },
    { name: "calendar", type: "IcsOptions | false", default: "{}", description: "Options for the .ics (product id, url, domain), or false to hide the link." },
    { name: "now", type: "number", description: "Freeze now; otherwise it ticks every 30 s." },
    { name: "headingLevel", type: "2 | 3 | 4", default: "3", description: "Heading level." },
  ],
  states: ["data-status=scheduled|in_progress|completed"],
  tokens: ["card", "card-foreground", "border", "info", "info-foreground", "background", "muted-foreground", "input", "accent", "ring", "primary"],
  motion: ["press"],
  accessibility: {
    role: "article",
    keyboard: [{ keys: "Tab", action: "Moves to the title link and Add to calendar" }],
    notes: ["A scheduled window whose start has passed reads as in progress.", "The countdown is not a live region: it updates quietly."],
  },
  registryDependencies: ["utils", "icons", "status-page", "status-page-provider", "incident-card", "locale-provider", "relative-time", "status-legend"],
  dependencies: [],
  example: `<MaintenanceNotice maintenance={window} components={components} />`,
});
