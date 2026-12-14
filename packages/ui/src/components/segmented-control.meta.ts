import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "SegmentedControl",
  slug: "segmented-control",
  kind: "core",
  group: "Inputs",
  summary: "Two to five exclusive options side by side, with an indicator that slides to the choice. A radio group underneath.",
  use: ["View modes: list / board / timeline", "Time windows: 24h / 7d / 30d", "Autonomy levels: ask / auto-edit / full auto"],
  avoid: ["Switching panels of content: use Tabs", "More than five options or long labels: use Select or RadioGroup", "On/off: use Switch"],
  parts: [
    { name: "SegmentedControl", slot: "segmented-control", description: "Root (role radiogroup)." },
    { name: "SegmentedControlItem", slot: "segmented-control-item", description: "One option (role radio)." },
    { name: "(internal)", slot: "segmented-control-indicator", description: "The sliding background behind the checked item." },
  ],
  variants: [{ name: "size", values: ["sm", "md", "lg"], default: "md" }],
  props: [
    { name: "value / defaultValue", type: "string", description: "Checked option." },
    { name: "onValueChange", type: "(value: string) => void", description: "Called when the choice changes." },
    { name: "fullWidth", type: "boolean", default: "false", description: "Segments share the full width." },
    { name: "disabled", type: "boolean", default: "false", description: "Disable all, or set it per item." },
  ],
  states: ["data-state (item: checked | unchecked)", "data-size", "data-disabled", ":focus-visible"],
  tokens: ["foreground", "card", "muted-foreground", "ring", "shadow-sm", "radius-full"],
  motion: ["layout", "hover"],
  accessibility: {
    role: "radiogroup",
    keyboard: [
      { keys: "Tab", action: "Focus the checked option" },
      { keys: "ArrowLeft / ArrowRight", action: "Move to and check the previous / next option (wraps)" },
      { keys: "Space", action: "Check the focused option" },
    ],
    notes: [
      "Inside a Field, the FieldLabel names the group through aria-labelledby; otherwise pass aria-label.",
      "The indicator only moves when the value changes; it does not animate on first paint, and reduced motion removes the slide.",
    ],
  },
  registryDependencies: ["utils", "field"],
  dependencies: ["radix-ui"],
  example: `<SegmentedControl defaultValue="ask" aria-label="Autonomy">\n  <SegmentedControlItem value="ask">Ask first</SegmentedControlItem>\n  <SegmentedControlItem value="edits">Auto-edit</SegmentedControlItem>\n  <SegmentedControlItem value="full">Full auto</SegmentedControlItem>\n</SegmentedControl>`,
});
