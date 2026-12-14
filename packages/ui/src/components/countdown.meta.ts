import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Countdown",
  slug: "countdown",
  kind: "core",
  group: "Data display",
  summary: "Time remaining to a moment (a sale end, an event start), as tabular figures with localised unit labels, words for screen readers, and an end state at zero.",
  use: ["Sales and launches", "Webinars and events", "Maintenance windows"],
  avoid: ["Time since something: use RelativeTime or Elapsed", "Fake urgency that resets on reload: don't"],
  parts: [
    { name: "Countdown", slot: "countdown", description: "Root, role=timer; data-state pending, running or ended." },
    { name: "unit", slot: "countdown-unit", description: "One block (blocks variant); data-unit." },
    { name: "ended", slot: "countdown-ended", description: "The end state." },
  ],
  variants: [
    { name: "variant", values: ["blocks", "inline"], default: "blocks" },
    { name: "precision", values: ["minute", "second"], default: "second" },
  ],
  props: [
    { name: "to", type: "Date | number | string", description: "The moment." },
    { name: "hideZeroDays", type: "boolean", default: "true", description: "" },
    { name: "onComplete", type: "() => void", description: "Once, at zero." },
    { name: "completedLabel", type: "ReactNode", default: "\"Ended\"", description: "Shown and announced at zero." },
    { name: "label", type: "string", default: "\"Time left\"", description: "Prefix for screen readers." },
    { name: "locale", type: "string", description: "Override the LocaleProvider." },
    { name: "countdownParts / describeCountdown", type: "function", description: "Helpers." },
  ],
  states: ["data-state=pending|running|ended"],
  tokens: ["card", "border", "foreground", "muted-foreground"],
  motion: ["snap-in"],
  accessibility: {
    role: "timer",
    keyboard: [],
    notes: ["Screen readers get words at minute precision (\"Time left: 2 days, 4 hours and 12 minutes\"), never a ticking second; aria-live is off.", "Reaching zero is announced once.", "Renders \"--\" until mounted, so server and client never disagree."],
  },
  registryDependencies: ["locale-provider", "announce"],
  dependencies: [],
  example: "<Countdown to=\"2026-12-24T23:59:00Z\" label=\"Sale ends in\" onComplete={refresh} />",
});
