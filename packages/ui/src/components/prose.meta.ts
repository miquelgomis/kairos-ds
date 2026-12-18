import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Prose",
  slug: "prose",
  kind: "core",
  group: "Typography",
  summary: "Long-form styling for HTML you do not control (CMS bodies, Markdown output, help articles, changelogs) with em-based rhythm and a reading measure.",
  use: ["Blog posts, product descriptions, policies", "Rendered Markdown", "Agent answers rendered as HTML"],
  avoid: ["App UI: compose Heading, Text and Stack", "Code-heavy docs with your own components everywhere: wrap them in .not-prose or skip Prose"],
  parts: [{ name: "Prose", slot: "prose", description: "The wrapper. Styles h1–h4, p, a, strong, code, kbd, mark, lists, dl, blockquote, pre, hr, img, figure, table." }],
  variants: [
    { name: "size", values: ["sm", "md", "lg"], default: "md" },
    { name: "measure", values: ["true", "false"], default: "true", description: "Cap the line length at 68ch." },
  ],
  props: [
    { name: "as", type: "React.ElementType", default: '"div"', description: "\"article\" for a standalone piece." },
    { name: "asChild", type: "boolean", default: "false", description: "Merge onto the single child." },
  ],
  states: ["data-size"],
  tokens: ["foreground", "muted-foreground", "muted", "card", "border", "rule", "primary", "ring", "text-heading-1", "text-heading-2", "text-heading-3", "text-heading-4", "text-code", "text-caption", "highlight", "ink", "font-display", "font-mono"],
  motion: [],
  accessibility: {
    keyboard: [],
    notes: ["Links inside are underlined and get a visible focus ring.", "Heading levels come from the content; keep them in order in the source.", "Prose only styles: it does not sanitize. HTML from a CMS, an import, Markdown or any author you do not fully trust must go through a sanitizer (DOMPurify or similar) before dangerouslySetInnerHTML, or onerror handlers and javascript: links run."],
  },
  registryDependencies: ["utils", "slot"],
  dependencies: ["class-variance-authority"],
  example: `import DOMPurify from "isomorphic-dompurify";
// Prose styles HTML but never sanitizes it: clean anything you did not write yourself.
<Prose as="article" dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(post.html) }} />`,
});
