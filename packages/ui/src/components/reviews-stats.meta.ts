import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "ReviewsStats",
  slug: "reviews-stats",
  kind: "core",
  group: "Reviews",
  summary: "Reviews dashboard figures: average rating, reviews received, reply rate and median reply time with deltas and sparklines, then the rating trend and the volume per period.",
  use: ["Host, seller and admin review dashboards"],
  avoid: ["Public pages: use ReviewSummary or RatingBadge"],
  parts: [
    { name: "ReviewsStats", slot: "reviews-stats", description: "Section with heading, tiles and charts." },
    { name: "(internal)", slot: "reviews-stats-tile", description: "One Stat tile." },
  ],
  variants: [],
  props: [
    { name: "average / count / replyRate / medianReplyHours", type: "{ value, previous?, trend? }", description: "Figures; reply time going down is good news." },
    { name: "history", type: "{ period, average, reviews }[]", description: "LineChart of the average and BarChart of the volume." },
    { name: "scale / periodLabel", type: "5 | 10 / string", default: "5 / vs previous period", description: "Scale and the comparison words." },
    { name: "chartInitialDimension", type: "{ width, height }", description: "Size before measurement (SSR, tests)." },
    { name: "labels", type: "Partial<ReviewsStatsLabels>", description: "Every string, for translation: title, comparison period, tile names, pts, chart names and Goal. Defaults in defaultReviewsStatsLabels." },
  ],
  states: ["data-trend (deltas)"],
  tokens: ["card", "border", "foreground", "muted-foreground", "success", "destructive", "chart-2"],
  motion: ["chart enter (reduced-motion aware)"],
  accessibility: {
    role: "region",
    keyboard: [{ keys: "Arrows (chart)", action: "Move the chart cursor" }],
    notes: ["Deltas say up or down in words; colour only says good or bad.", "Charts carry a spoken summary and a data table from the chart suite."],
  },
  registryDependencies: ["utils", "format", "bar-chart", "line-chart", "locale-provider", "review-inbox", "stat"],
  dependencies: ["recharts"],
  example: `<ReviewsStats average={{ value: 4.7, previous: 4.6 }} count={{ value: 86, previous: 71 }} replyRate={{ value: 0.92, previous: 0.85 }} medianReplyHours={{ value: 6, previous: 9 }} history={history} />`,
});
