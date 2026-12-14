import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Skeleton",
  slug: "skeleton",
  kind: "core",
  group: "Feedback",
  summary: "A placeholder with the shape of content that is loading.",
  use: ["Content with a known layout that arrives in under a few seconds"],
  avoid: ["Agent work of unknown length: use Thinking or StepList, which say what is happening"],
  parts: [{ name: "Skeleton", slot: "skeleton", description: "The placeholder block." }],
  variants: [],
  props: [],
  states: [],
  tokens: ["muted", "foreground"],
  motion: ["loading"],
  accessibility: { keyboard: [], notes: ["aria-hidden. Put aria-busy=\"true\" on the loading region instead.", "The sweep stops under reduced motion."] },
  registryDependencies: ["utils"],
  dependencies: [],
  example: `<div aria-busy="true"><Skeleton className="h-4 w-48" /></div>`,
});
