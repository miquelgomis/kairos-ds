import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "RangeSlider",
  slug: "range-slider",
  kind: "core",
  group: "Inputs",
  summary: "A low–high range on a two-thumb slider, with paired number inputs that stay in sync and a minimum gap between the ends.",
  use: ["Filters with bounds (latency, size, score, age)", "Ranges people both drag and type"],
  avoid: ["Prices: use PriceRange", "Dates: use DateRangePicker"],
  parts: [
    { name: "RangeSlider", slot: "range-slider", description: "Wrapper: the slider and the inputs." },
    { name: "(shared)", slot: "slider", description: "The two-thumb Slider (all Slider props apply: ticks, scale, distribution)." },
    { name: "(internal)", slot: "range-slider-inputs", description: "Low and high NumberFields." },
  ],
  variants: [],
  props: [
    { name: "value / defaultValue", type: "[number, number]", description: "Low and high." },
    { name: "onValueChange / onValueCommit", type: "(value: [number, number]) => void", description: "While dragging or typing / on release or commit." },
    { name: "minDistance", type: "number", default: "0", description: "Smallest gap between low and high, in value units." },
    { name: "inputs", type: "boolean", default: "true", description: "Show the paired number inputs." },
    { name: "lowLabel / highLabel", type: "string", default: "\"Minimum\" / \"Maximum\"", description: "Names of the inputs and thumbs." },
    { name: "scale / distribution / ticks / formatOptions", type: "see Slider", description: "Passed to the Slider." },
    { name: "locale", type: "string", default: "LocaleProvider", description: "Formatting of the thumbs, ruler and inputs." },
  ],
  states: ["data-orientation", "data-disabled"],
  tokens: ["primary", "foreground", "card", "ink", "ink-foreground", "muted-foreground", "input", "ring", "radius-full", "radius-lg"],
  motion: ["press", "hover"],
  accessibility: {
    role: "slider ×2 + spinbutton ×2",
    keyboard: [
      { keys: "Arrow keys (thumb)", action: "Move one step" },
      { keys: "PageUp / PageDown / Shift + Arrow", action: "Move ten steps" },
      { keys: "Home / End", action: "Jump to min / max" },
      { keys: "ArrowUp / ArrowDown (input)", action: "Step the typed value" },
      { keys: "Tab", action: "Low thumb, high thumb, low input, high input" },
    ],
    notes: ["Thumbs and inputs share names, so a screen reader user hears the same \"Minimum\" in both places.", "Typed values are clamped so low never passes high minus minDistance."],
  },
  registryDependencies: ["utils", "slider", "number-field", "locale-provider"],
  dependencies: [],
  example: `<Field>\n  <FieldLabel>Latency</FieldLabel>\n  <RangeSlider defaultValue={[120, 800]} min={0} max={2000} step={10} minDistance={50} formatOptions={{ style: "unit", unit: "millisecond" }} />\n</Field>`,
});
