import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "ReviewSummary",
  slug: "review-summary",
  kind: "core",
  group: "Reviews",
  summary: "The aggregate of a set of reviews: average (stars or a 0–10 tile), a word for it, the count, and distribution bars that can filter.",
  use: ["Top of a reviews section on a product, stay or place page", "Score bands on a 10-point scale (Booking style) with buckets"],
  avoid: ["A compact score next to a CTA: use RatingBadge", "Scores per category: use ReviewCategoryBreakdown"],
  parts: [
    { name: "ReviewSummary", slot: "review-summary", description: "Root; data-layout split | stacked | compact." },
    { name: "(internal)", slot: "review-summary-score", description: "Figure, label, stars and count." },
    { name: "(internal)", slot: "review-summary-label", description: "The word for the score." },
    { name: "(internal)", slot: "review-summary-track", description: "A distribution bar's track (foreground/15)." },
    { name: "(internal)", slot: "review-summary-fill", description: "A distribution bar's fill." },
  ],
  variants: [
    { name: "layout", values: ["split", "stacked", "compact"], default: "split" },
    { name: "scale", values: ["5", "10"], default: "5" },
  ],
  props: [
    { name: "average / count", type: "number", description: "Score and number of reviews." },
    { name: "distribution", type: "Record<number, number>", description: "Reviews per star, rows 5 to 1." },
    { name: "buckets", type: "{ value, label, count }[]", description: "Your own rows, e.g. score bands." },
    { name: "label / badge", type: "ReactNode", description: "\"Guest favourite\", an award mark." },
    { name: "onSelect / selected", type: "(value) => void / value | value[]", description: "Bars become filter toggles (aria-pressed)." },
    { name: "noun", type: "{ one, other }", default: "review / reviews", description: "Word for the count." },
    { name: "locale", type: "string", description: "Default: LocaleProvider." },
    { name: "labels", type: "Partial<ReviewSummaryLabels>", description: "Every string, for translation: count noun, spoken score, star row names and the bars' name (noun wins). Defaults in defaultReviewSummaryLabels." },
  ],
  states: ["aria-pressed / data-state on | off (bars)", "data-layout"],
  tokens: ["foreground", "muted-foreground", "highlight", "highlight-foreground", "accent", "background"],
  motion: ["layout"],
  accessibility: {
    role: "list (distribution)",
    keyboard: [{ keys: "Enter / Space", action: "Filter by a bar" }],
    notes: [
      "The figure reads \"4.6 out of 5\"; bars read \"5 stars, 98 reviews\" and the bar itself is decorative.",
      "Empty bars are disabled filters.",
      "Tracks use foreground/15 so they stay visible on cards in dark mode.",
    ],
  },
  registryDependencies: ["utils", "format", "rating", "locale-provider"],
  dependencies: [],
  example: `<ReviewSummary average={4.6} count={128} label="Guest favourite" distribution={{ 5: 98, 4: 21, 3: 6, 2: 2, 1: 1 }} />\n<ReviewSummary scale={10} average={8.7} count={412} label="Excellent" buckets={[{ value: "9", label: "Superb 9+", count: 240 }, { value: "7", label: "Good 7–9", count: 130 }, { value: "5", label: "Okay 5–7", count: 30 }, { value: "1", label: "Poor 1–5", count: 12 }]} />`,
});
