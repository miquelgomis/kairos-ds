import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Feedback",
  slug: "feedback",
  kind: "agent",
  group: "Conversation",
  summary: "Thumbs up or down on a response, with an optional, skippable reason form after a thumbs-down.",
  use: ["Rating agent answers", "Collecting why an answer failed without forcing a form"],
  avoid: ["Star ratings of products: use Rating", "Blocking the conversation until feedback is given"],
  parts: [
    { name: "Feedback", slot: "feedback", description: "Root." },
    { name: "Feedback (button)", slot: "feedback-button", description: "Thumb toggle (aria-pressed)." },
    { name: "Feedback (form)", slot: "feedback-form", description: "Reasons and note." },
    { name: "Feedback (reason)", slot: "feedback-reason", description: "A reason toggle." },
    { name: "Feedback (comment)", slot: "feedback-comment", description: "Optional note." },
    { name: "Feedback (thanks)", slot: "feedback-thanks", description: "Confirmation once sent." },
  ],
  variants: [],
  props: [
    { name: "value / defaultValue / onValueChange", type: "\"up\" | \"down\" | null", description: "The rating. Pressing the active thumb clears it." },
    { name: "onSubmit", type: "(detail: { value, reasons, comment }) => unknown", description: "Called when the form is sent. Return a promise to wait for it: the thanks show once it resolves; a rejection or false keeps the form with an error." },
    { name: "reasons", type: "string[]", default: "five common reasons", description: "Offered after thumbs-down; [] skips the form." },
    { name: "positiveReasons", type: "string[]", default: "[]", description: "Offered after thumbs-up." },
    { name: "subject", type: "string", default: "\"response\"", description: "Used in labels: \"Good response\"." },
    { name: "upIcon", type: "ReactNode", description: "Replaces the thumbs-up glyph. Any icon source." },
    { name: "downIcon", type: "ReactNode", description: "Replaces the thumbs-down glyph. Any icon source." },
    { name: "labels", type: "Partial<FeedbackLabels>", description: "Every string, for translation: default reasons, subject, button names, form words and announcements. Defaults in defaultFeedbackLabels." },
  ],
  states: ["data-value=up|down", "data-state=rating|form|sent"],
  tokens: ["foreground", "background", "muted-foreground", "card", "border", "input", "accent", "highlight", "highlight-foreground", "ring", "text-label"],
  motion: ["press", "enter-content", "fade-in"],
  accessibility: {
    role: "group",
    keyboard: [
      { keys: "Enter / Space", action: "Toggles a thumb or a reason" },
      { keys: "Tab", action: "Moves from the thumbs into the form, which follows in reading order" },
    ],
    notes: [
      "Focus is never moved: the form appears right after the buttons and is announced.",
      "Every step (rated, form available, sent, skipped) is announced once.",
      "A send that rejects (or resolves to false) keeps the form and shows labels.failed as role=alert; thanks only follow a successful send.",
    ],
  },
  registryDependencies: ["utils", "icons", "announce", "button"],
  dependencies: [],
  example: `<Feedback onValueChange={rate} onSubmit={(d) => log(d)} />`,
});
