import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "WeekPicker",
  slug: "week-picker",
  kind: "core",
  group: "Inputs",
  summary: "Picks a whole week on a calendar with week numbers; the first day and the numbering follow the locale (ISO in Europe, US weeks in the US).",
  use: ["Weekly reports, sprints, rotas, timesheets", "Anywhere people say \"week 48\""],
  avoid: ["Arbitrary spans: use DateRangePicker", "A month: use MonthPicker"],
  parts: [
    { name: "WeekPicker", slot: "week-picker", description: "Trigger button (popover variant) or the calendar (inline)." },
    { name: "(internal)", slot: "week-picker-content", description: "Popover \"Choose a week\": a Calendar with a week-number column." },
  ],
  variants: [{ name: "variant", values: ["popover", "inline"], default: "popover", description: "A trigger with a popover, or the calendar alone." }],
  props: [
    { name: "icon", type: "ReactNode", default: "calendar glyph", description: "Replaces the calendar glyph on the trigger. Any source: svg, icon font in a data-icon span, img." },
    { name: "value / defaultValue", type: "{ year; week; from: Date; to: Date } | null", description: "year is the week-numbering year, which can differ from the calendar year around New Year. An invalid week renders empty, never throws: Invalid Date ends, from after to, a week that isn't a whole number from 1 to the year's last (53 only in years that have it under the locale's rules), a year outside 1–9999." },
    { name: "onValueChange", type: "(value: WeekValue) => void", description: "Clicking any day picks its whole week." },
    { name: "locale", type: "string", default: "LocaleProvider", description: "First day of the week and week numbering. es-ES / de-DE / fr-FR: Monday and ISO 8601 (week 1 holds the first Thursday). en-US: Sunday and week 1 holds 1 January." },
    { name: "placeholder", type: "string", default: "\"Pick a week\"", description: "Trigger text while empty." },
    { name: "name", type: "string", description: "Hidden input with \"2026-W48\"." },
    { name: "getWeekOf(date, weekStartsOn, firstWeekContainsDate)", type: "function", description: "Exported helper that returns the WeekValue holding a date (NaN fields for an invalid date, which the picker reads as no week). Server-safe (lib/date-helpers)." },
    { name: "labels", type: "Partial<WeekPickerLabels>", description: "placeholder, empty (footer), panel and calendar (Calendar labels), for translation. Week names and dates come from the locale." },
  ],
  states: ["aria-expanded", "data-placeholder", "aria-selected (days)"],
  tokens: ["input", "popover", "popover-foreground", "primary", "primary-foreground", "accent", "accent-foreground", "muted-foreground", "card", "ring", "font-display", "radius-full", "radius-2xl"],
  motion: ["enter-popover", "exit-popover", "hover"],
  accessibility: {
    role: "button + dialog + grid",
    keyboard: [
      { keys: "Enter / Space", action: "Open the calendar" },
      { keys: "Arrow keys", action: "Move between days" },
      { keys: "Enter", action: "Pick the week of the focused day" },
      { keys: "Escape", action: "Close; focus returns to the trigger" },
    ],
    notes: [
      "The label reads the localized word for week from Intl.DisplayNames (Week, Semana, Woche, 週) plus the dates.",
      "Overriding LocaleProvider weekStartsOn / firstWeekContainsDate changes the numbering too.",
    ],
  },
  registryDependencies: ["utils", "icons", "calendar", "field", "input", "popover", "locale-provider"],
  dependencies: ["react-day-picker", "radix-ui"],
  example: `<Field>\n  <FieldLabel>Sprint week</FieldLabel>\n  <WeekPicker name="week" />\n</Field>`,
});
