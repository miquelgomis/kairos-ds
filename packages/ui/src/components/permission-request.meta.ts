import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Permission request",
  slug: "permission-request",
  kind: "agent",
  group: "Trust & control",
  summary: "An agent asks for a capability — files, network, money — with the exact scope, a chosen duration (once, this session, always) and a kept record of the answer. Built on Approval.",
  use: [
    "Before an agent first reads a folder, reaches a domain, uses a credential or spends money",
    "Any grant that should be scoped and remembered",
  ],
  avoid: [
    "One-off decisions about a specific action: use Approval",
    "Settings pages listing standing grants: use a table with revoke actions",
    "Offering \"Always\" for spending or deleting: pass grants={[\"once\"]}",
  ],
  parts: [
    { name: "PermissionRequest", slot: "permission-request", description: "An Approval region; data-permission-status and data-grant." },
    { name: "PermissionRequestHeader", slot: "permission-request-header", description: "\"Permission needed\" and the waiting timer." },
    { name: "PermissionRequestTitle", slot: "permission-request-title", description: "The request as a question." },
    { name: "PermissionRequestDescription", slot: "permission-request-description", description: "What happens on each answer." },
    { name: "PermissionRequestDetails", slot: "permission-request-details", description: "Collapsible evidence." },
    { name: "PermissionScope", slot: "permission-scope", description: "Description list of what is granted." },
    { name: "PermissionScopeItem", slot: "permission-scope-item", description: "One label / value row." },
    { name: "PermissionDuration", slot: "permission-duration", description: "Radio group of durations; hidden once decided or when only one is offered." },
    { name: "PermissionRequestActions", slot: "permission-request-actions", description: "Allow (primary) and Deny while pending." },
    { name: "PermissionRequestActions (part)", slot: "permission-request-record", description: "\"Allowed for this session by you · 12:04 · after 8 s\"." },
  ],
  variants: [{ name: "status", values: ["pending", "allowed", "denied", "expired"], default: "pending" }],
  props: [
    { name: "status", type: "\"pending\" | \"allowed\" | \"denied\" | \"expired\"", description: "Controlled state." },
    { name: "onDecision", type: "(d: { allowed: boolean; grant?: \"once\" | \"session\" | \"always\" }) => void", description: "Called by Allow and Deny." },
    { name: "grants", type: "PermissionGrant[]", default: "[\"once\", \"session\", \"always\"]", description: "Durations offered." },
    { name: "grant / defaultGrant / onGrantChange", type: "PermissionGrant", description: "Chosen duration." },
    { name: "requestedAt / decidedAt / decidedBy", type: "Date | number / Date | number / string", description: "Timer and record, as in Approval." },
    { name: "labels", type: "Partial<Record<PermissionGrant, string>>", description: "PermissionDuration: custom option labels." },
    { name: "allowLabel / denyLabel", type: "ReactNode", default: "\"Allow\" / \"Deny\"", description: "PermissionRequestActions button text." },
  ],
  states: ["data-permission-status=pending|allowed|denied|expired", "data-grant=once|session|always", "data-status (from Approval)"],
  tokens: ["moment-muted", "moment-border", "primary", "primary-foreground", "foreground", "card", "border", "muted-foreground", "ring", "font-display", "text-heading-3", "text-label", "text-caption"],
  motion: ["snap-in", "morph", "enter-content", "press", "hover"],
  accessibility: {
    role: "region labelled by its title, containing a radio group",
    keyboard: [
      { keys: "Tab", action: "Reaches the duration group, Allow and Deny" },
      { keys: "Arrow keys", action: "Move between durations" },
      { keys: "Space", action: "Select the focused duration" },
    ],
    notes: [
      "Announced once as \"Decision needed: <title>\" and never steals focus (inherited from Approval).",
      "Choosing \"Always\" shows a one-line note on how to revoke it.",
      "The scope stays visible in the record, so the audit trail reads in place.",
    ],
  },
  registryDependencies: ["utils", "status", "time", "approval", "button"],
  dependencies: ["radix-ui"],
  example: `<PermissionRequest status={status} grants={["once"]} requestedAt={askedAt} onDecision={answer}>\n  <PermissionRequestHeader />\n  <PermissionRequestTitle>Spend up to €240 at Office Supply Co.?</PermissionRequestTitle>\n  <PermissionScope>\n    <PermissionScopeItem label="Card">Visa •••• 4412</PermissionScopeItem>\n    <PermissionScopeItem label="Limit">€240.00, one charge</PermissionScopeItem>\n  </PermissionScope>\n  <PermissionDuration />\n  <PermissionRequestActions allowLabel="Allow this purchase" />\n</PermissionRequest>`,
});
