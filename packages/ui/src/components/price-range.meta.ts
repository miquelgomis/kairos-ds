import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "PriceRange",
  slug: "price-range",
  kind: "core",
  group: "Commerce",
  summary: "A min–max price filter: range slider with optional histogram, inputs in the locale's currency format and a live result count.",
  use: ["Catalog and marketplace filters", "Plan or model pricing filters"],
  avoid: ["One amount: use CurrencyInput", "Non-money ranges: use RangeSlider"],
  parts: [
    { name: "PriceRange", slot: "price-range", description: "Wrapper." },
    { name: "(shared)", slot: "range-slider", description: "The slider and inputs." },
    { name: "(internal)", slot: "price-range-count", description: "Result count, role status." },
  ],
  variants: [],
  props: [
    { name: "value / defaultValue / onValueChange / onValueCommit", type: "[number, number]", description: "As RangeSlider. Filter on commit to avoid a request per pixel." },
    { name: "currency", type: "string", default: "LocaleProvider", description: "ISO 4217 code." },
    { name: "showMinorUnits", type: "boolean", default: "false", description: "Show cents; prices filter in whole amounts by default." },
    { name: "distribution", type: "number[]", description: "Item counts per bucket, drawn as bars above the track (from Slider)." },
    { name: "resultCount / resultLabel", type: "number / (count) => string", description: "\"128 results\", announced politely as it changes." },
    { name: "scale", type: "\"linear\" | \"log\"", default: "\"linear\"", description: "log suits catalogs from 5 to 5,000." },
    { name: "labels", type: "Partial<PriceRangeLabels>", description: "low, high and results(count), for translation. lowLabel, highLabel and resultLabel win when given." },
  ],
  states: ["data-orientation", "data-disabled"],
  tokens: ["primary", "foreground", "card", "ink", "ink-foreground", "muted-foreground", "input", "ring", "radius-full", "radius-lg"],
  motion: ["press", "hover"],
  accessibility: {
    role: "slider ×2 + spinbutton ×2 + status",
    keyboard: [
      { keys: "Arrow keys (thumb)", action: "Move one step" },
      { keys: "PageUp / PageDown / Shift + Arrow", action: "Move ten steps" },
      { keys: "Home / End", action: "Jump to min / max" },
      { keys: "Tab", action: "Thumbs, then inputs" },
    ],
    notes: ["Thumbs say \"Minimum price\" and \"Maximum price\" with the formatted amount as aria-valuetext.", "The histogram is decorative and hidden from assistive tech.", "Reads LocaleProvider: 1.284 Ergebnisse, 50 € – 300 €."],
  },
  registryDependencies: ["utils", "range-slider", "locale-provider"],
  dependencies: [],
  example: `<PriceRange min={0} max={1000} defaultValue={[50, 300]} distribution={counts} resultCount={128} />`,
});
