/**
 * Lyrics for AudioPlayer: LRC parsing, plain text, and finding the line that
 * matches the playback time. Pure functions, no DOM, SSR safe.
 */

/** One timed line. time is in seconds from the start of the track; text may be empty (an instrumental gap). */
export interface LyricLine {
  time: number;
  text: string;
}

/**
 * What a track's `lyrics` accepts: LRC text, plain unsynced text, parsed lines,
 * or the URL of an .lrc or .txt file (fetched only when the lyrics are shown).
 */
export type LyricsInput = string | readonly LyricLine[];

/** Parsed lyrics: synced lines with times, or plain lines shown as static text. */
export type Lyrics = { synced: true; lines: LyricLine[] } | { synced: false; lines: string[] };

/** Inputs larger than this are cut, so a hostile file cannot stall the page. */
const MAX_CHARS = 512 * 1024;
const MAX_LINES = 5000;

const STAMP = /\[(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?\]/y;
const OFFSET = /^\s*\[offset:\s*([+-]?\d+)\s*\]\s*$/i;
/** Enhanced LRC word stamps, <mm:ss.xx>, are dropped from the text. */
const WORD_STAMP = /<\d{1,3}:\d{1,2}(?:[.:]\d{1,3})?>/g;

function stampSeconds(m: string, s: string, frac: string | undefined): number | null {
  const sec = Number(s);
  if (sec >= 60) return null;
  const f = frac ? Number(frac) / 10 ** frac.length : 0;
  return Number(m) * 60 + sec + f;
}

/**
 * Parses LRC text into lines sorted by time. Handles several timestamps on one line
 * ([00:12.00][00:40.00] chorus), the [offset:±ms] tag (positive shows lines sooner),
 * and ignores metadata tags ([ar:], [ti:], …) and lines without a timestamp.
 * Never throws: anything that is not LRC gives an empty list.
 */
export function parseLrc(text: unknown): LyricLine[] {
  if (typeof text !== "string" || !text) return [];
  const source = text.length > MAX_CHARS ? text.slice(0, MAX_CHARS) : text;
  const rows = source.replace(/^\uFEFF/, "").split(/\r\n|\r|\n/);
  let offset = 0;
  const out: LyricLine[] = [];
  for (const row of rows) {
    const off = OFFSET.exec(row);
    if (off) {
      const n = Number(off[1]);
      if (Number.isFinite(n)) offset = n / 1000;
      continue;
    }
    const line = row.trimStart();
    const times: number[] = [];
    STAMP.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = STAMP.exec(line))) {
      const t = stampSeconds(match[1]!, match[2]!, match[3]);
      if (t !== null) times.push(t);
    }
    if (!times.length) continue;
    const clean = line
      .replace(/^(\[[^\]]*\])+/, "")
      .replace(WORD_STAMP, "").replace(/\s+/g, " ").trim();
    for (const t of times) {
      if (out.length >= MAX_LINES) break;
      out.push({ time: Math.max(0, t - offset), text: clean });
    }
  }
  // A stable sort keeps lines that share a time in file order.
  return out.map((l, i) => [l, i] as const).sort((a, b) => a[0].time - b[0].time || a[1] - b[1]).map(([l]) => l);
}

/** True for a string that names a file rather than holding the lyrics. */
export function isLyricsUrl(value: string): boolean {
  const s = value.trim();
  if (!s || /[\r\n]/.test(s) || s.startsWith("[")) return false;
  return /^(https?:\/\/|\/|\.{1,2}\/|blob:)/i.test(s) || /\.(lrc|txt)([?#].*)?$/i.test(s);
}

/** Cleans parsed lines given by hand: drops non-finite times and non-string text, sorts by time. */
function cleanLines(lines: readonly unknown[]): LyricLine[] {
  const out: LyricLine[] = [];
  for (const raw of lines.slice(0, MAX_LINES)) {
    if (!raw || typeof raw !== "object") continue;
    const { time, text } = raw as Partial<LyricLine>;
    if (typeof time !== "number" || !Number.isFinite(time)) continue;
    out.push({ time: Math.max(0, time), text: typeof text === "string" ? text : "" });
  }
  return out.map((l, i) => [l, i] as const).sort((a, b) => a[0].time - b[0].time || a[1] - b[1]).map(([l]) => l);
}

/**
 * Turns any lyrics input (text or lines; not a URL) into lyrics to show:
 * LRC with timestamps becomes synced lines, anything else plain lines.
 * Returns null when there is nothing to show.
 */
export function parseLyrics(input: unknown): Lyrics | null {
  if (Array.isArray(input)) {
    const lines = cleanLines(input);
    return lines.some((l) => l.text) ? { synced: true, lines } : null;
  }
  if (typeof input !== "string") return null;
  const synced = parseLrc(input);
  if (synced.some((l) => l.text)) return { synced: true, lines: synced };
  const source = input.length > MAX_CHARS ? input.slice(0, MAX_CHARS) : input;
  // Plain text: metadata tags and stray stamps are dropped; blank lines keep stanzas apart.
  const plain = source
    .replace(/^\uFEFF/, "")
    .split(/\r\n|\r|\n/)
    .filter((l) => !/^\s*\[[a-z]+:[^\]]*\]\s*$/i.test(l))
    .map((l) => l.replace(/^(\[[^\]]*\])+/, "").trim())
    .slice(0, MAX_LINES);
  while (plain.length && !plain[0]) plain.shift();
  while (plain.length && !plain[plain.length - 1]) plain.pop();
  return plain.some(Boolean) ? { synced: false, lines: plain } : null;
}

/**
 * The index of the line playing at `time`: the last line that starts at or before it,
 * or -1 before the first line. Binary search, so it is cheap on every timeupdate.
 */
export function activeLyricIndex(lines: readonly LyricLine[], time: number): number {
  if (!lines.length || !Number.isFinite(time)) return -1;
  let lo = 0;
  let hi = lines.length - 1;
  let found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if ((lines[mid]?.time ?? Infinity) <= time) {
      found = mid;
      lo = mid + 1;
    } else hi = mid - 1;
  }
  return found;
}
