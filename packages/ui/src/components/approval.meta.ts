import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Approval",
  slug: "approval",
  kind: "agent",
  group: "Trust & control",
  summary: "The moment an agent stops and a person decides. Inline, timed, and recorded once answered.",
  use: [
    "Before an agent writes, deletes, spends, sends or deploys",
    "Whenever the agent cannot undo what it is about to do",
  ],
  avoid: [
    "Confirming reversible actions: let them run and offer Undo",
    "Modal interruption: Approval sits in the flow, where the evidence is",
    "More than one pending Approval on screen: queue them",
  ],
  parts: [
    { name: "Approval", slot: "approval", description: "Section labelled by the title; owns the status." },
    { name: "ApprovalHeader", slot: "approval-header", description: "Sentence-case tag (\"Decision needed\") with the waiting timer." },
    { name: "ApprovalTitle", slot: "approval-title", description: "The question, set in the display face; h3 by default, asChild for another level." },
    { name: "ApprovalDescription", slot: "approval-description", description: "Consequences of each answer." },
    { name: "ApprovalDetails", slot: "approval-details", description: "Collapsible evidence: diff, command, payload." },
    { name: "ApprovalActions", slot: "approval-actions", description: "Buttons while pending; the decision record afterwards." },
    { name: "ApprovalApprove", slot: "approval-approve", description: "Primary button. The only coloured control on screen." },
    { name: "ApprovalReject", slot: "approval-reject", description: "Ghost button that declines." },
  ],
  variants: [{ name: "status", values: ["pending", "approved", "rejected", "expired"], default: "pending" }],
  props: [
    { name: "status", type: "\"pending\" | \"approved\" | \"rejected\" | \"expired\"", description: "Controlled state." },
    { name: "onDecision", type: "(decision: \"approved\" | \"rejected\") => void", description: "Called by the approve and reject buttons." },
    { name: "requestedAt", type: "Date | number", description: "When the agent asked; drives the waiting timer." },
    { name: "decidedAt", type: "Date | number", description: "When the person answered; shown in the record." },
    { name: "decidedBy", type: "string", description: "Who answered." },
    { name: "asChild", type: "boolean", default: "false", description: "ApprovalTitle: render your own heading element, so the level fits the page outline (`<ApprovalTitle asChild><h2>…</h2></ApprovalTitle>`)." },
    { name: "announceRequest", type: "boolean", default: "true", description: "Politely announce \"Decision needed: <title>\" when it appears." },
  ],
  states: ["data-status=pending|approved|rejected|expired"],
  tokens: ["moment-muted", "moment-border", "primary", "primary-foreground", "muted-foreground", "border", "font-display", "text-heading-3", "shadow-sm"],
  motion: ["enter-content", "morph", "reveal", "release", "tick", "loading", "ambient"],
  accessibility: {
    role: "region (section labelled by its title)",
    keyboard: [{ keys: "Tab", action: "Reaches Details, Approve and Reject in reading order" }],
    notes: [
      "Never moves focus: the person may be reading something else.",
      "ApprovalTitle is an h3; pick the level that fits the page outline with asChild.",
      "Announced once, politely, through the shared announcer.",
      "The title is a question that Approve answers completely: \"Apply 3 changes to auth.ts?\"",
    ],
  },
  registryDependencies: ["utils", "slot", "icons", "status", "time", "announce", "button", "elapsed", "icon"],
  dependencies: ["radix-ui"],
  example: `<Approval status={status} requestedAt={askedAt} decidedAt={answeredAt} decidedBy="you" onDecision={answer}>\n  <ApprovalHeader />\n  <ApprovalTitle>Apply 3 changes to auth.ts?</ApprovalTitle>\n  <ApprovalDescription>Tests run after. Nothing is pushed.</ApprovalDescription>\n  <ApprovalDetails label="Show changes" openLabel="Hide changes"><DiffView file="auth.ts" lines={diff} /></ApprovalDetails>\n  <ApprovalActions>\n    <ApprovalApprove>Apply changes</ApprovalApprove>\n    <ApprovalReject />\n  </ApprovalActions>\n</Approval>`,
});
