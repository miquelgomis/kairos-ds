import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Alert",
  slug: "alert",
  kind: "core",
  group: "Feedback",
  summary: "An inline callout in the flow of the page: info, success, warning or danger, with a title, a description and an optional action.",
  use: ["Explaining a problem next to where it happened", "A result that should stay visible: \"Index rebuilt, 2 files skipped\""],
  avoid: ["Transient confirmations: use Toast", "Site-wide announcements: use Banner", "Asking a person to approve an agent action: use Approval"],
  parts: [
    { name: "Alert", slot: "alert", description: "Root: a rounded-2xl card with the status icon on a filled status disc (alert-icon). icon replaces the glyph with any icon; null hides it." },
    { name: "AlertTitle", slot: "alert-title", description: "What happened." },
    { name: "AlertDescription", slot: "alert-description", description: "Why, and what to do." },
    { name: "AlertAction", slot: "alert-action", description: "A button or link at the trailing edge." },
  ],
  variants: [{ name: "variant", values: ["info", "success", "warning", "danger"], default: "info" }],
  props: [
    { name: "icon", type: "ReactNode | null", description: "Replace the status icon, or null for none." },
    { name: "role", type: "string", description: "Defaults to alert for warning/danger and status for info/success." },
  ],
  states: ["data-variant", "data-icon=none"],
  tokens: ["card", "card-foreground", "border", "muted-foreground", "info", "info-foreground", "success", "success-foreground", "warning", "warning-foreground", "destructive", "destructive-foreground"],
  motion: ["snap-in (icon disc)"],
  accessibility: {
    role: "alert | status",
    keyboard: [{ keys: "Tab", action: "Moves to the action, if any" }],
    notes: [
      "Warning and danger are announced when they appear (role=alert); info and success are polite (role=status).",
      "The icon shape and the title carry the meaning; colour only reinforces it.",
    ],
  },
  registryDependencies: ["utils", "icons"],
  dependencies: ["class-variance-authority"],
  example: `<Alert variant="warning">\n  <AlertTitle>Rate limit close</AlertTitle>\n  <AlertDescription>The provider allows 12 more requests this minute.</AlertDescription>\n  <AlertAction><Button size="sm" variant="outline">Slow down</Button></AlertAction>\n</Alert>`,
});
