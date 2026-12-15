import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "ToolCall",
  slug: "tool-call",
  kind: "agent",
  group: "Execution",
  summary: "One line per tool invocation, expandable to its input and output.",
  use: ["Showing what an agent did, in order, as it happens"],
  avoid: ["Hiding tool calls entirely: people trust what they can audit", "Pages of raw JSON by default: collapse it"],
  parts: [
    { name: "ToolCall", slot: "tool-call", description: "The row and its collapsible detail." },
    { name: "ToolCallContent", slot: "tool-call-content", description: "Input and output." },
  ],
  variants: [{ name: "status", values: ["pending", "running", "success", "error", "cancelled", "waiting"], default: "running" }],
  props: [
    { name: "labels", type: "Partial<ToolCallLabels>", description: "Every string, for translation: input, output, error headings, spoken status (default statusLabel) and duration(ms) (default formatDuration). Defaults in defaultToolCallLabels." },
    { name: "name", type: "string", description: "Tool name." },
    { name: "target", type: "ReactNode", description: "The key argument (a path, a URL, a query)." },
    { name: "status", type: "ActivityStatus", description: "Current state." },
    { name: "startedAt", type: "Date | number", description: "Shows a live timer while running." },
    { name: "duration", type: "number", description: "ms, shown once finished." },
    { name: "input / output", type: "ReactNode", description: "Expanded detail." },
  ],
  states: ["data-status", "data-state=open|closed"],
  tokens: ["foreground", "muted-foreground", "accent", "ai-muted", "ink", "ink-foreground", "border", "ai", "success", "destructive", "font-mono", "text-code"],
  motion: ["stream", "enter-content", "morph", "reveal", "release", "tick", "loading", "ambient"],
  accessibility: {
    role: "button (when expandable)",
    keyboard: [{ keys: "Enter / Space", action: "Expands or collapses the detail" }],
    notes: ["The trigger's name includes the tool, target and status, so a list of calls reads as a log."],
  },
  registryDependencies: ["utils", "icons", "status", "time", "elapsed"],
  dependencies: ["radix-ui"],
  example: `<ToolCall name="read_file" target="src/auth.ts" status="success" duration={420} output={contents} />`,
});
