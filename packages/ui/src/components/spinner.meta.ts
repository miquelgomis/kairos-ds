import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Spinner",
  slug: "spinner",
  kind: "core",
  group: "Feedback",
  summary: "A small turning arc for brief waits. It exists for completeness: prefer Progress or Elapsed.",
  use: ["Waits under about a second where no total or start time is known", "Inside a small control, e.g. a refresh icon slot"],
  avoid: [
    "Anything with a known total: use Progress",
    "Agent work or any wait with a start time: use Elapsed (or ToolCall/Thinking), which shows time passing",
    "Whole-page loading: use Skeleton for the layout",
    "Buttons: use Button pending",
  ],
  parts: [{ name: "Spinner", slot: "spinner", description: "The arc, with a screen-reader label." }],
  variants: [{ name: "size", values: ["sm", "md", "lg"], default: "md" }],
  props: [{ name: "label", type: "string", default: "\"Loading\"", description: "Say what is loading. Pass \"\" when nearby text says it." }],
  states: ["data-size"],
  tokens: ["muted-foreground"],
  motion: ["loading"],
  accessibility: {
    role: "status",
    keyboard: [],
    notes: ["Under reduced motion the arc holds still.", "With label=\"\" it is decorative and has no role."],
  },
  registryDependencies: ["utils"],
  dependencies: [],
  example: `<Spinner label="Loading models" />`,
});
