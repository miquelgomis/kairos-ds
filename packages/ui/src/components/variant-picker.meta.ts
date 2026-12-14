import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "VariantPicker",
  slug: "variant-picker",
  kind: "core",
  group: "Commerce",
  summary: "Choose one variant of a product (colour, size, finish) as swatches, chips or thumbnails, with sold-out and disabled states.",
  use: ["Colour, size, material or edition on a product page or quick view"],
  avoid: ["Many options (more than ~12) or searchable lists: use Select or Combobox", "Several independent choices: use one VariantPicker per option"],
  parts: [
    { name: "VariantPicker", slot: "variant-picker", description: "Wrapper with the label row and the radio group." },
    { name: "—", slot: "variant-picker-header", description: "Label, selected value readout and an optional aside (size guide)." },
    { name: "—", slot: "variant-picker-options", description: "The Radix radio group." },
    { name: "VariantOption", slot: "variant-option", description: "One option (radio)." },
    { name: "—", slot: "variant-option-strike", description: "Diagonal strike on sold-out options." },
  ],
  variants: [
    { name: "type", values: ["chip", "swatch", "image"], default: "chip" },
    { name: "size", values: ["sm", "md"], default: "md" },
  ],
  props: [
    { name: "label", type: "string", description: "Option name, e.g. Colour. Names the group." },
    { name: "value / defaultValue / onValueChange", type: "string", description: "Selected option." },
    { name: "showSelected", type: "boolean", default: "true", description: "Show \"Colour — Graphite\"." },
    { name: "aside", type: "ReactNode", description: "Right side of the label row." },
    { name: "VariantOption.label", type: "string", description: "Human name of the option." },
    { name: "VariantOption.swatch", type: "string", description: "Product colour (any CSS colour)." },
    { name: "VariantOption.image", type: "string", description: "Thumbnail URL for image options." },
    { name: "VariantOption.unavailable", type: "boolean", description: "Sold out: struck through, still selectable." },
    { name: "VariantOption.disabled", type: "boolean", description: "Not selectable at all." },
  ],
  states: ["data-state=checked|unchecked", "data-unavailable", "data-disabled", "data-type"],
  tokens: ["foreground", "background", "input", "border", "highlight", "highlight-foreground", "accent", "muted-foreground", "ring"],
  motion: ["press", "hover"],
  accessibility: {
    role: "radiogroup",
    keyboard: [
      { keys: "Tab", action: "Enter the group at the selected option" },
      { keys: "Arrow keys", action: "Move and select (disabled options are skipped)" },
      { keys: "Space", action: "Select the focused option" },
    ],
    notes: [
      "Sold-out options are named \"Ivory, out of stock\" so the strike is not the only signal.",
      "Swatches and thumbnails use the option label as their accessible name and tooltip.",
      "Swatch colours are product data, not UI tokens.",
    ],
  },
  registryDependencies: ["utils"],
  dependencies: ["radix-ui"],
  example: `<VariantPicker label="Colour" type="swatch" defaultValue="graphite">\n  <VariantOption value="graphite" label="Graphite" swatch="#3b3b3b" />\n  <VariantOption value="brass" label="Brass" swatch="#b08d57" unavailable />\n</VariantPicker>`,
});
