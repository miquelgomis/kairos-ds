import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Separator",
  slug: "separator",
  kind: "core",
  group: "Layout",
  summary: "A 1px divider between groups of content.",
  use: ["Dividing groups inside menus, toolbars and cards"],
  avoid: ["Spacing alone already separates the groups"],
  parts: [{ name: "Separator", slot: "separator", description: "The line." }],
  variants: [{ name: "orientation", values: ["horizontal", "vertical"], default: "horizontal" }],
  props: [{ name: "decorative", type: "boolean", default: "true", description: "When false, exposes role=separator to assistive tech." }],
  states: ["data-orientation"],
  tokens: ["border"],
  motion: [],
  accessibility: { role: "none | separator", keyboard: [], notes: ["Decorative by default; set decorative={false} when the division carries meaning."] },
  registryDependencies: ["utils"],
  dependencies: ["radix-ui"],
  example: `<Separator />`,
});
