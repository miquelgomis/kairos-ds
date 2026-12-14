import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "ProsCons",
  slug: "pros-cons",
  kind: "core",
  group: "Reviews",
  summary: "Two lists, pros and cons, with headings and + / − marks, side by side or stacked; readable without colour.",
  use: ["Editorial reviews and comparisons", "Review highlights (\"What people like / don't\")"],
  avoid: ["Feature comparison across products: use ComparisonTable"],
  parts: [
    { name: "ProsCons", slot: "pros-cons", description: "Root; data-layout columns | stacked." },
    { name: "(internal)", slot: "pros-cons-pros", description: "Pros section." },
    { name: "(internal)", slot: "pros-cons-cons", description: "Cons section." },
  ],
  variants: [{ name: "layout", values: ["columns", "stacked"], default: "columns" }],
  props: [
    { name: "pros / cons", type: "ReactNode[]", description: "The items." },
    { name: "prosTitle / consTitle", type: "ReactNode", default: "Pros / Cons", description: "Headings." },
    { name: "prosIcon / consIcon", type: "ReactNode", description: "Your own marks, from any icon source." },
    { name: "framed / headingLevel", type: "boolean / 2 | 3 | 4", default: "true / 3", description: "Cards around each list; heading level." },
  ],
  states: ["data-layout"],
  tokens: ["card", "border", "success", "success-foreground", "destructive", "destructive-foreground"],
  motion: [],
  accessibility: { role: "region (each list)", keyboard: [], notes: ["Headings say which list is which; marks are aria-hidden.", "Stacks on phones."] },
  registryDependencies: ["utils", "icons"],
  dependencies: [],
  example: `<ProsCons pros={["Bright, legible dial", "200 m water resistance"]} cons={["Bracelet pulls hair"]} />`,
});
