import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "NumberFormat",
  slug: "number-format",
  kind: "core",
  group: "Data display",
  summary: "Prints a number, amount, percentage or measure the locale's way, inside a <data> element that keeps the raw value for machines.",
  use: ["Prices, totals, spend and usage in tables and cards", "Deltas with a sign (+12%, −€40)", "Big counts in short form (1.2K, 1,2 mil, 1.2万)"],
  avoid: ["Editable numbers: use NumberField, CurrencyInput or PercentInput", "Dates: use formatDate or RelativeTime"],
  parts: [{ name: "NumberFormat", slot: "number-format", description: "A <data value> element holding the formatted text." }],
  variants: [
    { name: "format", values: ["decimal", "currency", "percent", "unit", "compact"], default: "decimal", description: "How to read the number." },
    { name: "tone", values: ["none", "sign"], default: "none", description: "sign colours positives success and negatives destructive (the sign itself stays in the text)." },
  ],
  props: [
    { name: "value", type: "number", description: "Raw value; written to the value attribute." },
    { name: "currency", type: "string", default: "LocaleProvider", description: "ISO 4217 code. Minor units follow the currency: JPY 0, EUR 2, KWD 3." },
    { name: "unit / unitDisplay", type: "string / \"short\" | \"long\" | \"narrow\"", description: "Intl unit (\"kilometer\", \"megabyte\", \"millisecond\")." },
    { name: "accounting", type: "boolean", description: "Currency negatives in parentheses: ($1,234.00)." },
    { name: "compact", type: "boolean", description: "Currency in short form: $1.2K." },
    { name: "signDisplay", type: "Intl signDisplay", description: "\"exceptZero\" for deltas." },
    { name: "options", type: "Intl.NumberFormatOptions", description: "Any other Intl option (digits, grouping)." },
    { name: "mono", type: "boolean", default: "true", description: "Monospace, tabular digits so columns line up." },
    { name: "locale", type: "string", default: "LocaleProvider", description: "Separators, digits, symbol position: $1,234.50 · 1.234,50 € · ١٬٢٣٤٫٥٠ ج.م.‏" },
  ],
  states: ["data-sign (positive | negative | zero)"],
  tokens: ["foreground", "success", "destructive"],
  motion: [],
  accessibility: {
    keyboard: [],
    notes: ["Text is real text, so screen readers read the localized amount; the value attribute carries the raw number.", "tone=\"sign\" never relies on colour alone: the sign or parentheses stay visible."],
  },
  registryDependencies: ["utils", "locale-provider"],
  dependencies: [],
  example: `<NumberFormat value={1234.5} format="currency" currency="EUR" />\n<NumberFormat value={0.124} format="percent" signDisplay="exceptZero" tone="sign" />`,
});
