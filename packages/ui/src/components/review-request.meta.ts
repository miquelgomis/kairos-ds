import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "ReviewRequest",
  slug: "review-request",
  kind: "core",
  group: "Reviews",
  summary: "The ask after a stay, an order or a visit: what it was, a quick star tap, days left, the double-blind note, an external review link, remind me later and dismiss.",
  use: ["Order and trip pages, dashboards and post-purchase screens", "Local businesses asking for a review on another site"],
  avoid: ["The review form itself: use ReviewComposer (prefill it from onRate)", "Nagging on every page: show it where the experience is"],
  parts: [{ name: "ReviewRequest", slot: "review-request", description: "Section; data-variant card | inline." }],
  variants: [{ name: "variant", values: ["card", "inline"], default: "card" }],
  props: [
    { name: "item", type: "{ title, subtitle?, image?, imageAlt? }", description: "What to review." },
    { name: "question", type: "ReactNode", default: "How was it?", description: "Heading; names the star slider." },
    { name: "onRate / rating / ratingLabels", type: "(n) => void / number / string[]", description: "Quick star tap." },
    { name: "onWrite / writeLabel", type: "() => void / string", description: "Primary action." },
    { name: "deadline / now", type: "Date", description: "\"12 days left to write a review\"." },
    { name: "doubleBlind / note", type: "boolean / ReactNode", description: "Explains when reviews publish." },
    { name: "external", type: "{ href, label }", description: "\"Review us on Google\", no logos needed." },
    { name: "onRemindLater / onDismiss", type: "() => void", description: "Later and close." },
  ],
  states: ["data-variant"],
  tokens: ["card", "border", "foreground", "muted-foreground", "primary", "accent"],
  motion: ["press"],
  accessibility: {
    role: "region",
    keyboard: [{ keys: "Arrows / digits", action: "Pick stars" }, { keys: "Enter / Space", action: "Actions" }],
    notes: ["The question names the star slider.", "External links say they open in a new tab.", "The countdown renders after mount unless `now` is passed, so server and client agree."],
  },
  registryDependencies: ["utils", "icons", "format", "button", "locale-provider", "rating"],
  dependencies: [],
  example: `<ReviewRequest item={{ title: "Casa Lumen, Lisbon", subtitle: "12–15 Nov" }} question="How was your stay?" onRate={(n) => router.push(\`/review?rating=\${n}\`)} deadline={new Date(2026, 11, 29)} doubleBlind onRemindLater={later} />`,
});
