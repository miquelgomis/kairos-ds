import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Message",
  slug: "message",
  kind: "agent",
  group: "Conversation",
  summary: "One turn in a conversation. The person's words sit in a rounded bubble; the agent's are marked with its green circle.",
  use: ["Chat transcripts", "Comment threads between people and agents"],
  avoid: ["Avatars as the only author signal: MessageAuthor says who spoke"],
  parts: [
    { name: "Message", slot: "message", description: "An <article> for one turn." },
    { name: "MessageAuthor", slot: "message-author", description: "Who and when." },
    { name: "MessageContent", slot: "message-content", description: "The text." },
    { name: "MessageActions", slot: "message-actions", description: "Copy, retry, feedback." },
    { name: "MessageFailed", slot: "message-failed", description: "\"Not sent.\" with a Retry control." },
  ],
  variants: [{ name: "from", values: ["user", "agent", "system"], default: "agent" }],
  props: [
    { name: "status", type: "\"sending\" | \"sent\" | \"failed\"", description: "Delivery of a sent message; sending is drawn lighter and marked busy." },
    { name: "onRetry / reason (MessageFailed)", type: "() => void / ReactNode", description: "Retry control and what went wrong." },
    { name: "labels (MessageFailed)", type: "Partial<MessageFailedLabels>", description: "Every string, for translation: notSent (default of reason) and retry. Defaults in defaultMessageFailedLabels." },
  ],
  states: ["data-from", "data-status=sending|sent|failed"],
  tokens: ["muted", "muted-foreground", "foreground", "destructive", "border", "ring", "ai", "text-caption"],
  motion: ["enter-content", "hover"],
  accessibility: {
    role: "article",
    keyboard: [{ keys: "Enter / Space (Retry)", action: "Sends a failed message again" }],
    notes: [
      "Actions are always in the tab order; they only fade on devices that can hover.",
      "A sending message is aria-busy; attachments inside it render with MessageAttachments.",
    ],
  },
  registryDependencies: ["utils", "icon"],
  dependencies: ["class-variance-authority"],
  example: `<Message from="user"><MessageContent>Make the login page accessible.</MessageContent></Message>`,
});
