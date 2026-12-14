import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Result",
  slug: "result",
  kind: "core",
  group: "Feedback",
  summary: "The outcome of a flow as a page or panel: success, error, warning or info, with a drawn mark, a title, a line of detail, optional details and the next actions.",
  use: ["\"Order placed\", \"Email verified\", \"Payment failed\", \"Unsubscribed\"", "The end of a wizard or checkout"],
  avoid: ["Nothing to show yet: use EmptyState", "404 and 500 pages: use ErrorPage", "Transient confirmation: use a toast"],
  parts: [
    { name: "Result", slot: "result", description: "Root; data-status, data-size." },
    { name: "ResultIcon", slot: "result-icon", description: "The round status mark; children replace the default glyph." },
    { name: "ResultTitle", slot: "result-title", description: "h2 in the display face." },
    { name: "ResultDescription", slot: "result-description", description: "One line of detail." },
    { name: "ResultContent", slot: "result-content", description: "Details: a summary, a reference." },
    { name: "ResultActions", slot: "result-actions", description: "Next steps; stack on phones." },
  ],
  variants: [
    { name: "status", values: ["success", "error", "warning", "info", "neutral"], default: "neutral" },
    { name: "size", values: ["page", "panel"], default: "panel" },
  ],
  props: [
    { name: "live", type: "boolean", default: "false", description: "Announce on appear: role=status (alert for errors)." },
    { name: "asChild", type: "boolean", default: "false", description: "" },
  ],
  states: ["data-status", "data-size"],
  tokens: ["success", "destructive", "warning", "info", "foreground", "card", "border", "muted-foreground"],
  motion: ["snap-in", "reveal"],
  accessibility: {
    role: "status / alert (when live)",
    keyboard: [],
    notes: ["The mark is decorative; the title says the outcome.", "One primary action at most: the next step."],
  },
  registryDependencies: ["slot", "icon"],
  dependencies: ["class-variance-authority"],
  example: "<Result status=\"success\" size=\"page\" live>\n  <ResultIcon />\n  <ResultTitle>Order placed</ResultTitle>\n  <ResultDescription>We sent the receipt to ana@example.com.</ResultDescription>\n  <ResultActions><Button>Track order</Button></ResultActions>\n</Result>",
});
