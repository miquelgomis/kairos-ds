import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "PercentInput",
  slug: "percent-input",
  kind: "core",
  group: "Inputs",
  summary: "A percentage with a stepper, printed the locale's way (25%, 25 %, ٪٢٥), stored as a ratio or as a percent.",
  use: ["Discounts, tax rates, thresholds, sampling rates", "Confidence cut-offs and traffic splits"],
  avoid: ["Percentages tuned by feel: use Slider with formatOptions percent"],
  parts: [{ name: "PercentInput", slot: "number-field", description: "A NumberField with percent formatting; same parts." }],
  variants: [
    { name: "valueMode", values: ["ratio", "percent"], default: "ratio", description: "ratio: 0.25 means 25%. percent: 25 means 25%." },
    { name: "size", values: ["sm", "md", "lg"], default: "md", description: "From NumberField." },
  ],
  props: [
    { name: "value / defaultValue", type: "number | null", description: "In the unit valueMode says." },
    { name: "onValueChange", type: "(value: number | null) => void", description: "Called on commit." },
    { name: "min / max / step", type: "number", default: "0 / 100% / 1%", description: "In valueMode units." },
    { name: "fractionDigits", type: "number", default: "0", description: "Digits after the decimal separator. Without a step, typed values keep them (12.34% stays 12.34%); with a step they snap to it." },
    { name: "locale", type: "string", default: "LocaleProvider", description: "Sign position and spacing, digits." },
  ],
  states: ["data-disabled", "aria-invalid"],
  tokens: ["input", "card", "foreground", "muted-foreground", "ring", "destructive", "accent", "shadow-xs", "radius-lg"],
  motion: ["hover", "press"],
  accessibility: {
    role: "spinbutton",
    keyboard: [
      { keys: "ArrowUp / ArrowDown", action: "Increase / decrease by step" },
      { keys: "Shift + ArrowUp / ArrowDown", action: "Increase / decrease by ten steps" },
      { keys: "PageUp / PageDown", action: "Increase / decrease by ten steps" },
      { keys: "Home / End", action: "Jump to min / max when set" },
      { keys: "Enter", action: "Commit the typed value and reformat it" },
    ],
    notes: ["aria-valuetext carries the formatted percentage.", "Reads LocaleProvider through NumberField."],
  },
  registryDependencies: ["number-field"],
  dependencies: [],
  example: `<Field>\n  <FieldLabel>Discount</FieldLabel>\n  <PercentInput defaultValue={0.15} max={0.5} />\n</Field>`,
});
