import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Elapsed",
  slug: "elapsed",
  kind: "agent",
  group: "Execution",
  summary: "A duration that ticks while work runs and freezes when it ends.",
  use: ["How long an agent has been working", "How long a decision has been waiting for a person"],
  avoid: ["Clock times: use <time> with a formatted date"],
  parts: [{ name: "Elapsed", slot: "elapsed", description: "A <time> element with an ISO duration." }],
  variants: [{ name: "format", values: ["duration", "timecode"], default: "duration" }],
  props: [
    { name: "since", type: "Date | number", description: "Start of the interval." },
    { name: "until", type: "Date | number", description: "End of the interval. Omit while running." },
  ],
  states: ["data-running"],
  tokens: ["muted-foreground", "font-mono"],
  motion: [],
  accessibility: {
    keyboard: [],
    notes: ["Never a live region: a ticking announcement would be noise.", "aria-label carries the spoken duration (\"1 minute 4 seconds\").", "An invalid date shows a dash (data-invalid), never NaN."],
  },
  registryDependencies: ["utils", "time"],
  dependencies: [],
  example: `<Elapsed since={run.startedAt} until={run.endedAt} />`,
});
