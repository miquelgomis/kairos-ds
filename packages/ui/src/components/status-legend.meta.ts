import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Status legend",
  slug: "status-legend",
  kind: "core",
  group: "Status",
  summary: "The key to a status page: every component state with its glyph, its day-bar sample and its word. Also exports the glyphs and StatusLabel the other status components use.",
  use: ["Under a component list with uptime bars", "Anywhere status glyphs appear without words nearby", "ComponentStatusGlyph and StatusLabel inside your own status UI"],
  avoid: ["Agent run states (pending, running, done): use StatusGlyph from lib/status", "Order or payment states: use Badge or status-select"],
  parts: [
    { name: "StatusLegend", slot: "status-legend", description: "A wrapping list of states." },
    { name: "(item)", slot: "status-legend-item", description: "One state: swatch, glyph and word. Carries data-status." },
    { name: "(swatch)", slot: "status-legend-swatch", description: "A sample of the day bar." },
    { name: "ComponentStatusGlyph", slot: "status-glyph", description: "A 16px shape per state: outlined check, dash, half circle, cross, clock, dashed question." },
    { name: "IncidentStageGlyph", slot: "incident-stage-glyph", description: "A shape per incident stage: lens, target, pulse, dot, check." },
    { name: "StatusLabel", slot: "status-label", description: "Glyph + word for a state; the word stays in foreground." },
  ],
  variants: [],
  props: [
    { name: "statuses", type: "ComponentStatus[]", default: "all six", description: "Which states to list." },
    { name: "swatches", type: "boolean", default: "true", description: "Show the bar sample next to each state." },
    { name: "labels", type: "StatusPageLabelsInput", description: "Override words; or wrap in StatusPageProvider." },
    { name: "ComponentStatusGlyph status / label", type: "ComponentStatus / string", description: "Glyph; decorative unless label is given." },
    { name: "statusBarClasses / statusBorderClasses", type: "Record<ComponentStatus, string>", description: "Fill and border recipes per state, for your own marks." },
  ],
  states: ["data-status on items, glyphs and labels", "data-stage on stage glyphs"],
  tokens: ["foreground", "muted-foreground", "warning", "warning-foreground", "destructive", "destructive-foreground", "info", "info-foreground", "success"],
  motion: [],
  accessibility: {
    role: "list",
    keyboard: [],
    notes: [
      "State is never colour alone: each state has its own shape and a word.",
      "Colour only marks broken states, and only as a fill: warning yellow is never text.",
      "Glyphs are aria-hidden unless given a label.",
    ],
  },
  registryDependencies: ["utils", "status-page"],
  dependencies: [],
  example: `<StatusLegend />\n<StatusLabel status="partial_outage" />`,
});
