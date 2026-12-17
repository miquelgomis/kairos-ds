import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "YearPicker",
  slug: "year-picker",
  kind: "core",
  group: "Inputs",
  summary: "Picks a year from pages of twelve, in a popover or inline.",
  use: ["Fiscal or tax years, model years, cohorts", "The year step of a birth date where scrolling a calendar is slow"],
  avoid: ["Years people know by heart and type faster: use NumberField or DateField"],
  parts: [
    { name: "YearPicker", slot: "year-picker", description: "Trigger button (popover variant) or the grid (inline)." },
    { name: "(internal)", slot: "year-picker-content", description: "Popover \"Choose a year\"." },
    { name: "(shared)", slot: "period-grid", description: "Grid from MonthPicker; cells are period-grid-cell." },
  ],
  variants: [{ name: "variant", values: ["popover", "inline"], default: "popover", description: "A trigger with a popover, or the grid alone." }],
  props: [
    { name: "icon", type: "ReactNode", default: "calendar glyph", description: "Replaces the calendar glyph on the trigger. Any source: svg, icon font in a data-icon span, img." },
    { name: "value / defaultValue", type: "number | null", description: "The year. NaN or Infinity renders empty, never throws." },
    { name: "onValueChange", type: "(value: number) => void", description: "Called when a year is picked." },
    { name: "minValue / maxValue", type: "number", description: "Years outside are disabled." },
    { name: "locale", type: "string", default: "LocaleProvider", description: "Digits (Arabic-Indic in ar-EG)." },
    { name: "placeholder", type: "string", default: "\"Pick a year\"", description: "Trigger text while empty." },
    { name: "name", type: "string", description: "Hidden input with the year. Years below 100 are those years, not 19xx." },
    { name: "labels", type: "Partial<YearPickerLabels>", description: "placeholder, panel, previous and next (\"Previous years\"), for translation." },
  ],
  states: ["aria-pressed (cell)", "data-current (cell)", "aria-expanded", "data-placeholder", "disabled"],
  tokens: ["input", "popover", "popover-foreground", "primary", "primary-foreground", "accent", "accent-foreground", "foreground", "muted-foreground", "card", "ring", "font-display", "radius-full", "radius-2xl"],
  motion: ["enter-popover", "exit-popover", "hover"],
  accessibility: {
    role: "button + dialog + group of toggle buttons",
    keyboard: [
      { keys: "Arrow keys", action: "Move between cells (left and right mirror in right-to-left locales)" },
      { keys: "Home / End", action: "First / last cell of the page" },
      { keys: "PageUp / PageDown", action: "Previous / next page" },
      { keys: "Enter / Space", action: "Pick the focused cell" },
      { keys: "Escape", action: "Close the popover; focus returns to the trigger" },
    ],
    notes: ["Previous and next are named \"Previous years\" / \"Next years\"; the range title is a live region.", "Reads LocaleProvider for digits and direction."],
  },
  registryDependencies: ["utils", "icons", "field", "input", "month-picker", "popover", "locale-provider"],
  dependencies: ["radix-ui"],
  example: `<Field>\n  <FieldLabel>Fiscal year</FieldLabel>\n  <YearPicker defaultValue={2026} minValue={2015} maxValue={2030} />\n</Field>`,
});
