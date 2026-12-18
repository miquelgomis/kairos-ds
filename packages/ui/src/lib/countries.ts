/**
 * Country data on Intl only: ISO 3166-1 alpha-2 codes, a continent for
 * grouping, membership presets (EU, EEA…) and localized names through
 * Intl.DisplayNames. No country names are bundled: the runtime knows them
 * in every locale it supports.
 */

export type CountryRegion = "africa" | "americas" | "asia" | "europe" | "oceania" | "antarctica";

const REGION_CODES: Record<CountryRegion, string> = {
  africa:
    "AO BF BI BJ BW CD CF CG CI CM CV DJ DZ EG EH ER ET GA GH GM GN GQ GW IO KE KM LR LS LY MA MG ML MR MU MW MZ NA NE NG RE RW SC SD SH SL SN SO SS ST SZ TD TF TG TN TZ UG YT ZA ZM ZW",
  americas:
    "AG AI AR AW BB BL BM BO BQ BR BS BV BZ CA CL CO CR CU CW DM DO EC FK GD GF GL GP GS GT GY HN HT JM KN KY LC MF MQ MS MX NI PA PE PM PR PY SR SV SX TC TT US UY VC VE VG VI",
  asia:
    "AE AF AM AZ BD BH BN BT CN GE HK ID IL IN IQ IR JO JP KG KH KP KR KW KZ LA LB LK MM MN MO MV MY NP OM PH PK PS QA SA SG SY TH TJ TL TM TR TW UZ VN YE",
  europe:
    "AD AL AT AX BA BE BG BY CH CY CZ DE DK EE ES FI FO FR GB GG GI GR HR HU IE IM IS IT JE LI LT LU LV MC MD ME MK MT NL NO PL PT RO RS RU SE SI SJ SK SM UA VA XK",
  oceania: "AS AU CC CK CX FJ FM GU HM KI MH MP NC NF NR NU NZ PF PG PN PW SB TK TO TV UM VU WF WS",
  antarctica: "AQ",
};

/** Display order of the region groups and their English headings. */
export const COUNTRY_REGIONS: readonly { id: CountryRegion; label: string }[] = [
  { id: "europe", label: "Europe" },
  { id: "americas", label: "Americas" },
  { id: "asia", label: "Asia" },
  { id: "africa", label: "Africa" },
  { id: "oceania", label: "Oceania" },
  { id: "antarctica", label: "Antarctica" },
];

const regionOf = new Map<string, CountryRegion>();
for (const [region, codes] of Object.entries(REGION_CODES) as [CountryRegion, string][]) {
  for (const code of codes.split(" ")) regionOf.set(code, region);
}

/** Every ISO 3166-1 alpha-2 code (249) plus XK (Kosovo, user-assigned but widely used), sorted. */
export const COUNTRY_CODES: readonly string[] = [...regionOf.keys()].sort();

/**
 * A code as Kairos reads it: upper-cased and trimmed. Anything that isn't a
 * string (null from an API, undefined, a number) becomes "", which every
 * country helper treats as an unknown region instead of throwing.
 */
export function toCountryCode(code: unknown): string {
  return typeof code === "string" ? code.trim().toUpperCase() : "";
}

/** The helpers' default locale, also what a tag Intl can't read falls back to. */
const DEFAULT_LOCALE = "en";
const warnedLocales = new Set<string>();

function warnLocale(tag: string) {
  if (warnedLocales.has(tag)) return;
  warnedLocales.add(tag);
  console.warn(`Kairos countries: "${tag}" isn't a BCP 47 locale; using ${DEFAULT_LOCALE}.`);
}

/** A collator for the locale, or for the default locale when Intl can't read the tag (no RangeError). */
export function countryCollator(locale: unknown): Intl.Collator {
  const tag = typeof locale === "string" && locale ? locale.replace(/_/g, "-") : DEFAULT_LOCALE;
  try {
    return new Intl.Collator(tag, { sensitivity: "base" });
  } catch {
    warnLocale(String(locale));
    return new Intl.Collator(DEFAULT_LOCALE, { sensitivity: "base" });
  }
}

/** The continent a country is grouped under. */
export function getCountryRegion(code: string): CountryRegion | undefined {
  return regionOf.get(toCountryCode(code));
}

const EU = "AT BE BG CY CZ DE DK EE ES FI FR GR HR HU IE IT LT LU LV MT NL PL PT RO SE SI SK".split(" ");

/**
 * Optional membership lists for allow-lists (alongside continents and
 * plain codes). They describe membership on the date
 * this file was written; pass your own list when the law you apply needs
 * another definition.
 */
export const COUNTRY_PRESETS = {
  /** The 27 EU member states. */
  EU,
  /** EU plus Iceland, Liechtenstein and Norway. */
  EEA: [...EU, "IS", "LI", "NO"],
  /** EEA plus Switzerland and the United Kingdom: the usual "European data" scope. */
  "EEA+CH+UK": [...EU, "IS", "LI", "NO", "CH", "GB"],
} as const satisfies Record<string, readonly string[]>;

export type CountryPreset = keyof typeof COUNTRY_PRESETS;

/** Expands presets ("EU", "EEA", "EEA+CH+UK"), continents ("asia", "americas"…) and codes into a sorted, unique list of codes. */
export function resolveCountryCodes(list: readonly (CountryPreset | CountryRegion | (string & {}))[]): string[] {
  const out = new Set<string>();
  for (const item of list) {
    const preset = COUNTRY_PRESETS[item as CountryPreset];
    const region = REGION_CODES[item as CountryRegion];
    if (preset) for (const code of preset) out.add(code);
    else if (region) for (const code of region.split(" ")) out.add(code);
    else if (toCountryCode(item)) out.add(toCountryCode(item));
  }
  return [...out].sort();
}

const namesCache = new Map<string, Intl.DisplayNames | null>();

function displayNames(localeArg: string): Intl.DisplayNames | null {
  const locale = typeof localeArg === "string" && localeArg ? localeArg.replace(/_/g, "-") : DEFAULT_LOCALE;
  if (namesCache.has(locale)) return namesCache.get(locale)!;
  let value: Intl.DisplayNames | null = null;
  try {
    value = new Intl.DisplayNames([locale, "en"], { type: "region", fallback: "code" });
  } catch {
    // A tag Intl can't read ("not_a_locale!!") names countries in the default locale instead of throwing.
    warnLocale(localeArg);
    try {
      value = new Intl.DisplayNames([DEFAULT_LOCALE], { type: "region", fallback: "code" });
    } catch {
      value = null;
    }
  }
  namesCache.set(locale, value);
  return value;
}

/** The country's name in a locale: getCountryName("DE", "es-ES") → "Alemania". "EU" → "European Union". Falls back to the code. */
export function getCountryName(code: string, locale = "en"): string {
  const upper = toCountryCode(code);
  // No code at all (null from an API, ""): the same placeholder as an unknown one.
  if (!upper) return unknownRegion(locale);
  if (upper === "EU") {
    // Intl knows EU as a region in most engines; keep a fallback for the rest.
    const name = displayNames(locale)?.of("EU");
    return name && name !== "EU" ? name : "European Union";
  }
  // A two-letter code no one names ("XX", a typo) reads as "Unknown region" in the locale, never as the
  // raw code. Longer custom codes ("ES-CT") without a definition keep the code, which still says something.
  if (!/^[A-Z]{2}$/.test(upper)) return upper;
  return knownName(upper, locale) ?? unknownRegion(locale);
}

function knownName(upper: string, locale: string): string | null {
  if (!/^[A-Z]{2}$/.test(upper)) return null;
  try {
    const name = displayNames(locale)?.of(upper);
    return name && name !== upper ? name : null;
  } catch {
    return null;
  }
}

function unknownRegion(locale: string): string {
  try {
    const name = displayNames(locale)?.of("ZZ");
    return name && name !== "ZZ" ? name : "Unknown region";
  } catch {
    return "Unknown region";
  }
}

/** Whether Intl has a name for this region code (false for "XX" and other unknown codes). */
export function hasCountryName(code: string, locale = "en"): boolean {
  const upper = toCountryCode(code);
  return upper === "EU" || knownName(upper, locale) !== null;
}

/** Sort codes by their localized name, using the locale's collation. */
export function sortCountriesByName(codes: readonly string[], locale = "en"): string[] {
  const collator = countryCollator(locale);
  return [...codes].sort((a, b) => collator.compare(getCountryName(a, locale), getCountryName(b, locale)));
}

/** Lowercase, accent-free text for matching: "Österreich" → "osterreich". */
export function foldSearchText(text: string): string {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}
