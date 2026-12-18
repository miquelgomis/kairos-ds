import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "ContextWindow",
  slug: "context-window",
  kind: "agent",
  group: "Conversation",
  summary: "How much of the model's context is in use and by what (system, files, conversation), with a compaction hint near the limit.",
  use: ["Long agent sessions where context fills up", "A compact gauge in a prompt toolbar that opens the breakdown"],
  avoid: ["A single number against a limit with no categories: use UsageMeter"],
  parts: [
    { name: "ContextWindow", slot: "context-window", description: "Root (or the compact trigger button)." },
    { name: "ContextWindow (bar)", slot: "context-window-bar", description: "Segmented meter." },
    { name: "ContextWindow (legend)", slot: "context-window-legend", description: "Category, tokens and share." },
    { name: "ContextWindow (hint)", slot: "context-window-hint", description: "What happens next, with Compact now." },
    { name: "ContextWindow (compact)", slot: "context-window-compact", description: "The compaction control." },
    { name: "ContextWindow (popover)", slot: "context-window-popover", description: "Detail panel of the compact variant." },
  ],
  variants: [{ name: "variant", values: ["full", "compact"], default: "full", description: "Inline detail, or a small gauge button with the detail in a popover." }],
  props: [
    { name: "segments", type: "{ id, label, value }[]", description: "Tokens per category, in display order." },
    { name: "max", type: "number", description: "Window size in tokens." },
    { name: "reserved", type: "number", default: "0", description: "Tokens held back for the reply." },
    { name: "compactAt", type: "number", default: "0.8", description: "Fraction from which compaction is suggested." },
    { name: "onCompact", type: "() => void", description: "Shows Compact now." },
    { name: "format", type: "(n: number) => string", default: "compact notation", description: "How counts print." },
    { name: "label", type: "string", default: "\"Context\"", description: "Heading and meter name." },
    { name: "labels", type: "Partial<ContextWindowLabels>", description: "Every string, for translation: title, value(used, max, percent), hints, Compact now, the compact button and popover names." },
    { name: "locale", type: "string", description: "Locale of the default token format. Defaults to LocaleProvider." },
  ],
  states: ["data-level=ok|warn|full", "data-segment (bar segments)", "data-variant=compact"],
  tokens: ["foreground", "muted-foreground", "ai", "warning", "warning-foreground", "destructive", "destructive-foreground", "raised", "border", "accent", "popover", "ring", "font-mono", "text-label", "text-caption", "z-popover"],
  motion: ["layout", "snap-in", "enter-popover", "exit-popover", "press", "hover"],
  accessibility: {
    role: "meter",
    keyboard: [
      { keys: "Enter / Space (compact)", action: "Opens the breakdown" },
      { keys: "Escape", action: "Closes it" },
      { keys: "Tab", action: "Reaches Compact now when shown" },
    ],
    notes: [
      "The meter's value text states tokens, percentage and level (\"nearly full\").",
      "Categories are a definition list with numbers, so colour is never the only key.",
      "Segment tones differ in lightness and never use the accent.",
      "NaN, infinite or negative token counts (segments, max, reserved) count as 0, so nothing prints NaN or a negative share.",
    ],
  },
  registryDependencies: ["utils", "surface"],
  dependencies: ["radix-ui"],
  example: `<ContextWindow
  max={200_000}
  reserved={8_000}
  segments={[
    { id: "system", label: "System", value: 6_200 },
    { id: "files", label: "Files", value: 58_000 },
    { id: "conversation", label: "Conversation", value: 104_000 },
  ]}
  onCompact={compact}
/>`,
});
