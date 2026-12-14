import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "BlogList",
  slug: "blog-list",
  kind: "core",
  group: "Marketing",
  summary: "A list of BlogCards as a grid, a list of rows, or a featured first article over a grid.",
  use: ["Blog index pages", "Related articles"],
  avoid: ["Infinite scroll without a way to reach the footer: pair with Pagination"],
  parts: [
    { name: "BlogList", slot: "blog-list", description: "The list (inside a size container)." },
    { name: "BlogListItem", slot: "blog-list-item", description: "One list item wrapping a BlogCard." },
  ],
  variants: [
    { name: "layout", values: ["grid", "list", "featured"], default: "grid" },
    { name: "columns", values: ["2", "3"], default: "3" },
  ],
  props: [],
  states: ["data-layout"],
  tokens: ["border"],
  motion: [],
  accessibility: {
    role: "list",
    keyboard: [{ keys: "Tab", action: "One stop per article" }],
    notes: ["Screen readers announce the number of articles from the list semantics."],
  },
  registryDependencies: ["utils", "blog-card"],
  dependencies: [],
  example: `<BlogList layout="featured">\n  <BlogListItem><BlogCard orientation="horizontal">…</BlogCard></BlogListItem>\n  <BlogListItem><BlogCard>…</BlogCard></BlogListItem>\n</BlogList>`,
});
