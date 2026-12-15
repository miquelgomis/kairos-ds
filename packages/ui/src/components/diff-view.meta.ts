import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "DiffView",
  slug: "diff-view",
  kind: "agent",
  group: "Trust & control",
  summary: "A unified diff of what an agent changed, legible without colour.",
  use: ["Evidence inside an Approval", "Reviewing an agent's edits"],
  avoid: ["Whole-file display: use a code block"],
  parts: [{ name: "DiffView", slot: "diff-view", description: "A <figure> with an optional file caption and a <pre> of lines." }],
  variants: [],
  props: [
    { name: "labels", type: "Partial<DiffViewLabels>", description: "Every string, for translation: scrollLabel(file) (the scrollLabel prop still wins), summary(added, removed, fmt) and the Added:/Removed: line prefixes read by screen readers. Defaults in defaultDiffViewLabels." },
    { name: "scrollLabel", type: "string", default: "\"Diff of <file>\"", description: "Name of the code region while long lines make it scroll (it becomes focusable then). Make it unique when a page shows several diffs." },
    { name: "lines", type: "DiffLine[]", description: "Lines; build them with parseUnifiedDiff()." },
    { name: "file", type: "string", description: "Path shown in the caption with +/− counts." },
  ],
  states: ["data-type=add|remove|context (on lines)"],
  tokens: ["card", "border", "success", "destructive", "muted-foreground", "font-mono", "text-code"],
  motion: ["stream"],
  accessibility: {
    role: "figure",
    keyboard: [],
    notes: ["Lines are <ins> and <del> with an sr-only \"Added:\"/\"Removed:\" prefix; line numbers are hidden from assistive tech."],
  },
  registryDependencies: ["utils"],
  dependencies: [],
  example: `<DiffView file="src/auth.ts" lines={parseUnifiedDiff(patch)} />`,
});
