import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "ReviewCategoryBreakdown",
  slug: "review-category-breakdown",
  kind: "core",
  group: "Reviews",
  summary: "Average scores per category (cleanliness, accuracy, location, battery…) as labelled bars or an icon tile grid.",
  use: ["Stay pages (Airbnb's six categories, Booking's sub-scores)", "Editorial reviews with criteria scores", "Employer and app reviews with sub-ratings"],
  avoid: ["The overall star distribution: use ReviewSummary", "One reviewer's own category scores: use ReviewCategoryScores in ReviewList"],
  parts: [
    { name: "ReviewCategoryBreakdown", slot: "review-category-breakdown", description: "Root; data-layout bars | tiles." },
    { name: "(internal)", slot: "review-category", description: "One category." },
    { name: "(internal)", slot: "review-category-track", description: "Bar track (foreground/15)." },
  ],
  variants: [
    { name: "layout", values: ["bars", "tiles"], default: "bars" },
    { name: "columns", values: ["1", "2", "3"], default: "2 (bars), 3 (tiles)" },
  ],
  props: [
    { name: "categories", type: "{ label, value, icon?, description? }[]", description: "Icons from any source." },
    { name: "scale", type: "number", default: "5", description: "Top of the scale (5, 10, 100)." },
    { name: "label", type: "string", default: "Ratings by category", description: "Name of the list." },
    { name: "labels", type: "Partial<ReviewCategoryBreakdownLabels>", description: "Every string, for translation: the list name and the spoken out of n (label wins). Defaults in defaultReviewCategoryBreakdownLabels." },
  ],
  states: ["data-layout"],
  tokens: ["foreground", "muted-foreground", "border", "card"],
  motion: [],
  accessibility: { role: "list", keyboard: [], notes: ["Each score reads \"4.9 out of 5\"; bars are decorative.", "Icons are aria-hidden; the label carries the meaning."] },
  registryDependencies: ["utils", "format", "locale-provider"],
  dependencies: [],
  example: `<ReviewCategoryBreakdown categories={[{ label: "Cleanliness", value: 4.9 }, { label: "Accuracy", value: 4.8 }, { label: "Check-in", value: 5 }, { label: "Communication", value: 4.9 }, { label: "Location", value: 4.7 }, { label: "Value", value: 4.6 }]} />`,
});
