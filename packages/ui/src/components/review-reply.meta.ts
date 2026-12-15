import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "ReviewReply",
  slug: "review-reply",
  kind: "core",
  group: "Reviews",
  summary: "The owner's or host's public reply under a review (who, role, when, how long after) and the composer to write it, with saved replies and a character limit.",
  use: ["Host, seller, business and app developer responses", "Inside ReviewList, ReviewCard and ReviewInbox"],
  avoid: ["Threaded discussions between many people: use a comment thread", "Private messages to the reviewer"],
  parts: [
    { name: "ReviewReply", slot: "review-reply", description: "The reply panel (bg-raised)." },
    { name: "(internal)", slot: "review-reply-role", description: "Role tag: Host, Owner." },
    { name: "ReviewReplyComposer", slot: "review-reply-composer", description: "The form; data-state idle | submitting | error." },
  ],
  variants: [{ name: "mode", values: ["new", "edit"], default: "new", description: "ReviewReplyComposer button copy." }],
  props: [
    { name: "ReviewReply.author / role / avatar / date / reviewDate", type: "string / string / string | ReactNode / Date / Date", description: "\"Response from Casa Lumen · Host · 2 days later\"." },
    { name: "ReviewReply.clamp / actions", type: "number / ReactNode", default: "4", description: "Read more; edit controls." },
    { name: "ReviewReplyComposer.onSubmit", type: "(text) => void | Promise<void>", description: "A rejection shows its message." },
    { name: "ReviewReplyComposer.templates", type: "{ label, text }[]", description: "Saved replies that fill the box." },
    { name: "ReviewReplyComposer.maxLength / minLength", type: "number", default: "1000 / 1", description: "Counter and validation." },
    { name: "ReviewReplyComposer.replyingAs / guidance / autoFocus", type: "string / ReactNode / boolean", description: "Signature, public-reply guide, focus on open." },
    { name: "labels", type: "Partial<ReviewReplyLabels>", description: "Every string of ReviewReply and ReviewReplyComposer, for translation: heading, same day / later, field, guidance, counter, errors, buttons and announcements. Defaults in defaultReviewReplyLabels." },
  ],
  states: ["data-state (composer)", "aria-busy (submit)"],
  tokens: ["raised", "foreground", "muted-foreground", "border", "input", "highlight", "highlight-foreground", "destructive", "primary"],
  motion: ["press"],
  accessibility: {
    keyboard: [{ keys: "Enter / Space", action: "Use a saved reply, publish, cancel" }],
    notes: ["The counter is tied to the textarea with aria-describedby and says how many characters are too many.", "Publishing is announced politely."],
  },
  registryDependencies: ["utils", "icons", "announce", "format", "avatar", "button", "field", "locale-provider", "review-list", "textarea"],
  dependencies: [],
  example: `<ReviewReply author="Casa Lumen" role="Host" date={new Date(2026, 10, 4)} reviewDate={new Date(2026, 10, 2)}>\n  <p>Thank you, Ines. The tide table stays on the fridge for the next guests.</p>\n</ReviewReply>\n<ReviewReplyComposer replyingAs="Casa Lumen" onSubmit={publish} />`,
});
