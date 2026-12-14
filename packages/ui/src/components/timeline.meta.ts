import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Timeline",
  slug: "timeline",
  kind: "core",
  group: "Data display",
  summary: "A vertical record of past events, each pinned to a timecode on the left of a visible rail.",
  use: ["Audit trails: who deployed, edited, approved", "Order or ticket history", "A finished run's event log, read later"],
  avoid: ["A plan that is still moving: use StepList", "Live agent execution: use ToolCall rows or the run timeline", "Chat: use Message"],
  parts: [
    { name: "Timeline", slot: "timeline", description: "Ordered list; --timeline-time sets the time column width." },
    { name: "TimelineItem", slot: "timeline-item", description: "One event; tone sets the marker." },
    { name: "TimelineTime", slot: "timeline-time", description: "time element in mono, end-aligned." },
    { name: "TimelineMarker", slot: "timeline-marker", description: "The tick on the rail; shape changes with tone." },
    { name: "TimelineContent", slot: "timeline-content", description: "Title and description." },
    { name: "TimelineTitle", slot: "timeline-title", description: "What happened." },
    { name: "TimelineDescription", slot: "timeline-description", description: "Detail." },
  ],
  variants: [{ name: "tone", values: ["event", "agent", "human", "danger"], default: "event", description: "On TimelineItem. human spends the accent: a person decided here." }],
  props: [],
  states: ["data-tone"],
  tokens: ["background", "foreground", "muted-foreground", "ai", "ai-foreground", "primary", "destructive", "font-mono"],
  motion: ["snap-in (marker)"],
  accessibility: {
    role: "list",
    keyboard: [],
    notes: ["Set dateTime on TimelineTime so the exact moment is machine-readable.", "Markers are decorative; say who acted in the title."],
  },
  registryDependencies: ["utils"],
  dependencies: [],
  example: `<Timeline>\n  <TimelineItem tone="agent">\n    <TimelineTime dateTime="2026-12-14T14:02">14:02</TimelineTime>\n    <TimelineMarker />\n    <TimelineContent><TimelineTitle>Agent opened PR #318</TimelineTitle></TimelineContent>\n  </TimelineItem>\n  <TimelineItem tone="human">\n    <TimelineTime dateTime="2026-12-14T14:09">14:09</TimelineTime>\n    <TimelineMarker />\n    <TimelineContent><TimelineTitle>Ana approved the migration</TimelineTitle></TimelineContent>\n  </TimelineItem>\n</Timeline>`,
});
