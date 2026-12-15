import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Thinking",
  slug: "thinking",
  kind: "agent",
  group: "Execution",
  summary: "A model's reasoning trace: collapsed, honest about time, readable on demand.",
  use: ["Exposing reasoning without making people read it"],
  avoid: ["Fake progress messages: show the real trace or nothing", "Expanding it by default in chat"],
  parts: [
    { name: "Thinking", slot: "thinking", description: "Collapsible root." },
    { name: "ThinkingContent", slot: "thinking-content", description: "The trace." },
  ],
  variants: [],
  props: [
    { name: "labels", type: "Partial<ThinkingLabels>", description: "Every string, for translation: thinking (default of label), thoughtFor(ms) and thought. Defaults in defaultThinkingLabels." },
    { name: "active", type: "boolean", description: "Still reasoning: the label shimmers and the timer runs." },
    { name: "startedAt", type: "Date | number", description: "Start time for the live timer." },
    { name: "duration", type: "number", description: "ms spent, shown once done." },
    { name: "label", type: "string", default: "\"Thinking\"", description: "Label while active." },
  ],
  states: ["data-active", "data-state=open|closed", "aria-busy"],
  tokens: ["muted-foreground", "foreground", "border"],
  motion: ["loading", "enter-content", "reveal", "release"],
  accessibility: {
    role: "button + region",
    keyboard: [{ keys: "Enter / Space", action: "Shows or hides the trace" }],
    notes: ["The shimmer is replaced by plain text in forced-colors mode and stops under reduced motion."],
  },
  registryDependencies: ["utils", "icons", "time", "elapsed"],
  dependencies: ["radix-ui"],
  example: `<Thinking active={false} duration={12400}>The tests import the session helper…</Thinking>`,
});
