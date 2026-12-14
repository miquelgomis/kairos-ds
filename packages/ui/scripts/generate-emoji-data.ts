/**
 * Builds src/lib/emoji-data.ts from Unicode's emoji-test.txt and the CLDR
 * English annotations (both under the Unicode License v3,
 * https://www.unicode.org/license.txt). Run it when a new Unicode emoji
 * version ships:
 *
 *   curl -sSfLo emoji-test.txt https://unicode.org/Public/emoji/latest/emoji-test.txt
 *   curl -sSfLo annotations.json https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-annotations-full/annotations/en/annotations.json
 *   curl -sSfLo derived.json https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-annotations-derived-full/annotationsDerived/en/annotations.json
 *   node scripts/generate-emoji-data.ts emoji-test.txt annotations.json derived.json
 *
 * Output: one compact string, one emoji per line, so the file stays small and
 * type-checks instantly. lib/emoji.ts parses it on first use.
 */
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const [testFile, annotationsFile, derivedFile] = process.argv.slice(2);
if (!testFile || !annotationsFile || !derivedFile) {
  console.error("usage: node scripts/generate-emoji-data.ts emoji-test.txt annotations.json derived.json");
  process.exit(1);
}

type Annotations = Record<string, { default?: string[]; tts?: string[] }>;
const main = (JSON.parse(await readFile(annotationsFile, "utf8")) as { annotations: { annotations: Annotations } }).annotations.annotations;
const derived = (JSON.parse(await readFile(derivedFile, "utf8")) as { annotationsDerived: { annotations: Annotations } }).annotationsDerived.annotations;
const lookup = (emoji: string) => main[emoji] ?? main[emoji.replace(/️/g, "")] ?? derived[emoji] ?? derived[emoji.replace(/️/g, "")];

const GROUPS: Record<string, string> = {
  "Smileys & Emotion": "smileys",
  "People & Body": "people",
  "Animals & Nature": "animals",
  "Food & Drink": "food",
  "Travel & Places": "travel",
  Activities: "activities",
  Objects: "objects",
  Symbols: "symbols",
  Flags: "flags",
};

/** Slack and GitHub names people already type, keyed by CLDR short name. The snake_case CLDR name is always a shortcode too. */
const ALIASES: Record<string, string[]> = {
  "thumbs up": ["+1", "thumbsup", "like"],
  "thumbs down": ["-1", "thumbsdown"],
  "red heart": ["heart"],
  "face with tears of joy": ["joy"],
  "grinning face with smiling eyes": ["smile"],
  "beaming face with smiling eyes": ["grin"],
  "grinning face with big eyes": ["smiley"],
  "grinning squinting face": ["laughing", "satisfied"],
  "grinning face with sweat": ["sweat_smile"],
  "rolling on the floor laughing": ["rofl"],
  "winking face": ["wink"],
  "smiling face with smiling eyes": ["blush"],
  "smiling face with halo": ["innocent"],
  "smiling face with heart-eyes": ["heart_eyes"],
  "face blowing a kiss": ["kissing_heart"],
  "face savoring food": ["yum"],
  "face with tongue": ["stuck_out_tongue"],
  "thinking face": ["thinking"],
  "unamused face": ["unamused"],
  "face with rolling eyes": ["roll_eyes"],
  "grimacing face": ["grimacing"],
  "relieved face": ["relieved"],
  "pensive face": ["pensive"],
  "sleeping face": ["sleeping"],
  "face with medical mask": ["mask"],
  "smiling face with sunglasses": ["sunglasses", "cool"],
  "confused face": ["confused"],
  "worried face": ["worried"],
  "face with open mouth": ["open_mouth"],
  "astonished face": ["astonished"],
  "flushed face": ["flushed"],
  "crying face": ["cry"],
  "loudly crying face": ["sob"],
  "face screaming in fear": ["scream"],
  "enraged face": ["rage"],
  "angry face": ["angry"],
  "pile of poo": ["poop", "hankey"],
  "see-no-evil monkey": ["see_no_evil"],
  "hundred points": ["100"],
  "party popper": ["tada"],
  "waving hand": ["wave"],
  "OK hand": ["ok_hand"],
  "clapping hands": ["clap"],
  "raising hands": ["raised_hands"],
  "folded hands": ["pray", "thanks"],
  "flexed biceps": ["muscle"],
  "index pointing up": ["point_up"],
  "victory hand": ["v"],
  "check mark button": ["white_check_mark"],
  "check mark": ["heavy_check_mark"],
  "cross mark": ["x"],
  "light bulb": ["bulb"],
  "high voltage": ["zap"],
  collision: ["boom"],
  "hot beverage": ["coffee"],
  "clinking beer mugs": ["beers"],
  memo: ["pencil"],
  pushpin: ["pin"],
  locked: ["lock"],
  "chart increasing": ["chart_with_upwards_trend"],
  "money bag": ["moneybag"],
  "wrapped gift": ["gift"],
  "broken heart": ["broken_heart"],
  sun: ["sunny"],
  "person shrugging": ["shrug"],
  "person facepalming": ["facepalm"],
  "raised hand": ["raised_hand", "hand"],
  "smiling face with open hands": ["hugs", "hugging"],
  "smiling face with horns": ["smiling_imp"],
  "slightly smiling face": ["slight_smile"],
  "face with steam from nose": ["triumph"],
  "sparkling heart": ["sparkling_heart"],
  "white heavy check mark": ["white_check_mark"],
  "red question mark": ["question"],
  "red exclamation mark": ["exclamation"],
  "no entry": ["no_entry"],
  "warning": ["warning"],
  "hourglass not done": ["hourglass"],
  "eyes": ["eyes", "looking"],
  "rocket": ["rocket", "ship"],
  "bug": ["bug"],
  "nerd face": ["nerd"],
};

const lines = (await readFile(testFile, "utf8")).split("\n");
const MODIFIERS = ["\u{1F3FB}", "\u{1F3FC}", "\u{1F3FD}", "\u{1F3FE}", "\u{1F3FF}"];

interface Entry {
  emoji: string;
  name: string;
  version: number;
  keywords: string[];
  light?: string;
  skinVersion?: number;
}

const categories: { id: string; entries: Entry[] }[] = [];
const byName = new Map<string, Entry>();
let current: { id: string; entries: Entry[] } | undefined;

for (const line of lines) {
  const group = /^# group: (.+)$/.exec(line);
  if (group) {
    const id = GROUPS[group[1]!.trim()];
    current = id ? { id, entries: [] } : undefined;
    if (current) categories.push(current);
    continue;
  }
  if (!current || line.startsWith("#") || !line.trim()) continue;
  const m = /^([0-9A-F ]+?)\s*;\s*([\w-]+)\s*#\s*(\S+)\s+E(\d+\.\d+)\s+(.+)$/.exec(line);
  if (!m) continue;
  const [, , status, emoji, version, name] = m as unknown as [string, string, string, string, string, string];
  if (status !== "fully-qualified") continue;
  const tone = /^(.+): (light|medium-light|medium|medium-dark|dark) skin tone$/.exec(name);
  if (tone) {
    // Only the single-tone light variant is kept: the others are the same sequence with another modifier.
    if (tone[2] === "light") {
      const base = byName.get(tone[1]!);
      if (base && !base.light) {
        base.light = emoji;
        const v = Number(version);
        if (v > base.version) base.skinVersion = v;
      }
    }
    continue;
  }
  if (name.includes("skin tone")) continue; // mixed tones (couples): not offered
  const annotation = lookup(emoji);
  const nameWords = new Set(name.toLowerCase().split(/[\s:,-]+/));
  const keywords = (annotation?.default ?? [])
    .map((k) => k.toLowerCase())
    .filter((k) => !nameWords.has(k) && !k.includes("|"));
  const entry: Entry = { emoji, name, version: Number(version), keywords };
  byName.set(name, entry);
  current.entries.push(entry);
}

/** How the light-tone variant is spelt: "1" when the modifier follows the first code point (no FE0F), else a template with ~. */
function skinField(entry: Entry): string {
  if (!entry.light) return "";
  const cps = [...entry.emoji];
  const first = cps[0]!;
  const rest = cps.slice(1);
  if (rest[0] === "️") rest.shift();
  const rule = first + MODIFIERS[0] + rest.join("");
  const spelt = rule === entry.light ? "1" : entry.light.split(MODIFIERS[0]!).join("~");
  return entry.skinVersion ? `${spelt}@${entry.skinVersion}` : spelt;
}

const shortcodeOf = (name: string) =>
  name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9+#*]+/g, "_")
    .replace(/^_|_$/g, "");

let total = 0;
const out: string[] = [];
for (const cat of categories) {
  out.push(`=${cat.id}`);
  for (const e of cat.entries) {
    const derivedCode = shortcodeOf(e.name);
    const aliases = (ALIASES[e.name] ?? []).filter((a) => a !== derivedCode);
    out.push([e.emoji, e.name, e.keywords.join(","), String(e.version), skinField(e), aliases.join(",")].join("\t").replace(/\t+$/, ""));
    total++;
  }
}

const header = `// Generated by scripts/generate-emoji-data.ts. Do not edit by hand.
//
// Source: Unicode emoji-test.txt (${/# Version: (.+)/.exec(lines.join("\n"))?.[1] ?? "latest"}) and CLDR English annotations.
// Copyright © 1991-2026 Unicode, Inc. Licensed under the Unicode License v3:
// https://www.unicode.org/license.txt
//
// ${total} emoji. One per line: emoji, CLDR short name, extra keywords, Emoji version,
// skin tones ("1" = modifier after the first code point, or a template with ~ for the modifier,
// optionally @version), extra shortcodes. "=id" lines start a category.
`;

await writeFile(
  join(import.meta.dirname, "..", "src", "lib", "emoji-data.ts"),
  `${header}\nconst data: string = ${JSON.stringify(out.join("\n"))};\n\nexport default data;\n`,
);
console.log(`wrote ${total} emoji in ${categories.length} categories`);
