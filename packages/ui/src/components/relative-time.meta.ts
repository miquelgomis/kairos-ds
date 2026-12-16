import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "RelativeTime",
  slug: "relative-time",
  kind: "core",
  group: "Data display",
  summary: "\"3 minutes ago\", \"in 2 days\", \"yesterday\" in the locale's words, inside a <time> element that keeps updating.",
  use: ["Activity feeds, last-run and last-edited stamps", "Deadlines where the distance matters more than the date"],
  avoid: ["Exact timestamps people compare or copy: use formatDateTime", "Durations of a run: use Timer or formatDuration"],
  parts: [{ name: "RelativeTime", slot: "relative-time", description: "A <time dateTime> element; title carries the full date and time." }],
  variants: [{ name: "formatStyle", values: ["long", "short", "narrow"], default: "long", description: "\"in 3 days\" / \"in 3 days\" / \"in 3d\"." }],
  props: [
    { name: "date", type: "Date | number | string", description: "The moment. An unparsable string, Invalid Date or NaN renders an empty <time>, never throws." },
    { name: "numeric", type: "\"auto\" | \"always\"", default: "\"auto\"", description: "auto says \"yesterday\", always says \"1 day ago\"." },
    { name: "now", type: "Date | number", description: "Pin the clock (tests, screenshots, demos). Then the server prints the relative text too." },
    { name: "live", type: "boolean", default: "true", description: "Refresh: every second under a minute, every 30 s under an hour, every 5 min under a day, then hourly." },
    { name: "locale", type: "string", default: "LocaleProvider", description: "Words and digits: hace 3 minutos, vor 3 Minuten, 3 分前." },
  ],
  states: [],
  tokens: [],
  motion: [],
  accessibility: {
    keyboard: [],
    notes: [
      "Not a live region: the text updates quietly, so screen readers are not interrupted every minute.",
      "The server and hydrating render print the absolute date (UTC unless the LocaleProvider sets a time zone), so hydration matches; the relative text appears right after. useHydratedNow() exposes the same clock for your own relative labels.",
      "useHydrationSafeTimeZone() gives the zone for your own absolute timestamps: the LocaleProvider zone, else UTC on the server and during hydration, then the browser zone. Kairos components that print instants (audit log, approvals, status pages, account security, data table date-times) use it.",
      "title and dateTime keep the exact moment available to hover and to machines.",
    ],
  },
  registryDependencies: ["utils", "locale-provider"],
  dependencies: [],
  example: `<RelativeTime date={run.finishedAt} />`,
});
