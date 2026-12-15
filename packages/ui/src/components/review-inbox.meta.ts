import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "ReviewInbox",
  slug: "review-inbox",
  kind: "core",
  group: "Reviews",
  summary: "The owner's list of reviews to answer: unanswered first (oldest on top, with how long they have waited), low ratings, reply rate and median reply time, and the reply box in place.",
  use: ["Host, seller and business dashboards", "Google Business or Trustpilot style reply workflows"],
  avoid: ["Approving or removing reviews: use ReviewModerationQueue"],
  parts: [
    { name: "ReviewInbox", slot: "review-inbox", description: "Section." },
    { name: "(internal)", slot: "review-inbox-item", description: "One review; data-state answered | unanswered." },
  ],
  variants: [],
  props: [
    { name: "items", type: "{ review: ReviewData, target? }[]", description: "Reviews and what they are about." },
    { name: "onReply", type: "(reviewId, text) => void | Promise<void>", description: "Publish a reply." },
    { name: "replyAs / replyRole / templates", type: "string / string / ReviewReplyTemplate[]", description: "Signature and saved replies." },
    { name: "filter / defaultFilter / onFilterChange", type: "\"unanswered\" | \"low\" | \"all\"", default: "unanswered", description: "Which reviews show." },
    { name: "lowThreshold / now", type: "number / Date", default: "3", description: "What counts as low; stable \"waiting\" on the server." },
    { name: "getReplyStats / formatReplyTime", type: "helpers", description: "Reply rate and median reply time from ReviewData." },
    { name: "labels", type: "Partial<ReviewInboxLabels>", description: "Every string, for translation: title, reply stats, filters, empty state, waiting tag, Reply; reply reaches the replies and the composer. Defaults in defaultReviewInboxLabels." },
  ],
  states: ["data-state (items)", "aria-pressed (filters)"],
  tokens: ["card", "border", "foreground", "muted-foreground", "warning", "warning-foreground", "highlight", "highlight-foreground"],
  motion: ["snap-in"],
  accessibility: {
    role: "region",
    keyboard: [{ keys: "Enter / Space", action: "Reply, use a saved reply, publish, cancel" }],
    notes: ["The reply box focuses its text area when opened.", "When a reply moves the review out of view, focus returns to the inbox heading."],
  },
  registryDependencies: ["utils", "icons", "format", "button", "locale-provider", "review-card", "review-list", "review-reply"],
  dependencies: [],
  example: `<ReviewInbox replyAs="Casa Lumen" replyRole="Host" items={items} onReply={(id, text) => api.reply(id, text)} />`,
});
