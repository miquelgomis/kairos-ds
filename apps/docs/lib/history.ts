import history from "./history.json";

/**
 * Dates and changelog entries from lib/history.json, a snapshot of the git history
 * written by scripts/history.mjs (hosted builds may only have a shallow clone).
 */
export const commits: { hash: string; date: string; subject: string }[] = history.commits;
export const versions: Record<string, string> = history.versions;
const files: Record<string, string> = history.files;

/** Latest commit date among the given repo paths; the snapshot date when none of them is committed yet. */
export function lastUpdated(...paths: string[]): string {
  const dates = paths.map((p) => files[p]).filter((d): d is string => Boolean(d));
  return dates.sort().at(-1) ?? history.generatedAt;
}

export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Madrid" }).format(new Date(iso));
}
