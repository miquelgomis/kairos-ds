import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "ReviewCarousel",
  slug: "review-carousel",
  kind: "core",
  group: "Reviews",
  summary: "Review cards in a row that pages sideways, with the aggregate badge, a See all link, arrows and a progress line, built on CardCarousel.",
  use: ["Google or Trustpilot style review widgets on local business, store and landing pages", "Featured reviews on a product page"],
  avoid: ["Made-up testimonials: every review needs a real author, date and source", "Many reviews to read: use ReviewList or ReviewWall"],
  parts: [{ name: "ReviewCarousel", slot: "review-carousel", description: "Wrapper around a labelled CardCarousel." }],
  variants: [{ name: "cardVariant", values: ["card", "quote"], default: "card" }],
  props: [
    { name: "reviews", type: "ReviewData[]", description: "Real reviews, with dates and sources." },
    { name: "title / headingLevel / label", type: "ReactNode / 2 | 3 | 4 / string", default: "What customers say", description: "Heading and carousel name." },
    { name: "aggregate", type: "{ rating, count, source?, sourceIcon?, scale?, label? }", description: "RatingBadge in the header." },
    { name: "seeAll", type: "{ href, label? }", description: "Link to every review." },
    { name: "perView / clamp / loop", type: "CardsPerView / number / boolean", default: "{ base: 1, sm: 2, lg: 3 } / 5 / false", description: "Layout." },
    { name: "labels", type: "Partial<ReviewCarouselLabels>", description: "Every string, for translation: title, carousel name, See all reviews, and the carousel's own words (carousel). Defaults in defaultReviewCarouselLabels." },
  ],
  states: ["data-state in-view | out-of-view (items)"],
  tokens: ["card", "border", "foreground", "muted-foreground", "primary"],
  motion: ["carousel scroll"],
  accessibility: {
    role: "region (carousel)",
    keyboard: [
      { keys: "Tab", action: "Each card's controls; focus scrolls the card into view" },
      { keys: "ArrowLeft / ArrowRight", action: "Previous / next page" },
    ],
    notes: ["Cards are named \"3 of 12\".", "Text is clamped with Read more, never cut silently."],
  },
  registryDependencies: ["utils", "icons", "card-carousel", "rating-badge", "review-card"],
  dependencies: [],
  example: `<ReviewCarousel aggregate={{ rating: 4.8, count: 1284, source: "Google" }} seeAll={{ href: "https://g.page/r/…" }} reviews={reviews} />`,
});
