import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "ReviewHighlights",
  slug: "review-highlights",
  kind: "core",
  group: "Reviews",
  summary: "What reviews talk about: a short summary (editorial or AI, disclosed) and topic chips with mention counts and a +/− sentiment mark, optionally filtering the list.",
  use: ["\"Customers say\" and \"Guests mention\" blocks above reviews", "Topic filters fed by review analysis"],
  avoid: ["Inventing topics or summaries without data", "Scores per category: use ReviewCategoryBreakdown"],
  parts: [
    { name: "ReviewHighlights", slot: "review-highlights", description: "Section with a heading." },
    { name: "(internal)", slot: "review-highlights-summary", description: "Summary; data-by ai | editorial." },
  ],
  variants: [{ name: "summaryBy", values: ["editorial", "ai"], default: "editorial", description: "AI summaries use the agent's green and a disclosure." }],
  props: [
    { name: "topics", type: "{ label, count, sentiment?, icon? }[]", description: "Mentions." },
    { name: "summary / basedOn", type: "ReactNode / number", description: "Paragraph and how many reviews it comes from." },
    { name: "selected / onSelectedChange", type: "string[]", description: "Chips become filter toggles." },
    { name: "noun", type: "string", description: "\"guests\": counts read \"mentioned by 42 guests\"." },
    { name: "max", type: "number", default: "8", description: "Chips before Show all." },
    { name: "labels", type: "Partial<ReviewHighlightsLabels>", description: "Every string, for translation: title, summary credit and AI disclaimer, topic list name, spoken counts and sentiment, Show all / fewer; counts arrive formatted in the locale. Defaults in defaultReviewHighlightsLabels." },
  ],
  states: ["aria-pressed (chips)", "aria-expanded (show all)", "data-sentiment", "data-by"],
  tokens: ["highlight", "highlight-foreground", "input", "raised", "ai", "ai-muted", "ai-border", "muted-foreground", "primary"],
  motion: ["press"],
  accessibility: {
    role: "region",
    keyboard: [{ keys: "Enter / Space", action: "Toggle a topic, show all" }],
    notes: ["Each chip reads \"Spotless, mentioned in 42 reviews, mostly positive\".", "Sentiment is a + or − mark and words, never colour alone.", "AI summaries say so and say they can miss things."],
  },
  registryDependencies: ["utils", "icons", "format", "locale-provider", "review-list"],
  dependencies: [],
  example: `<ReviewHighlights summaryBy="ai" basedOn={128} summary={<p>Guests say the flat is spotless and quiet, and the host answers fast.</p>} topics={[{ label: "Spotless", count: 42, sentiment: "positive" }, { label: "Street noise", count: 6, sentiment: "negative" }]} />`,
});
