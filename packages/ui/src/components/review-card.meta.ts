import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "ReviewCard",
  slug: "review-card",
  kind: "core",
  group: "Reviews",
  summary: "One review from data, usable on its own: reviewer, stars or score, date, verified, context, title, clamped text, translation, category scores, photos, source and the owner's reply.",
  use: ["Reviews in grids, carousels, walls, dashboards and moderation", "Showing a single featured review"],
  avoid: ["Full control of every part: compose ReviewList parts", "An invented quote: reviews need a real author, date and source"],
  parts: [{ name: "ReviewCard", slot: "review-card", description: "The article; data-variant card | plain | quote, data-status." }],
  variants: [{ name: "variant", values: ["card", "plain", "quote"], default: "card" }],
  props: [
    { name: "review", type: "ReviewData", description: "The shape every review component accepts (id, rating, scale, body, author, date, verified, source, context, photos, categories, topics, helpful, status, translation, reply, flags)." },
    { name: "clamp", type: "number", default: "5 (card), 6 (quote), none (plain)", description: "Lines before Read more." },
    { name: "showReply / showStatus", type: "boolean", default: "true / false", description: "Owner reply, moderation status." },
    { name: "headingLevel", type: "2 | 3 | 4", default: "3", description: "Title level; a visually hidden heading names untitled reviews." },
    { name: "dateFormat", type: "\"date\" | \"month\"", default: "date", description: "\"2 Nov 2026\" or \"November 2026\"." },
    { name: "footer / corner", type: "ReactNode", description: "Votes and report under the review; a checkbox or menu in the corner." },
    { name: "renderReviewText", type: "(body) => ReactNode", description: "Helper: splits string bodies into paragraphs." },
    { name: "labels", type: "ReviewListLabelsInput", description: "Words of the card and its parts, for translation (Verified purchase, Review by, Read more\u2026). Defaults in defaultReviewListLabels; inside a ReviewList its labels apply." },
  ],
  states: ["data-variant", "data-status"],
  tokens: ["card", "card-foreground", "border", "foreground", "muted-foreground", "raised"],
  motion: [],
  accessibility: {
    role: "article",
    keyboard: [{ keys: "Enter / Space", action: "Read more, show original, open photos" }],
    notes: ["Every card has a heading, visible or visually hidden (\"Review by Ines R.\").", "lang is set from review.lang so screen readers use the right voice."],
  },
  registryDependencies: ["utils", "icons", "review-list", "review-reply", "lightbox-carousel"],
  dependencies: [],
  example: `<ReviewCard review={{ id: "r1", rating: 5, author: { name: "Ines R.", subtitle: "Lisbon" }, date: new Date(2026, 10, 2), verified: "Verified stay", context: "Stayed 3 nights", title: "Bright and quiet", body: "The host left a tide table for the beach." }} />`,
});
