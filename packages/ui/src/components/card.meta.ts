import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Card",
  slug: "card",
  kind: "core",
  group: "Layout",
  summary: "A bounded surface that groups one subject.",
  use: ["A self-contained object: a run, a file, a summary"],
  avoid: ["Wrapping every section of a page: whitespace and headings are usually enough", "Grids of identical cards for marketing (bento)"],
  parts: [
    { name: "Card", slot: "card", description: "The surface." },
    { name: "CardHeader", slot: "card-header", description: "Title, description and optional action." },
    { name: "CardTitle", slot: "card-title", description: "The subject." },
    { name: "CardDescription", slot: "card-description", description: "Supporting line." },
    { name: "CardAction", slot: "card-action", description: "Top-right control." },
    { name: "CardContent", slot: "card-content", description: "Body." },
    { name: "CardFooter", slot: "card-footer", description: "Actions." },
  ],
  variants: [],
  props: [],
  states: [],
  tokens: ["card", "card-foreground", "border", "muted-foreground", "radius-lg"],
  motion: [],
  accessibility: { keyboard: [], notes: ["CardTitle is a div: wrap its text in a heading of the right level for the page outline."] },
  registryDependencies: ["utils"],
  dependencies: [],
  example: `<Card>\n  <CardHeader><CardTitle>Run 42</CardTitle><CardDescription>3 files changed</CardDescription></CardHeader>\n  <CardContent>…</CardContent>\n</Card>`,
});
