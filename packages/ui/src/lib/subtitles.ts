/**
 * Subtitle helpers for Video: SRT to WebVTT, and telling the two apart.
 * Pure functions, no DOM, SSR safe.
 */

const MAX_CHARS = 2 * 1024 * 1024;

/** True when the text already is WebVTT. */
export function isWebVtt(text: string): boolean {
  return /^\uFEFF?WEBVTT(?:[ \t].*)?(?:\r?\n|$)/.test(text);
}

/** True for a URL that points at an .srt file. */
export function isSrtUrl(src: string): boolean {
  return /\.srt(?:[?#].*)?$/i.test(src.trim());
}

/**
 * Converts SubRip (.srt) text to WebVTT so a <track> can load it. WebVTT input is
 * returned as is. Commas in timestamps become dots, hours are added when missing,
 * ASS position tags ({\an8}) are dropped, and cue numbers stay as cue identifiers.
 * Blocks without a valid timing line are skipped. Never throws.
 */
export function srtToVtt(text: unknown): string {
  if (typeof text !== "string") return "WEBVTT\n";
  const source = (text.length > MAX_CHARS ? text.slice(0, MAX_CHARS) : text).replace(/^\uFEFF/, "");
  if (isWebVtt(source)) return source;
  const blocks = source.replace(/\r\n|\r/g, "\n").split(/\n[ \t]*\n+/);
  const out: string[] = [];
  const stamp = (h: string | undefined, m: string, s: string, ms: string | undefined) =>
    `${(h ?? "0").padStart(2, "0")}:${m.padStart(2, "0")}:${s.padStart(2, "0")}.${(ms ?? "0").padEnd(3, "0").slice(0, 3)}`;
  const TIMING = /^\s*(?:(\d{1,2}):)?(\d{1,2}):(\d{1,2})(?:[,.](\d{1,3}))?\s*-->\s*(?:(\d{1,2}):)?(\d{1,2}):(\d{1,2})(?:[,.](\d{1,3}))?(.*)$/;
  for (const block of blocks) {
    const lines = block.split("\n").filter((l) => l.trim());
    const at = lines.findIndex((l) => TIMING.test(l));
    if (at < 0) continue;
    const m = TIMING.exec(lines[at]!)!;
    const cueText = lines
      .slice(at + 1)
      .map((l) => l.replace(/\{\\[^}]*\}/g, "").trimEnd())
      .filter((l) => l.trim())
      // "-->" inside cue text would end the cue early in WebVTT.
      .map((l) => l.replace(/-->/g, "→"));
    if (!cueText.length) continue;
    const id = at > 0 ? lines[at - 1]!.trim().replace(/-->/g, "") : "";
    const settings = (m[9] ?? "").replace(/\b[XY][12]:\d+/gi, "").trim();
    out.push(
      [id, `${stamp(m[1], m[2]!, m[3]!, m[4])} --> ${stamp(m[5], m[6]!, m[7]!, m[8])}${settings ? ` ${settings}` : ""}`, ...cueText].filter(Boolean).join("\n"),
    );
  }
  return `WEBVTT\n\n${out.join("\n\n")}${out.length ? "\n" : ""}`;
}

/** Cue text without WebVTT markup (<i>, <b>, <v Speaker>, timestamps), entities decoded. */
export function plainCueText(text: string): string {
  return text
    .replace(/<[^>]*>/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&lrm;|&rlm;/g, "")
    .replace(/&amp;/g, "&");
}
