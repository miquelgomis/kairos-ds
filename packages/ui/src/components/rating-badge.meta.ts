import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "RatingBadge",
  slug: "rating-badge",
  kind: "core",
  group: "Reviews",
  summary: "A compact aggregate rating: score, stars (or a 0–10 tile), review count and source, inline, as a pill or a small card, optionally linking to the reviews.",
  use: ["Heroes, headers and footers of local businesses, SaaS and stores (\"4.8 on Google\")", "Next to a price or a call to action"],
  avoid: ["The full distribution: use ReviewSummary", "Third-party logos you are not licensed to use: pass text, or your own sourceIcon"],
  parts: [{ name: "RatingBadge", slot: "rating-badge", description: "Root (div, a with href, or your element with asChild); data-size." }],
  variants: [{ name: "size", values: ["inline", "pill", "card"], default: "pill" }],
  props: [
    { name: "rating / scale / count", type: "number / 5 | 10 / number", description: "The aggregate." },
    { name: "source / sourceIcon", type: "string / ReactNode", description: "Where reviews live; neutral, no bundled logos." },
    { name: "label", type: "string", description: "\"Excellent\"." },
    { name: "href / external", type: "string / boolean", description: "Make it a link; absolute links open in a new tab." },
    { name: "asChild", type: "boolean", default: "false", description: "Your own element (e.g. Next.js Link) with the badge styles." },
    { name: "labels", type: "Partial<RatingBadgeLabels>", description: "Every string, for translation: review count, the spoken sentence, on, and the new-tab note; numbers arrive formatted in the locale. Defaults in defaultRatingBadgeLabels." },
  ],
  states: ["data-size"],
  tokens: ["card", "border", "foreground", "muted-foreground", "ring"],
  motion: ["hover lift (link)"],
  accessibility: {
    keyboard: [{ keys: "Enter", action: "Follow the link" }],
    notes: ["One sentence for screen readers: \"Rated 4.8 out of 5 from 1,284 reviews on Google\"; the visual parts are hidden from them.", "Pair with aggregateRatingJsonLd for search results."],
  },
  registryDependencies: ["utils", "format", "slot", "locale-provider", "rating"],
  dependencies: [],
  example: `<RatingBadge rating={4.8} count={1284} source="Google" href="https://g.page/r/…" />\n<RatingBadge size="card" rating={9.1} scale={10} label="Superb" count={412} source="our guests" />`,
});
