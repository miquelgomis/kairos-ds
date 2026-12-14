import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Switch",
  slug: "switch",
  kind: "core",
  group: "Inputs",
  summary: "Turns a setting on or off, effective immediately.",
  use: ["Settings that apply without a submit step"],
  avoid: ["Choices confirmed by a submit button: use Checkbox"],
  parts: [
    { name: "Switch", slot: "switch", description: "The track (button role=switch)." },
    { name: "SwitchThumb", slot: "switch-thumb", description: "The moving knob." },
  ],
  variants: [],
  props: [
    { name: "checked", type: "boolean", description: "Controlled state." },
    { name: "defaultChecked", type: "boolean", description: "Uncontrolled initial state." },
    { name: "onCheckedChange", type: "(checked: boolean) => void", description: "Change handler." },
  ],
  states: ["data-state=checked|unchecked", "data-disabled"],
  tokens: ["primary", "input", "background", "ring", "shadow-xs"],
  motion: ["hover", "release"],
  accessibility: {
    role: "switch",
    keyboard: [{ keys: "Space / Enter", action: "Toggles the switch" }],
    notes: ["The label names the setting, not the action: \"Auto-approve reads\", not \"Turn on\"."],
  },
  registryDependencies: ["utils", "field"],
  dependencies: ["radix-ui"],
  example: `<Field className="flex items-center gap-3">\n  <Switch />\n  <FieldLabel>Auto-approve file reads</FieldLabel>\n</Field>`,
});
