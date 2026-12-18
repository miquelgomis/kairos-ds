// Pure helpers, kept out of any "use client" module so Server Components can call them.

const segmenter = typeof Intl !== "undefined" && "Segmenter" in Intl ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : null;

/** The first user-perceived character: an emoji, an astral letter or a letter with its accents stays whole. */
function firstGrapheme(word: string): string {
  if (segmenter) {
    for (const { segment } of segmenter.segment(word)) return segment;
    return "";
  }
  return Array.from(word)[0] ?? "";
}

/** Up to two initials from a display name: "Ana María López" → "AL". */
export function initialsOf(name: string | null | undefined): string {
  const words = String(name ?? "").trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "";
  const first = firstGrapheme(words[0]!);
  const last = words.length > 1 ? firstGrapheme(words[words.length - 1]!) : "";
  return (first + last).toUpperCase();
}

/** One or two letters for a brand: "Northwind Cloud" → "NC", "fieldkit" → "F". Punctuation is ignored. */
export function monogramOf(name: string | null | undefined, letters: 1 | 2 = 2): string {
  const raw = String(name ?? "");
  const clean = raw.replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ").trim();
  const initials = initialsOf(clean || raw);
  return letters === 1 ? firstGrapheme(initials) : initials;
}
