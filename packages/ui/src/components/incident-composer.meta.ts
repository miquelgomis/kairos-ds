import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Incident composer",
  slug: "incident-composer",
  kind: "core",
  group: "Status",
  summary: "Admin form to post and update incidents and schedule maintenance: title, impact, stage, affected components each with a new state, a markdown message with preview and templates, notify subscribers, back-dating, and a live preview of the public card.",
  use: ["The incident editor of a status admin", "Internal tools that post to a status page"],
  avoid: ["Changing a component's state without an incident: use status-admin-components"],
  parts: [
    { name: "IncidentComposer", slot: "incident-composer", description: "A form; data-kind is incident or maintenance." },
    { name: "(components)", slot: "incident-composer-components", description: "Affected components: a checkbox and a status select per row." },
    { name: "(component)", slot: "incident-composer-component", description: "One row; data-state checked or unchecked." },
    { name: "(resolve)", slot: "incident-composer-resolve", description: "Shown when resolving: restore components, draft a postmortem." },
    { name: "(preview)", slot: "incident-composer-preview", description: "The public card as it will read." },
  ],
  variants: [],
  props: [
    { name: "components", type: "StatusListItem[]", description: "Components to choose from, grouped." },
    { name: "incident", type: "Incident", description: "Update an existing incident (adds the \"Update\" stage and Resolve)." },
    { name: "defaultKind", type: "\"incident\" | \"maintenance\"", default: "\"incident\"", description: "Starting type when creating." },
    { name: "templates", type: "Partial<Record<IncidentStage, string>>", description: "Saved messages per stage." },
    { name: "subscriberCounts", type: "{ email?, sms?, webhook?, slack? }", description: "Shown next to Notify subscribers." },
    { name: "onSubmit", type: "(draft: IncidentDraft) => Promise<void> | void", description: "Receives the draft; with restoreComponents when resolving." },
    { name: "onCancel / onDraftPostmortem", type: "() => void", description: "Cancel; open a postmortem draft." },
    { name: "labels", type: "StatusPageLabelsInput & { composer?: IncidentComposerLabelsInput }", description: "Every string, for translation: the shared status words plus `composer` (IncidentComposerLabels: fields, hints, buttons, errors, preview). Defaults in defaultIncidentComposerLabels." },
  ],
  states: ["data-kind", "data-state on component rows"],
  tokens: ["card", "background", "border", "muted-foreground", "foreground", "destructive", "primary", "ring"],
  motion: ["snap-in", "press"],
  accessibility: {
    role: "form",
    keyboard: [
      { keys: "Tab", action: "Moves through the fields" },
      { keys: "Enter", action: "Submits" },
    ],
    notes: ["Validation focuses the first invalid field and ties messages to it.", "Impact follows the worst chosen component state until set by hand."],
  },
  registryDependencies: ["utils", "format", "status-page", "status-page-provider", "button", "checkbox", "field", "incident-card", "input", "locale-provider", "maintenance-notice", "basic-markdown", "segmented-control", "select", "status-legend", "switch", "tabs", "textarea"],
  dependencies: [],
  example: `<IncidentComposer components={items} incident={open} subscriberCounts={{ email: 1204 }} onSubmit={post} />`,
});
