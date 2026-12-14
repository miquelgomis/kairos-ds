import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "PromptInput",
  slug: "prompt-input",
  kind: "agent",
  group: "Conversation",
  summary: "Where a person instructs an agent. Enter sends; the send button becomes Stop while the agent works.",
  use: ["Chat and command surfaces for agents"],
  avoid: ["Ordinary form text: use Textarea"],
  parts: [
    { name: "PromptInput", slot: "prompt-input", description: "The <form>; owns value and status." },
    { name: "PromptInputTextarea", slot: "prompt-input-textarea", description: "Auto-growing textarea." },
    { name: "PromptInputToolbar", slot: "prompt-input-toolbar", description: "Row for attachments, model picker and submit." },
    { name: "PromptInputSubmit", slot: "prompt-input-submit", description: "Send, or Stop while streaming." },
  ],
  variants: [{ name: "status", values: ["idle", "streaming"], default: "idle" }],
  props: [
    { name: "onSubmit", type: "(prompt: string) => void | false", description: "Receives the trimmed prompt; return false to keep the text." },
    { name: "onStop", type: "() => void", description: "Interrupts the agent." },
    { name: "status", type: "\"idle\" | \"streaming\"", default: "\"idle\"", description: "Streaming swaps Send for Stop." },
    { name: "value / defaultValue / onValueChange", type: "string", description: "Controlled or uncontrolled text." },
  ],
  states: ["data-status", ":focus-within"],
  tokens: ["card", "input", "ring", "foreground", "muted-foreground", "secondary", "radius-xl"],
  motion: ["hover"],
  accessibility: {
    role: "form",
    keyboard: [
      { keys: "Enter", action: "Sends (not while composing with an IME)" },
      { keys: "Shift+Enter", action: "New line" },
    ],
    notes: ["Stop is always enabled while streaming: interrupting must never wait.", "The textarea is labelled \"Prompt\" by default."],
  },
  registryDependencies: ["utils", "button"],
  dependencies: [],
  example: `<PromptInput status={status} onSubmit={send} onStop={stop}>\n  <PromptInputTextarea />\n  <PromptInputToolbar><PromptInputSubmit /></PromptInputToolbar>\n</PromptInput>`,
});
