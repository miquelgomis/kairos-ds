import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "UnitInput",
  slug: "unit-input",
  kind: "core",
  group: "Inputs",
  summary: "An amount with a unit selector (km / mi, kg / lb, MB / GB), with unit names from Intl in the locale's language.",
  use: ["Limits and quotas (storage, tokens, memory)", "Weights, distances and durations where people pick their unit"],
  avoid: ["Money: use CurrencyInput", "A single fixed unit with no choice: NumberField with formatOptions unit is lighter"],
  parts: [
    { name: "UnitInput", slot: "unit-input", description: "ButtonGroup holding the number and the unit." },
    { name: "(shared)", slot: "number-field", description: "The amount." },
    { name: "(internal)", slot: "unit-input-unit", description: "Unit select (\"Unit\"), or a static label when there is one unit." },
  ],
  variants: [
    { name: "unitDisplay", values: ["short", "long", "narrow"], default: "short", description: "km / kilometers / km." },
    { name: "size", values: ["sm", "md", "lg"], default: "md", description: "From NumberField." },
  ],
  props: [
    { name: "value / defaultValue", type: "{ amount: number | null; unit: string }", description: "Amount and Intl unit identifier." },
    { name: "onValueChange", type: "(value: UnitValue) => void", description: "Called when either part changes. Converting between units is up to you." },
    { name: "units", type: "string[]", description: "Intl units (\"kilometer\", \"mile\", \"megabyte\", \"gigabyte\")." },
    { name: "unitLabel", type: "string", default: "\"Unit\"", description: "Accessible name of the selector." },
    { name: "maximumFractionDigits", type: "number", default: "2", description: "Digits of the amount. Without a step, typed amounts keep them (1.5 stays 1.5) and the arrows move by 1; with a step they snap to it." },
    { name: "locale", type: "string", default: "LocaleProvider", description: "Unit names and separators." },
  ],
  states: ["data-disabled", "aria-invalid"],
  tokens: ["input", "card", "secondary", "secondary-foreground", "foreground", "muted-foreground", "ring", "destructive", "shadow-xs", "radius-lg"],
  motion: ["hover", "press"],
  accessibility: {
    role: "spinbutton + combobox",
    keyboard: [
      { keys: "ArrowUp / ArrowDown", action: "Increase / decrease by step" },
      { keys: "Shift + ArrowUp / ArrowDown", action: "Increase / decrease by ten steps" },
      { keys: "PageUp / PageDown", action: "Increase / decrease by ten steps" },
      { keys: "Home / End", action: "Jump to min / max when set" },
      { keys: "Enter", action: "Commit the typed value and reformat it" },
      { keys: "Tab", action: "Move to the unit selector" },
      { keys: "Enter / Space / Arrow keys (unit)", action: "Open and pick a unit" },
    ],
    notes: ["The amount takes the Field label; the unit select has its own name.", "Reads LocaleProvider for unit names (Kilometer, kilómetros, キロメートル)."],
  },
  registryDependencies: ["utils", "button-group", "number-field", "select", "locale-provider"],
  dependencies: [],
  example: `<Field>\n  <FieldLabel>Storage limit</FieldLabel>\n  <UnitInput units={["megabyte", "gigabyte"]} defaultValue={{ amount: 500, unit: "megabyte" }} />\n</Field>`,
});
