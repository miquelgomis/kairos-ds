import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Country Flag",
  slug: "country-flag",
  kind: "core",
  group: "Data display",
  summary: "Bundled SVG flags for every ISO 3166-1 country plus XK and EU, with a flag-and-name label, a compact flag group, and Combobox options for a country picker.",
  use: [
    "A country next to a listing, an address, a hosting region or a phone prefix",
    "Short runs of countries: \"Hosted in DE, FI, +2\" (FlagGroup)",
    "A country picker: pass getCountryOptions() / useCountryOptions() to Combobox (search by localized name, English name and ISO code; presets EU, EEA, EEA+CH+UK; region groups)",
  ],
  avoid: [
    "Languages: a flag is not a language. Use the language name (Intl.DisplayNames type language)",
    "Emoji flags: Windows shows two letters instead",
    "Decoration without meaning: say the country in words nearby or keep the accessible name",
  ],
  parts: [
    { name: "CountryFlag", slot: "country-flag", description: "role img named by the localized country name; decorative mode hides it. data-missing when no drawing exists." },
    { name: "CountryLabel", slot: "country-label", description: "Flag plus localized name (country-label-name), or the code with the name for screen readers." },
    { name: "FlagGroup", slot: "flag-group", description: "Lead-in label (flag-group-label), a list (flag-group-list, flag-group-item) and a +N button (flag-group-more) opening the full list (flag-group-popover)." },
    { name: "getCountryOptions / useCountryOptions", slot: "(function)", description: "ComboboxOption[] with flag icons, localized names sorted by collation, accent-free and English keywords, optional region or priority groups." },
  ],
  variants: [
    { name: "ratio", values: ["4:3", "1:1"], default: "4:3" },
    { name: "size", values: ["xs", "sm", "md", "lg", "xl"], default: "sm", description: "Width in px: 12, 16, 20, 24, 32. A number also works." },
    { name: "shape", values: ["rect", "circle"], default: "rect", description: "circle applies to 1:1." },
    { name: "display (FlagGroup)", values: ["code", "flag", "name"], default: "code" },
  ],
  props: [
    { name: "code", type: "string", description: "ISO 3166-1 alpha-2, XK or EU. Case-insensitive." },
    { name: "label", type: "string", description: "Accessible name. Default the country name in the LocaleProvider locale (Intl.DisplayNames)." },
    { name: "decorative", type: "boolean", default: "false", description: "aria-hidden, for when text beside it names the country." },
    { name: "locale", type: "string", description: "Override the LocaleProvider locale." },
    { name: "codes / max / label (FlagGroup)", type: "string[] / number / ReactNode", description: "Countries, how many show before +N (default 3), and the lead-in." },
    { name: "allow (getCountryOptions)", type: "(code | continent | \"EU\" | \"EEA\" | \"EEA+CH+UK\")[]", description: "Allow-list of codes, continents (\"asia\", \"americas\"…) and optional presets. Default every country, no region favoured." },
    { name: "groupByRegion / priority / exclude", type: "boolean / string[] / string[]", description: "Continent headings, codes pinned first under \"Suggested\", codes left out." },
  ],
  states: ["data-code", "data-ratio", "data-missing", "data-count (flag-group)"],
  tokens: ["foreground", "border", "popover", "muted-foreground"],
  motion: ["press", "enter-popover"],
  accessibility: {
    role: "img (flag); list (group); button (+N)",
    keyboard: [
      { keys: "Enter / Space", action: "On +N: opens the full list" },
      { keys: "Escape", action: "Closes it" },
    ],
    notes: [
      "Flags are named with the localized country name from Intl.DisplayNames, never the code.",
      "FlagGroup shows codes but screen readers hear names; the +N button names the hidden countries.",
      "Flag colours are literal on purpose: a flag is an image and looks the same in both themes. A 1px inner hairline keeps white flags visible on any surface.",
      "Geometry is hand-authored for Kairos on a 24 x 18 grid (lib/flags.ts): stripes and crosses follow the official proportions, emblems are simplified. No third-party artwork; national flags are generally not subject to copyright. Ships under the Kairos licence (MIT).",
      "About 22 KB of source for every flag, parsed lazily per code on first render; no network requests.",
    ],
  },
  registryDependencies: ["utils", "countries", "flags", "format", "locale-provider", "popover", "combobox"],
  dependencies: [],
  example: "<FlagGroup label=\"Hosted in\" codes={[\"DE\", \"FI\", \"FR\", \"NL\"]} max={2} />",
});
