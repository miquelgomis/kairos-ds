import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "UsageMeter",
  slug: "usage-meter",
  kind: "agent",
  group: "Execution",
  summary: "How much of a limit is used: context window, token budget, spend.",
  use: ["Showing a person how close an agent is to a limit before it hits it"],
  avoid: ["Task progress: use StepList", "Indeterminate loading: use Thinking or Skeleton"],
  parts: [{ name: "UsageMeter", slot: "usage-meter", description: "Label, values and a role=meter bar." }],
  variants: [{ name: "level", values: ["ok", "warn", "full"], default: "ok", description: "Derived from value, max and warnAt." }],
  props: [
    { name: "label", type: "string", description: "What is measured." },
    { name: "value / max", type: "number", description: "Current use and limit." },
    { name: "format", type: "(n: number) => string", description: "Value formatter; compact numbers by default." },
    { name: "warnAt", type: "number", default: "0.8", description: "Fraction at which it warns." },
    { name: "labels", type: "Partial<UsageMeterLabels>", description: "Spoken value(value, max), warn and full, for translation." },
    { name: "locale", type: "string", description: "Locale of the default compact format (\"48K\"). Server-safe, so pass it. Default \"en\"." },
  ],
  states: ["data-level=ok|warn|full"],
  tokens: ["muted", "foreground", "warning", "destructive", "muted-foreground", "font-mono"],
  motion: ["morph", "reveal"],
  accessibility: {
    role: "meter",
    keyboard: [],
    notes: ["aria-valuetext reads \"48k of 200k, nearly full\".", "A value or max that is not a finite number shows as a dash; the meter's aria values stay numbers within 0…max."],
  },
  registryDependencies: ["utils"],
  dependencies: [],
  example: `<UsageMeter label="Context" value={48_000} max={200_000} />`,
});
