import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "ReviewFilters",
  slug: "review-filters",
  kind: "core",
  group: "Reviews",
  summary: "Search inside reviews, star chips with counts, with photos, verified only, topic chips, language and sort, plus a pure filterReviews helper.",
  use: ["Above a long review list on product, stay and place pages", "Back-office review lists"],
  avoid: ["Fewer than about 10 reviews: just list them", "Catalogue filters: use FilterPanel"],
  parts: [
    { name: "ReviewFilters", slot: "review-filters", description: "Root." },
    { name: "(internal)", slot: "review-filters-count", description: "\"24 reviews match these filters\"." },
  ],
  variants: [],
  props: [
    { name: "value / defaultValue / onValueChange", type: "ReviewFilterValue", description: "{ query, ratings, withPhotos, verified, topics, language, sort }." },
    { name: "ratingCounts", type: "Record<number, number>", description: "Counts on star chips; empty ones are disabled." },
    { name: "topics", type: "{ label, count?, icon? }[]", description: "Topic chips; icons from any source." },
    { name: "languages", type: "{ value, label }[]", description: "Language select when two or more." },
    { name: "sortOptions", type: "SortOption[]", default: "reviewSortOptions", description: "Most relevant, newest, highest, lowest, most helpful." },
    { name: "search / photosFilter / verifiedFilter / verifiedLabel", type: "boolean / string", default: "true", description: "Which controls show." },
    { name: "resultCount", type: "number", description: "Printed and announced when it changes." },
    { name: "filterReviews", type: "(reviews, value) => reviews", description: "Applies a value to ReviewData." },
    { name: "labels", type: "ReviewFiltersLabelsInput", description: "Every string, for translation: sort names, search, language, chips, result count and Clear filters; counts arrive formatted in the locale. Defaults in defaultReviewFiltersLabels." },
  ],
  states: ["aria-pressed (chips)"],
  tokens: ["foreground", "muted-foreground", "input", "highlight", "highlight-foreground", "accent"],
  motion: ["press"],
  accessibility: {
    role: "group",
    keyboard: [
      { keys: "Enter / Space", action: "Toggle a chip" },
      { keys: "Escape (search)", action: "Clear the search" },
    ],
    notes: ["Chips are toggle buttons (aria-pressed) in a named group.", "The result count is announced politely after each change.", "Chips wrap on phones; nothing scrolls sideways."],
  },
  registryDependencies: ["utils", "icons", "announce", "format", "locale-provider", "review-card", "review-list", "search-input", "select", "sort-select"],
  dependencies: [],
  example: `const [filters, setFilters] = useState<ReviewFilterValue>({});\nconst shown = filterReviews(reviews, filters);\n\n<ReviewFilters value={filters} onValueChange={setFilters} ratingCounts={{ 5: 98, 4: 21, 3: 6, 2: 2, 1: 1 }} topics={[{ label: "Cleanliness", count: 42 }]} resultCount={shown.length} />`,
});
