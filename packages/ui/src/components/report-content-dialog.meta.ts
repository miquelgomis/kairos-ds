import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "ReportContentDialog",
  slug: "report-content-dialog",
  kind: "core",
  group: "Reviews",
  summary: "Report a review, comment or post: reasons with descriptions, details (required for some), block the author, what happens next, and a confirmation.",
  use: ["The Report action on any user content (EU DSA notice and action)", "Opened from ReviewReport or a menu item"],
  avoid: ["Contacting support about an order: use a support form", "Moderators deciding: use ReviewModerationQueue"],
  parts: [
    { name: "ReportContentDialog", slot: "report-content-dialog", description: "The dialog content; data-state-step form | submitting | done." },
    { name: "(internal)", slot: "report-content-dialog-done", description: "Confirmation." },
  ],
  variants: [],
  props: [
    { name: "trigger", type: "ReactElement", description: "Opens the dialog (asChild)." },
    { name: "open / defaultOpen / onOpenChange", type: "boolean", description: "Control it." },
    { name: "subject", type: "string", default: "review", description: "\"Report this comment\"." },
    { name: "reasons / detailsRequiredFor", type: "ReportReason[] / string[]", default: "defaultReportReasons / [\"other\"]", description: "Reason list." },
    { name: "blockAuthor", type: "string", description: "Offer \"Also block {name}\"." },
    { name: "onSubmit", type: "({ reason, details, block }) => void | Promise<void>", description: "A rejection keeps the form and shows the message." },
    { name: "nextSteps", type: "ReactNode", description: "What happens after reporting." },
    { name: "labels", type: "ReportContentDialogLabelsInput", description: "Every string, for translation: default reasons' words, title (with the subject), fields, errors, next steps, buttons and confirmation. Defaults in defaultReportContentDialogLabels." },
  ],
  states: ["data-state-step", "aria-busy"],
  tokens: ["popover", "border", "foreground", "muted-foreground", "primary", "success", "success-foreground", "destructive"],
  motion: ["overlay", "snap-in"],
  accessibility: {
    role: "dialog",
    keyboard: [
      { keys: "Arrows", action: "Move between reasons" },
      { keys: "Escape", action: "Close" },
      { keys: "Enter", action: "Send" },
    ],
    notes: ["Reasons are a radio group with descriptions inside each label.", "Missing reason or details show inline errors after the first send.", "Sending is announced; focus stays in the dialog on the confirmation."],
  },
  registryDependencies: ["utils", "icons", "announce", "button", "checkbox", "dialog", "field", "radio-group", "textarea"],
  dependencies: [],
  example: `<ReportContentDialog trigger={<ReviewReport />} blockAuthor="Ines R." onSubmit={async (report) => api.report(reviewId, report)} />`,
});
