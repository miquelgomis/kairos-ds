import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "PageSkeleton",
  slug: "page-skeleton",
  kind: "core",
  group: "Feedback",
  summary: "Ready-made loading layouts for whole pages (dashboard, list, detail, article, settings, chat), built from the Skeleton parts, aria-busy and announced once.",
  use: ["Next.js loading.tsx files", "Route-level suspense fallbacks"],
  avoid: ["A single component loading: use its Skeleton composite"],
  parts: [
    { name: "PageSkeleton", slot: "page-skeleton", description: "A SkeletonRegion; data-layout." },
  ],
  variants: [
    { name: "layout", values: ["dashboard", "list", "detail", "article", "settings", "chat"], default: "—" },
  ],
  props: [
    { name: "label", type: "string", default: "\"Loading page\"", description: "Region name, spoken once if slow." },
  ],
  states: ["data-layout", "aria-busy"],
  tokens: ["foreground", "border", "card"],
  motion: ["loading"],
  accessibility: {
    role: "region (aria-busy)",
    keyboard: [],
    notes: ["One announcement for the page, not one per skeleton.", "Every layout is designed for 390px phones as well."],
  },
  registryDependencies: ["skeleton"],
  dependencies: [],
  example: "export default function Loading() {\n  return <PageSkeleton layout=\"dashboard\" />;\n}",
});
