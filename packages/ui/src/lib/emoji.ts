/**
 * Emoji data, search and preferences, with no React and no dependencies.
 *
 * The built-in dataset (lib/emoji-data.ts, ~36 kB gzipped) is generated from
 * Unicode's emoji-test.txt and the CLDR English annotations, under the
 * Unicode License v3. It is loaded with a dynamic import the first time a
 * picker or an autocomplete needs it, so bundles that never show one do not
 * carry it. Apps can bring their own data instead (another language, a newer
 * version) through `fromEmojibase()`, `fromEmojiMart()` or `parseEmojiData()`.
 */

/** 0 = no modifier (the yellow default), 1 light … 5 dark. */
export type EmojiSkinTone = 0 | 1 | 2 | 3 | 4 | 5;

export const SKIN_TONE_MODIFIERS = ["", "\u{1F3FB}", "\u{1F3FC}", "\u{1F3FD}", "\u{1F3FE}", "\u{1F3FF}"] as const;

export interface EmojiItem {
  /** Stable id: the snake_case CLDR name ("thumbs_up"), or your id for custom emoji. */
  id: string;
  /** The native glyph. Absent for custom image emoji. */
  native?: string;
  /** Image for custom emoji (a company logo, a team mascot). */
  src?: string;
  /** Short name, lower case as CLDR writes it: "thumbs up". */
  name: string;
  /** Search words besides the name. */
  keywords: readonly string[];
  /** Typed names without colons, first is canonical: ["thumbs_up", "+1", "thumbsup"]. */
  shortcodes: readonly string[];
  /** Category id. */
  category: string;
  /** Emoji version it appeared in (1, 13.1, 15). Used to hide glyphs older systems draw as boxes. */
  version?: number;
  /** The five toned forms, light to dark, when the emoji takes a skin tone. */
  skins?: readonly string[];
  /** Emoji version of the toned forms when newer than the base. */
  skinVersion?: number;
}

export interface EmojiCategory {
  id: string;
  /** Fallback label; the picker's `labels.categories` wins. */
  label: string;
  emojis: readonly EmojiItem[];
}

export interface EmojiData {
  categories: readonly EmojiCategory[];
}

/** Built-in category ids, in display order. */
export const EMOJI_CATEGORIES = ["smileys", "people", "animals", "food", "travel", "activities", "objects", "symbols", "flags"] as const;

export const EMOJI_CATEGORY_LABELS: Record<string, string> = {
  frequent: "Frequently used",
  custom: "Custom",
  smileys: "Smileys & emotion",
  people: "People & body",
  animals: "Animals & nature",
  food: "Food & drink",
  travel: "Travel & places",
  activities: "Activities",
  objects: "Objects",
  symbols: "Symbols",
  flags: "Flags",
};

/** "thumbs up" → "thumbs_up", "flag: España" → "flag_espana". */
export function toShortcode(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9+#*]+/g, "_")
    .replace(/^_|_$/g, "");
}

/** Lower case, no accents, no surrounding colons: what search compares. */
export function normalizeEmojiQuery(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/^:+|:+$/g, "")
    .trim();
}

const stripVS = (s: string) => s.replace(/️/g, "");

/** "1" → modifier after the first code point; "x~y" → template; optional "@14" version. */
function expandSkins(native: string, field: string): { skins: string[]; version?: number } {
  const [spec, v] = field.split("@") as [string, string | undefined];
  const skins = SKIN_TONE_MODIFIERS.slice(1).map((mod) => {
    if (spec !== "1") return spec.split("~").join(mod);
    const cps = [...native];
    const first = cps.shift()!;
    if (cps[0] === "️") cps.shift();
    return first + mod + cps.join("");
  });
  return { skins, version: v ? Number(v) : undefined };
}

/** Parses the compact format of lib/emoji-data.ts (one emoji per tab-separated line, "=id" category lines). */
export function parseEmojiData(raw: string, labels: Record<string, string> = EMOJI_CATEGORY_LABELS): EmojiData {
  const categories: { id: string; label: string; emojis: EmojiItem[] }[] = [];
  let current: (typeof categories)[number] | undefined;
  for (const line of raw.split("\n")) {
    if (!line) continue;
    if (line.startsWith("=")) {
      const id = line.slice(1);
      current = { id, label: labels[id] ?? id, emojis: [] };
      categories.push(current);
      continue;
    }
    if (!current) continue;
    const [native = "", name = "", keywords = "", version = "", skin = "", aliases = ""] = line.split("\t");
    const id = toShortcode(name);
    const item: EmojiItem = {
      id,
      native,
      name,
      keywords: keywords ? keywords.split(",") : [],
      shortcodes: aliases ? [id, ...aliases.split(",")] : [id],
      category: current.id,
      version: version ? Number(version) : undefined,
    };
    if (skin) {
      const { skins, version: sv } = expandSkins(native, skin);
      item.skins = skins;
      if (sv) item.skinVersion = sv;
    }
    current.emojis.push(item);
  }
  return { categories };
}

let builtin: Promise<EmojiData> | undefined;

/** The built-in English dataset, loaded once on first call (a separate chunk in bundlers). */
export function loadEmojiData(): Promise<EmojiData> {
  // A failed import is not cached: the next caller (a retry, another picker) tries again.
  builtin ??= import("./emoji-data.ts")
    .then((m) => parseEmojiData(m.default))
    .catch((error: unknown) => {
      builtin = undefined;
      throw error;
    });
  return builtin;
}

// ── Adapters ─────────────────────────────────────────────────────────────

interface EmojibaseEmoji {
  label?: string;
  annotation?: string;
  unicode?: string;
  emoji?: string;
  hexcode?: string;
  group?: number;
  order?: number;
  tags?: string[];
  shortcodes?: string[];
  version?: number;
  skins?: { unicode?: string; emoji?: string; tone?: number | number[] }[];
}

const EMOJIBASE_GROUPS = ["smileys", "people", "components", "animals", "food", "travel", "activities", "objects", "symbols", "flags"];

/**
 * Converts emojibase data (`emojibase-data/<locale>/compact.json` or `data.json`)
 * to Kairos data. Pass shortcodes (`emojibase-data/<locale>/shortcodes/github.json`) to add typed names.
 * Useful for localised names and keywords: load emojibase-data/es/compact.json and pass it in.
 */
export function fromEmojibase(
  list: readonly EmojibaseEmoji[],
  options: { shortcodes?: Record<string, string | string[]>; labels?: Record<string, string> } = {},
): EmojiData {
  const labels = options.labels ?? EMOJI_CATEGORY_LABELS;
  const map = new Map<string, EmojiItem[]>();
  const sorted = [...list].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  for (const e of sorted) {
    const native = e.unicode ?? e.emoji;
    const name = e.label ?? e.annotation;
    if (!native || !name || e.group === undefined || e.group === 2) continue;
    const category = EMOJIBASE_GROUPS[e.group] ?? "symbols";
    const extra = e.hexcode ? options.shortcodes?.[e.hexcode] : undefined;
    const codes = [...(e.shortcodes ?? []), ...(Array.isArray(extra) ? extra : extra ? [extra] : [])];
    const id = codes[0] ?? toShortcode(name);
    const singleTone = e.skins?.filter((s) => typeof s.tone === "number").sort((a, b) => (a.tone as number) - (b.tone as number));
    const item: EmojiItem = {
      id,
      native,
      name,
      keywords: e.tags ?? [],
      shortcodes: codes.length ? [...new Set(codes)] : [id],
      category,
      version: e.version,
      skins: singleTone?.length === 5 ? singleTone.map((s) => (s.unicode ?? s.emoji)!) : undefined,
    };
    if (!map.has(category)) map.set(category, []);
    map.get(category)!.push(item);
  }
  return { categories: [...map].map(([id, emojis]) => ({ id, label: labels[id] ?? id, emojis })) };
}

interface EmojiMartData {
  categories: { id: string; emojis: string[] }[];
  emojis: Record<string, { id: string; name: string; keywords?: string[]; skins: { native: string }[]; version?: number }>;
  aliases?: Record<string, string>;
}

const EMOJI_MART_CATEGORIES: Record<string, string> = {
  people: "smileys", nature: "animals", foods: "food", activity: "activities", places: "travel",
  objects: "objects", symbols: "symbols", flags: "flags",
};

/** Converts `@emoji-mart/data` to Kairos data. emoji-mart puts smileys and people together; they stay together. */
export function fromEmojiMart(data: EmojiMartData, options: { labels?: Record<string, string> } = {}): EmojiData {
  const labels = options.labels ?? EMOJI_CATEGORY_LABELS;
  const aliases = new Map<string, string[]>();
  for (const [alias, id] of Object.entries(data.aliases ?? {})) aliases.set(id, [...(aliases.get(id) ?? []), alias]);
  return {
    categories: data.categories.map((c) => {
      const id = EMOJI_MART_CATEGORIES[c.id] ?? c.id;
      return {
        id,
        label: labels[id] ?? c.id,
        emojis: c.emojis.flatMap((key) => {
          const e = data.emojis[key];
          if (!e?.skins[0]) return [];
          return [{
            id: e.id,
            native: e.skins[0].native,
            name: e.name.toLowerCase(),
            keywords: e.keywords ?? [],
            shortcodes: [e.id, ...(aliases.get(e.id) ?? [])],
            category: id,
            version: e.version,
            skins: e.skins.length === 6 ? e.skins.slice(1).map((s) => s.native) : undefined,
          } satisfies EmojiItem];
        }),
      };
    }),
  };
}

// ── Lookup and search ────────────────────────────────────────────────────

export interface EmojiIndex {
  data: EmojiData;
  all: readonly EmojiItem[];
  byId: Map<string, EmojiItem>;
  /** Native glyph without variation selectors and skin modifiers → item. */
  byNative: Map<string, EmojiItem>;
  byShortcode: Map<string, EmojiItem>;
}

const indexCache = new WeakMap<EmojiData, EmojiIndex>();
const stripTone = (s: string) => stripVS(s).replace(/[\u{1F3FB}-\u{1F3FF}]/gu, "");

/** Lookup tables over a dataset, built once per dataset object. */
export function indexEmojiData(data: EmojiData, custom: readonly EmojiItem[] = []): EmojiIndex {
  const cached = custom.length ? undefined : indexCache.get(data);
  if (cached) return cached;
  const all = [...custom, ...data.categories.flatMap((c) => c.emojis)];
  const index: EmojiIndex = { data, all, byId: new Map(), byNative: new Map(), byShortcode: new Map() };
  for (const item of all) {
    if (!index.byId.has(item.id)) index.byId.set(item.id, item);
    if (item.native) {
      const key = stripTone(item.native);
      if (!index.byNative.has(key)) index.byNative.set(key, item);
    }
    for (const code of item.shortcodes) if (!index.byShortcode.has(code)) index.byShortcode.set(code, item);
  }
  if (!custom.length) indexCache.set(data, index);
  return index;
}

/** Finds an emoji by id, shortcode (":tada:" or "tada") or glyph (toned glyphs find their base). */
export function findEmoji(index: EmojiIndex, key: string): EmojiItem | undefined {
  const code = key.replace(/^:|:$/g, "");
  return index.byId.get(code) ?? index.byShortcode.get(code) ?? index.byNative.get(stripTone(key));
}

/** The glyph in a skin tone, or the base glyph when it takes none (or the tone is newer than `maxVersion`). */
export function emojiWithSkin(item: EmojiItem, tone: EmojiSkinTone, maxVersion = Infinity): string | undefined {
  if (!tone || !item.skins || (item.skinVersion ?? 0) > maxVersion) return item.native;
  return item.skins[tone - 1] ?? item.native;
}

/** Sentence case for a CLDR name: "thumbs up" → "Thumbs up". */
export function emojiDisplayName(name: string): string {
  return name.charAt(0).toUpperCase() + name.slice(1);
}

export interface EmojiSearchOptions {
  /** Most results. Default 120. */
  limit?: number;
  /** Hide emoji newer than this Emoji version. */
  maxVersion?: number;
}

function scoreItem(item: EmojiItem, tokens: readonly string[], whole: string): number {
  let total = 0;
  const name = normalizeEmojiQuery(item.name);
  if (item.shortcodes.includes(whole.replace(/ /g, "_"))) total += 120;
  if (name === whole) total += 110;
  else if (name.startsWith(whole)) total += 80;
  for (const token of tokens) {
    let best = 0;
    for (const code of item.shortcodes) {
      if (code === token) best = Math.max(best, 70);
      else if (code.startsWith(token)) best = Math.max(best, 55);
    }
    for (const word of name.split(/[\s:_-]+/)) {
      if (word === token) best = Math.max(best, 60);
      else if (word.startsWith(token)) best = Math.max(best, 45);
    }
    for (const keyword of item.keywords) {
      const k = normalizeEmojiQuery(keyword);
      if (k === token) best = Math.max(best, 40);
      else if (k.startsWith(token)) best = Math.max(best, 25);
    }
    if (!best && token.length > 2 && name.includes(token)) best = 12;
    if (!best) return 0;
    total += best;
  }
  return total;
}

/**
 * Ranks emoji for a query: exact shortcodes and names first, then name
 * prefixes, word prefixes and keywords. Every word of the query must match.
 * "thumbs", "+1", "heart", "fire", ":tada" and a pasted 🔥 all work.
 */
export function searchEmoji(items: readonly EmojiItem[], query: string, options: EmojiSearchOptions = {}): EmojiItem[] {
  const { limit = 120, maxVersion = Infinity } = options;
  const whole = normalizeEmojiQuery(query).replace(/\s+/g, " ");
  if (!whole) return [];
  const glyph = stripTone(query.trim());
  const tokens = whole.split(/[\s_]+/).filter(Boolean);
  const scored: { item: EmojiItem; score: number; order: number }[] = [];
  items.forEach((item, order) => {
    if ((item.version ?? 0) > maxVersion) return;
    const score = item.native && stripTone(item.native) === glyph ? 200 : scoreItem(item, tokens, whole);
    if (score > 0) scored.push({ item, score, order });
  });
  // Ties go to the shorter name: "fir" means fire before firefighter.
  scored.sort((a, b) => b.score - a.score || a.item.name.length - b.item.name.length || a.order - b.order);
  return scored.slice(0, limit).map((s) => s.item);
}

// ── Preferences (recent, frequent, skin tone) ────────────────────────────

export interface EmojiPreferences {
  /** Ids, most recent first. */
  recent: string[];
  /** Id → times picked. */
  counts: Record<string, number>;
  skinTone: EmojiSkinTone;
}

export const DEFAULT_EMOJI_PREFERENCES: EmojiPreferences = Object.freeze({ recent: [], counts: {}, skinTone: 0 }) as EmojiPreferences;

const listeners = new Set<() => void>();
const snapshots = new Map<string, { raw: string | null; value: EmojiPreferences }>();

function readRaw(key: string): string | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** The stored preferences. Same object until they change, so it is safe for useSyncExternalStore. */
export function readEmojiPreferences(key = "kairos-emoji"): EmojiPreferences {
  const raw = readRaw(key);
  const cached = snapshots.get(key);
  if (cached && cached.raw === raw) return cached.value;
  let value = DEFAULT_EMOJI_PREFERENCES;
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as Partial<EmojiPreferences>;
      value = {
        recent: Array.isArray(parsed.recent) ? parsed.recent.filter((x) => typeof x === "string").slice(0, 36) : [],
        counts: parsed.counts && typeof parsed.counts === "object" ? parsed.counts : {},
        skinTone: ([0, 1, 2, 3, 4, 5] as const).includes(parsed.skinTone as EmojiSkinTone) ? (parsed.skinTone as EmojiSkinTone) : 0,
      };
    } catch {
      value = DEFAULT_EMOJI_PREFERENCES;
    }
  }
  snapshots.set(key, { raw, value });
  return value;
}

export function writeEmojiPreferences(update: (prev: EmojiPreferences) => EmojiPreferences, key = "kairos-emoji"): void {
  const next = update(readEmojiPreferences(key));
  try {
    localStorage.setItem(key, JSON.stringify(next));
  } catch {
    // Private mode or storage full: keep it in memory for this page.
    snapshots.set(key, { raw: readRaw(key), value: next });
  }
  for (const l of listeners) l();
}

/** Records a pick: moves it to the front of recent and counts it. */
export function recordEmojiUse(id: string, key = "kairos-emoji"): void {
  writeEmojiPreferences(
    (prev) => ({
      ...prev,
      recent: [id, ...prev.recent.filter((r) => r !== id)].slice(0, 36),
      counts: { ...prev.counts, [id]: (prev.counts[id] ?? 0) + 1 },
    }),
    key,
  );
}

export function subscribeEmojiPreferences(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (!event.key || event.key.startsWith("kairos-emoji") || snapshots.has(event.key)) listener();
  };
  if (typeof window !== "undefined") window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    if (typeof window !== "undefined") window.removeEventListener("storage", onStorage);
  };
}

/** Ids by use: "frequent" weighs count and recency, "recent" is last-picked first. */
export function rankEmojiUse(prefs: EmojiPreferences, mode: "frequent" | "recent"): string[] {
  if (mode === "recent") return prefs.recent;
  const recency = new Map(prefs.recent.map((id, i) => [id, prefs.recent.length - i]));
  const ids = new Set([...prefs.recent, ...Object.keys(prefs.counts)]);
  return [...ids].sort((a, b) => (prefs.counts[b] ?? 0) * 2 + (recency.get(b) ?? 0) / 4 - ((prefs.counts[a] ?? 0) * 2 + (recency.get(a) ?? 0) / 4));
}

/** Hex code points joined by "-", without variation selectors: "1f44d-1f3fd". The usual file name of emoji image sets. */
export function emojiCodepoints(native: string, separator = "-"): string {
  return [...stripVS(native)].map((c) => c.codePointAt(0)!.toString(16)).join(separator);
}
