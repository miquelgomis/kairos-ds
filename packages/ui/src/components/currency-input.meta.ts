import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "CurrencyInput",
  slug: "currency-input",
  kind: "core",
  group: "Inputs",
  summary: "An amount that formats while you type, keeps the caret where it was, places the symbol the locale's way and can switch currency.",
  use: ["Budgets, prices, spend caps, invoice lines", "Multi-currency amounts with a currency selector"],
  avoid: ["Amounts picked on a scale: use Slider or PriceRange", "Plain counts: use NumberField"],
  parts: [
    { name: "CurrencyInput", slot: "currency-input", description: "Root InputGroup." },
    { name: "(internal)", slot: "input-group-control", description: "The text input (inputmode decimal)." },
    { name: "(internal)", slot: "currency-input-symbol", description: "Symbol before ($, ¥) or after (€ in es-ES, de-DE, fr-FR) the amount." },
    { name: "(internal)", slot: "currency-input-currency", description: "Currency select when currencies is set." },
  ],
  variants: [
    { name: "size", values: ["sm", "md", "lg"], default: "md", description: "Height, matching Input." },
    { name: "currencyDisplay", values: ["symbol", "narrowSymbol", "code"], default: "symbol", description: "How the currency is printed." },
  ],
  props: [
    { name: "value / defaultValue", type: "number | null", description: "Amount in major units (12.5 = twelve and a half euros)." },
    { name: "onValueChange", type: "(value: number | null) => void", description: "Called on every keystroke with the parsed amount." },
    { name: "currency", type: "string", default: "LocaleProvider", description: "ISO 4217. Fraction digits follow it: JPY none, EUR two, KWD three." },
    { name: "currencies / onCurrencyChange", type: "string[] / (code) => void", description: "Show a currency selector." },
    { name: "min / max", type: "number", description: "Clamped on blur." },
    { name: "locale", type: "string", default: "LocaleProvider", description: "Group and decimal separators, digits and symbol position." },
    { name: "name", type: "string", description: "Hidden inputs: name (the number) and name.currency." },
    { name: "formatNumberAsTyped(raw, caret, locale, fractionDigits, allowNegative)", type: "function", description: "Exported pure helper behind the live formatting; returns { text, value, caret }." },
    { name: "labels", type: "Partial<CurrencyInputLabels>", description: "Every string, for translation: the currency selector's name. Defaults in defaultCurrencyInputLabels." },
  ],
  states: ["aria-invalid", "data-disabled", ":focus-within"],
  tokens: ["input", "card", "foreground", "muted-foreground", "accent", "ring", "destructive", "shadow-xs", "radius-lg", "radius-full"],
  motion: ["hover"],
  accessibility: {
    role: "textbox",
    keyboard: [
      { keys: "0–9", action: "Type digits; group separators appear as you go and the caret stays after the digit typed" },
      { keys: ". or ,", action: "Either key types the locale's decimal separator" },
      { keys: "Cmd/Ctrl + V", action: "Paste an amount in any locale's form (\"1,234.56\" or \"1.234,56\"); it keeps its size" },
      { keys: "-", action: "Negative amount, when min allows it" },
      { keys: "Backspace over a separator", action: "Deletes the digit before it" },
      { keys: "Tab (blur)", action: "Pads to the currency's decimals and clamps to min / max" },
    ],
    notes: [
      "A text input with inputmode decimal, not type number, so separators and the caret behave and mobile shows a numeric pad.",
      "The currency name (\"Euro\", \"US Dollar\") is tied to the input with aria-describedby, so screen readers hear which currency, not just a symbol.",
      "Reads LocaleProvider for the locale and the default currency.",
    ],
  },
  registryDependencies: ["utils", "field", "input-group", "select", "locale-provider"],
  dependencies: [],
  example: `<Field>\n  <FieldLabel>Monthly budget</FieldLabel>\n  <CurrencyInput defaultValue={500} currencies={["EUR", "USD", "GBP"]} min={0} name="budget" />\n</Field>`,
});
