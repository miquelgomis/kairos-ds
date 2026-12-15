import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "ReviewModerationQueue",
  slug: "review-moderation-queue",
  kind: "core",
  group: "Reviews",
  summary: "Back-office queue of held and reported reviews: why each is here (reports, automatic flags, author history), the review, and approve / reject with a reason / escalate, one by one or in bulk, keyboard first, with undo.",
  use: ["Marketplace, store and community review moderation", "Any UGC queue that decides on reviews"],
  avoid: ["Owners replying to reviews: use ReviewInbox", "Generic tables of records: use DataTable"],
  parts: [
    { name: "ReviewModerationQueue", slot: "review-moderation-queue", description: "Section with heading, filter chips, bulk bar and items." },
    { name: "(internal)", slot: "moderation-bulk-bar", description: "Select all and bulk actions (toolbar)." },
    { name: "(internal)", slot: "moderation-item", description: "One item; data-state open | selected | approve | reject | escalate." },
  ],
  variants: [],
  props: [
    { name: "items", type: "ModerationItem[]", description: "{ review, target?, reports?, flags?, authorHistory? }." },
    { name: "onDecision", type: "(ids, decision, reason?) => void | Promise<void>", description: "approve | reject | escalate." },
    { name: "onUndo", type: "(id) => void", description: "Shows Undo on decided items." },
    { name: "rejectReasons", type: "string[]", default: "defaultRejectReasons", description: "Reasons in the Reject menu." },
    { name: "filter / defaultFilter / onFilterChange", type: "\"pending\" | \"flagged\" | \"all\"", default: "pending", description: "Which items show." },
    { name: "shortcuts", type: "boolean", default: "true", description: "A, R, E, X, J/K on the focused item." },
    { name: "labels", type: "ReviewModerationQueueLabelsInput", description: "Every string, for translation: title, filters, bulk bar, shortcut hints, decisions and announcements; counts arrive formatted in the locale. Defaults in defaultReviewModerationQueueLabels." },
  ],
  states: ["data-state (items)", "aria-pressed (filters)", "aria-busy (items)"],
  tokens: ["card", "border", "foreground", "muted-foreground", "warning", "warning-foreground", "raised", "highlight", "highlight-foreground", "ring"],
  motion: ["snap-in"],
  accessibility: {
    role: "region",
    keyboard: [
      { keys: "J / K", action: "Next / previous item" },
      { keys: "A", action: "Approve the focused item" },
      { keys: "R", action: "Open the reject reasons" },
      { keys: "E", action: "Escalate" },
      { keys: "X", action: "Select or unselect" },
    ],
    notes: ["Items are focusable articles with aria-keyshortcuts; shortcuts only fire when the item itself has focus.", "Every decision is announced and can be undone.", "Reports use the warning fill with a flag icon and words."],
  },
  registryDependencies: ["utils", "icons", "announce", "format", "button", "checkbox", "dropdown-menu", "kbd", "locale-provider", "review-card", "review-list"],
  dependencies: [],
  example: `<ReviewModerationQueue items={queue} onDecision={(ids, decision, reason) => api.moderate(ids, decision, reason)} onUndo={api.undo} />`,
});
