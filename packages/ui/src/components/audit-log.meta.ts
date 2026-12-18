import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Audit log",
  slug: "audit-log",
  kind: "agent",
  group: "Trust & control",
  summary: "An append-only record of who did what and when — people, agents and the system on one timeline — with actor and text filters.",
  use: [
    "Compliance and review of agent actions: purchases, deployments, data access",
    "Showing which human decision allowed which agent action",
  ],
  avoid: [
    "Live progress of a run: use RunTimeline",
    "Editable records: corrections are new entries",
  ],
  parts: [
    { name: "AuditLog", slot: "audit-log", description: "Section labelled by its heading." },
    { name: "AuditLog (part)", slot: "audit-log-header", description: "Heading, count and filters." },
    { name: "AuditLog (part)", slot: "audit-log-filter", description: "Actor toggles and a search field." },
    { name: "AuditLog (part)", slot: "audit-log-table", description: "Table: sequence, time, actor, action, outcome." },
    { name: "AuditLog (part)", slot: "audit-log-entry", description: "One row; data-actor and data-outcome." },
    { name: "AuditLog (part)", slot: "audit-log-outcome", description: "The outcome badge, sentence case." },
  ],
  variants: [],
  props: [
    { name: "entries", type: "{ id; at: Date | number; actor: { name; type: \"human\" | \"agent\" | \"system\" }; action; target?; outcome?; detail? }[]", description: "Append-only; sequence numbers follow array order." },
    { name: "title", type: "ReactNode", default: "\"Audit log\"", description: "Heading and table name." },
    { name: "filterable", type: "boolean", default: "true", description: "Show filters." },
    { name: "formatTime", type: "(d: Date) => string", description: "Time formatter; defaults to locale hh:mm:ss." },
    { name: "newestFirst", type: "boolean", default: "true", description: "Sort order." },
    { name: "labels", type: "Partial<AuditLogLabels>", description: "Every string, for translation: title (the title prop wins), count, filters, column headers, actor and outcome names. Defaults in defaultAuditLogLabels." },
  ],
  states: ["audit-log-entry: data-actor=human|agent|system, data-outcome=done|allowed|denied|failed|reverted"],
  tokens: ["border", "card", "foreground", "muted-foreground", "ai", "success", "destructive", "highlight", "highlight-foreground", "input", "ring", "font-display", "font-mono", "text-heading-4", "text-caption"],
  motion: ["press", "hover"],
  accessibility: {
    role: "region with a data table",
    keyboard: [
      { keys: "Tab", action: "Actor toggles, then the filter field" },
      { keys: "Enter / Space", action: "Toggle an actor filter" },
    ],
    notes: [
      "An entry with an invalid `at` (NaN, Invalid Date) shows no time instead of throwing. Alignment, padding and the search icon use logical sides, so the log mirrors in RTL.",
      "A real <table> with column headers; actor type is spoken after each name. Below 640px the rows render as cards (time, actor, action, outcome) with the headers kept for assistive tech.",
      "The visible count updates politely as filters change.",
      "Agents are marked with the green agent circle; system actors read in mono; people in the interface voice.",
    ],
  },
  registryDependencies: ["utils"],
  dependencies: [],
  example: `<AuditLog entries={[\n  { id: "1", at: t1, actor: { name: "shopper", type: "agent" }, action: "Requested permission", target: "spend €240" },\n  { id: "2", at: t2, actor: { name: "Ana", type: "human" }, action: "Allowed purchase", target: "order 1182", outcome: "allowed" },\n]} />`,
});
