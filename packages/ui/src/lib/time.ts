/**
 * Time formatting for agent activity. Machine time is shown as a timecode
 * (T+00:03.9), human-facing durations as words a person would say ("38 s").
 */

/** Shown in place of a time that isn't a finite number (NaN, Infinity), so nothing fake is printed. */
const UNKNOWN = "—";

/** "T+00:03.9" (tenths), or "T+1:02:03.9" past an hour. A non-finite time prints "—". */
export function formatTimecode(ms: number): string {
  if (!Number.isFinite(ms)) return UNKNOWN;
  const clamped = Math.max(0, ms);
  const tenths = Math.floor((clamped % 1000) / 100);
  const totalSeconds = Math.floor(clamped / 1000);
  const s = totalSeconds % 60;
  const m = Math.floor(totalSeconds / 60) % 60;
  const h = Math.floor(totalSeconds / 3600);
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `T+${h}:${pad(m)}:${pad(s)}.${tenths}` : `T+${pad(m)}:${pad(s)}.${tenths}`;
}

/** "0.4 s", "38 s", "1 min 04 s", "2 h 05 min". A non-finite duration prints "—". */
export function formatDuration(ms: number): string {
  if (!Number.isFinite(ms)) return UNKNOWN;
  const clamped = Math.max(0, ms);
  if (clamped < 10_000) return `${(Math.floor(clamped / 100) / 10).toFixed(1)} s`;
  const totalSeconds = Math.floor(clamped / 1000);
  if (totalSeconds < 60) return `${totalSeconds} s`;
  const minutes = Math.floor(totalSeconds / 60);
  if (minutes < 60) return `${minutes} min ${String(totalSeconds % 60).padStart(2, "0")} s`;
  return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, "0")} min`;
}

/** Spoken form for assistive tech: "1 minute 4 seconds". A non-finite duration reads "unknown duration". */
export function describeDuration(ms: number): string {
  if (!Number.isFinite(ms)) return "unknown duration";
  const totalSeconds = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor(totalSeconds / 60) % 60;
  const s = totalSeconds % 60;
  const part = (n: number, unit: string) => (n ? `${n} ${unit}${n === 1 ? "" : "s"}` : "");
  return [part(h, "hour"), part(m, "minute"), part(s, "second")].filter(Boolean).join(" ") || "0 seconds";
}

/** ISO 8601 duration for <time dateTime>. */
export function isoDuration(ms: number): string {
  return `PT${(Number.isFinite(ms) ? Math.max(0, ms) / 1000 : 0).toFixed(1)}S`;
}
