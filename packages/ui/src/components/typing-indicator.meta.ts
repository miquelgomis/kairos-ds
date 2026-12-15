import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "TypingIndicator",
  slug: "typing-indicator",
  kind: "agent",
  group: "Conversation",
  summary: "A calm line that says who is busy and, after a few seconds, for how long: \"Kairos is writing… 6 s\".",
  use: ["Between a sent message and the first token of the reply", "Support chats where a person or bot is typing"],
  avoid: ["Once tokens stream: the streaming text is the indicator", "Long multi-step work: use StepList or ToolCall"],
  parts: [{ name: "TypingIndicator", slot: "typing-indicator", description: "The line." }],
  variants: [{ name: "variant", values: ["text", "bubble"], default: "text", description: "Plain line, or shaped like an incoming message." }],
  props: [
    { name: "labels", type: "Partial<TypingIndicatorLabels>", description: "Every string, for translation: activity (default of the activity prop) and line(name, activity). Defaults in defaultTypingIndicatorLabels." },
    { name: "name", type: "string", default: "\"Kairos\"", description: "Who is busy." },
    { name: "activity", type: "string", default: "\"writing\"", description: "What they are doing." },
    { name: "startedAt", type: "Date | number", description: "Shows elapsed time after 3 s." },
    { name: "announce", type: "boolean", default: "false", description: "Makes it a status region so it is spoken once." },
  ],
  states: ["data-variant"],
  tokens: ["raised", "muted-foreground", "font-mono"],
  motion: ["fade-in", "loading (dots, expressive only)"],
  accessibility: {
    role: "status (when announce)",
    keyboard: [],
    notes: [
      "No motion by default. Under data-intensity=\"expressive\" three dots animate, and they stop under reduced motion.",
      "The ellipsis is hidden from assistive tech.",
    ],
  },
  registryDependencies: ["utils", "elapsed"],
  dependencies: ["class-variance-authority"],
  example: `<TypingIndicator name="Nora" startedAt={sentAt} variant="bubble" />`,
});
