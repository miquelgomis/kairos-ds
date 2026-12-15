import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "ReviewWall",
  slug: "review-wall",
  kind: "core",
  group: "Reviews",
  summary: "A masonry wall of reviews (wall of love) with source chips and Show more, local or from the server.",
  use: ["Landing pages for SaaS and apps", "A reviews page that reads like a collage"],
  avoid: ["Ordered, filterable reviews: use ReviewList with ReviewFilters", "A handful of quotes: use ReviewCarousel or Testimonial"],
  parts: [{ name: "ReviewWall", slot: "review-wall", description: "Section with heading, source chips, the columns and Show more." }],
  variants: [{ name: "columns", values: ["2", "3", "4"], default: "3" }],
  props: [
    { name: "reviews", type: "ReviewData[]", description: "With sources for the filter." },
    { name: "pageSize", type: "number", default: "9", description: "Shown at first and per Show more; 0 for all." },
    { name: "onLoadMore / hasMore / loading", type: "() => void / boolean / boolean", description: "Server paging." },
    { name: "sourceFilter", type: "boolean", default: "true", description: "Chips when there are two or more sources." },
    { name: "cardVariant / clamp", type: "\"card\" | \"quote\" / number", default: "card / 8", description: "Card style." },
    { name: "labels", type: "Partial<ReviewWallLabels>", description: "Every string, for translation: wall name, source chips, Show more and its announcement; counts arrive formatted in the locale. Defaults in defaultReviewWallLabels." },
  ],
  states: ["aria-pressed (source chips)"],
  tokens: ["card", "border", "foreground", "highlight", "highlight-foreground", "input"],
  motion: ["press"],
  accessibility: {
    role: "region",
    keyboard: [{ keys: "Enter / Space", action: "Filter by source, show more" }],
    notes: ["CSS columns keep DOM order top to bottom per column; screen readers read the list in order.", "Show more moves focus to the first new review and announces how many were added."],
  },
  registryDependencies: ["utils", "announce", "format", "button", "locale-provider", "review-card", "review-list"],
  dependencies: [],
  example: `<ReviewWall title="Loved by small teams" reviews={reviews} pageSize={9} />`,
});
