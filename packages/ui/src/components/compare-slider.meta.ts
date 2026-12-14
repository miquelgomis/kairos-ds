import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Compare Slider",
  slug: "compare-slider",
  kind: "core",
  group: "Media",
  summary: "Two pictures in one frame with a divider you drag, click or move with the keys: a photo edit, a redesign, a repair. A native range input underneath carries the value.",
  use: ["Before and after of an edit or a retouch", "Old and new designs", "Renovations and repairs"],
  avoid: ["Pictures of different sizes or framing: the comparison lies", "More than two states: use a carousel or tabs"],
  parts: [
    { name: "CompareSlider", slot: "compare-slider", description: "The frame; owns the value and pointer dragging." },
    { name: "CompareSliderLayer", slot: "compare-slider-layer", description: "A picture; side=\"before\" is clipped at the divider." },
    { name: "CompareSliderLabel", slot: "compare-slider-label", description: "\"Before\" / \"After\" tag; fades when covered." },
    { name: "CompareSlider (divider)", slot: "compare-slider-divider", description: "The line (rendered for you)." },
    { name: "CompareSlider (handle)", slot: "compare-slider-handle", description: "The grip; shows the input's focus ring." },
    { name: "CompareSlider (input)", slot: "compare-slider-input", description: "Visually hidden native range input." },
  ],
  variants: [{ name: "orientation", values: ["horizontal", "vertical"], default: "horizontal" }],
  props: [
    { name: "label", type: "string", default: "\"Before and after\"", description: "Name of the range input." },
    { name: "value / defaultValue / onValueChange", type: "number (0–100)", default: "50", description: "Share of the before picture shown." },
    { name: "orientation", type: "\"horizontal\" | \"vertical\"", default: "\"horizontal\"", description: "Divider moves sideways or up and down." },
    { name: "step", type: "number", default: "1", description: "Keyboard step." },
    { name: "getValueText", type: "(value) => string", default: "`${n}% before`", description: "Spoken value." },
    { name: "side", type: "\"before\" | \"after\"", description: "CompareSliderLayer / CompareSliderLabel." },
  ],
  states: ["data-orientation", "data-state=idle|dragging", "--compare (percentage)", "data-state=visible|hidden (label)"],
  tokens: ["muted", "background", "foreground", "border", "ring"],
  motion: ["release", "hover"],
  accessibility: {
    role: "slider (native input type=range)",
    keyboard: [
      { keys: "Left / Right (Up / Down when vertical)", action: "Move the divider one step" },
      { keys: "Page Up / Page Down", action: "Move ten steps" },
      { keys: "Home / End", action: "All after / all before" },
    ],
    notes: ["The input is the only focusable part; its focus ring is drawn on the handle.", "Clicking or dragging anywhere on the picture moves the divider and focuses the input.", "Give both images the same alt-worthy description in the surrounding text; the layers are decorative inside the slider.", "Mirrored in RTL: \"before\" sits at the reading start."],
  },
  registryDependencies: ["utils"],
  dependencies: [],
  example: `<CompareSlider label="Colour grade" className="aspect-[3/2]">\n  <CompareSliderLayer side="after"><img src="/graded.jpg" alt="" /></CompareSliderLayer>\n  <CompareSliderLayer side="before"><img src="/raw.jpg" alt="" /></CompareSliderLayer>\n  <CompareSliderLabel side="before">Before</CompareSliderLabel>\n  <CompareSliderLabel side="after">After</CompareSliderLabel>\n</CompareSlider>`,
});
