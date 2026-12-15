import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "VerdictBox",
  slug: "verdict-box",
  kind: "core",
  group: "Reviews",
  summary: "The editorial verdict at the top of a review: score tile (10, 100 or stars), award sticker, product, one-sentence verdict, best for, sub-scores, pros and cons, price, buy buttons and disclosure.",
  use: ["Review articles (Wirecutter, The Verge, RTINGS style)", "Buying guides with a pick per category"],
  avoid: ["Customer reviews: use ReviewSummary", "A product card in a grid: use ProductCard"],
  parts: [
    { name: "VerdictBox", slot: "verdict-box", description: "Section with a 2px foreground border." },
    { name: "(internal)", slot: "verdict-box-score", description: "Score tile or stars." },
    { name: "(internal)", slot: "verdict-box-award", description: "Award sticker with the kits half circle." },
  ],
  variants: [{ name: "scale", values: ["5", "10", "100"], default: "10" }],
  props: [
    { name: "labels", type: "Partial<VerdictBoxLabels>", description: "Every string, for translation: title (the title prop still wins), outOf(scale), score(figure, scale, word) for screen readers, bestFor, scoresByCriterion and the pros/cons titles. Defaults in defaultVerdictBoxLabels." },
    { name: "score / scale / scoreLabel", type: "number / 5 | 10 | 100 / string", description: "The score." },
    { name: "verdict / product / title", type: "ReactNode", default: "title: Our verdict", description: "Copy." },
    { name: "award / bestFor", type: "string / string[]", description: "\"Editor's choice\"; who it is for." },
    { name: "scores", type: "ReviewCategory[]", description: "Sub-scores (ReviewCategoryBreakdown)." },
    { name: "pros / cons", type: "ReactNode[]", description: "ProsCons as \"What we like / What we don't\"." },
    { name: "price / actions / disclosure", type: "ReactNode", description: "Price, merchant buttons, affiliate note." },
  ],
  states: [],
  tokens: ["card", "foreground", "background", "border", "sun", "muted-foreground"],
  motion: [],
  accessibility: { role: "region", keyboard: [], notes: ["The score reads \"Score: 8.6 out of 10, Excellent\".", "The sun half circle is decorative (aria-hidden)."] },
  registryDependencies: ["utils", "format", "locale-provider", "pros-cons", "rating", "review-category-breakdown"],
  dependencies: [],
  example: `<VerdictBox score={8.6} product="Tidewater 40 dive watch" award="Editor's choice" verdict="The best dive watch under €400: legible, tough and honest about its size." bestFor={["Divers on a budget"]} pros={["Legible at depth"]} cons={["Heavy bracelet"]} />`,
});
