import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "StreamingText",
  slug: "streaming-text",
  kind: "agent",
  group: "Conversation",
  summary: "Model output that grows as it is written, with a caret and a busy state.",
  use: ["Rendering an answer token by token"],
  avoid: ["Typewriter effects on text that is already complete"],
  parts: [{ name: "StreamingText", slot: "streaming-text", description: "Container; the caret follows its last child." }],
  variants: [],
  props: [
    { name: "streaming", type: "boolean", description: "Tokens still arriving." },
    { name: "announceOnComplete", type: "boolean | string", default: "false", description: "Speak once when done." },
  ],
  states: ["data-streaming", "aria-busy"],
  tokens: ["ai", "foreground", "text-body"],
  motion: ["loading"],
  accessibility: {
    keyboard: [],
    notes: [
      "aria-busy while streaming: assistive tech waits for the full answer.",
      "Never a live region per token.",
      "Wrap children in block elements (<p>) so the caret lands at the end of the last one.",
    ],
  },
  registryDependencies: ["utils", "announce"],
  dependencies: [],
  example: `<StreamingText streaming={status === "streaming"}><p>{text}</p></StreamingText>`,
});
