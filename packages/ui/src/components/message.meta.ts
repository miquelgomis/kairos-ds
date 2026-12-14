import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Message",
  slug: "message",
  kind: "agent",
  group: "Conversation",
  summary: "One turn in a conversation. The person writes in the serif voice, the agent in the interface voice.",
  use: ["Chat transcripts", "Comment threads between people and agents"],
  avoid: ["Avatars as the only author signal: MessageAuthor says who spoke"],
  parts: [
    { name: "Message", slot: "message", description: "An <article> for one turn." },
    { name: "MessageAuthor", slot: "message-author", description: "Who and when." },
    { name: "MessageContent", slot: "message-content", description: "The text." },
    { name: "MessageActions", slot: "message-actions", description: "Copy, retry, feedback." },
  ],
  variants: [{ name: "from", values: ["user", "agent", "system"], default: "agent" }],
  props: [],
  states: ["data-from"],
  tokens: ["muted", "muted-foreground", "foreground", "font-serif", "text-body-lg"],
  motion: ["hover"],
  accessibility: {
    role: "article",
    keyboard: [],
    notes: ["Actions are always in the tab order; they only fade on devices that can hover."],
  },
  registryDependencies: ["utils"],
  dependencies: ["class-variance-authority"],
  example: `<Message from="user"><MessageContent>Make the login page accessible.</MessageContent></Message>`,
});
