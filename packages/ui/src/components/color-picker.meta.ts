import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "ColorPicker",
  slug: "color-picker",
  kind: "core",
  group: "Inputs",
  summary: "Pick a colour from named swatches or type it as hex or OKLCH, with a live preview and the browser's eyedropper where available. Values are hex.",
  use: ["Brand colour in settings", "Label and calendar colours", "Product configurators"],
  avoid: ["Theming Kairos: use the theme tokens and the theme builder"],
  parts: [
    { name: "ColorPicker", slot: "color-picker", description: "Root group." },
    { name: "swatches", slot: "color-picker-swatches", description: "A radiogroup of presets." },
    { name: "swatch", slot: "color-picker-swatch", description: "One preset; data-state checked." },
    { name: "preview", slot: "color-picker-preview", description: "" },
    { name: "input", slot: "color-picker-input", description: "Hex or OKLCH text." },
    { name: "format", slot: "color-picker-format", description: "Format switch." },
    { name: "eyedropper", slot: "color-picker-eyedropper", description: "Where supported." },
    { name: "error", slot: "color-picker-error", description: "" },
  ],
  variants: [

  ],
  props: [
    { name: "value / defaultValue / onValueChange", type: "string (#rrggbb)", description: "" },
    { name: "swatches", type: "(string | { value, name })[]", description: "Presets; give names so they are spoken." },
    { name: "formats", type: "(\"hex\" | \"oklch\")[]", default: "[\"hex\", \"oklch\"]", description: "" },
    { name: "eyedropper", type: "boolean", default: "true", description: "" },
    { name: "label", type: "string", default: "\"Colour\"", description: "" },
    { name: "disabled", type: "boolean", default: "false", description: "" },
    { name: "hexToOklch / oklchToHex / parseOklch / formatOklch / normalizeHex", type: "function", description: "Conversions (sRGB gamut, chroma reduced to fit)." },
    { name: "labels", type: "Partial<ColorPickerLabels>", description: "Every string, for translation: group label, presets(label), swatch(name, hex), input(label, format), format switch and names, eyedropper, hints. label still wins. Defaults in defaultColorPickerLabels." },
  ],
  states: ["data-state=checked (swatch)", "aria-invalid"],
  tokens: ["input", "foreground", "ring", "background", "destructive"],
  motion: ["press", "snap-in"],
  accessibility: {
    role: "group / radiogroup",
    keyboard: [
      { keys: "Arrow keys", action: "Move between swatches" },
      { keys: "Type", action: "Hex or OKLCH; applied as soon as it parses" },
    ],
    notes: ["Swatches are radios named by their colour name and hex.", "The check on a swatch is black or white by luminance, so it is visible on any colour.", "Invalid text is marked aria-invalid with a message that shows the expected format."],
  },
  registryDependencies: ["input", "icons"],
  dependencies: ["radix-ui"],
  example: "<ColorPicker defaultValue=\"#b71971\" swatches={[{ value: \"#b71971\", name: \"Raspberry\" }, { value: \"#0c2d21\", name: \"Pine\" }]} />",
});
