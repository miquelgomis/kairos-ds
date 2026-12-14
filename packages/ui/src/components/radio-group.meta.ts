import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "RadioGroup",
  slug: "radio-group",
  kind: "core",
  group: "Inputs",
  summary: "One choice among a few visible options.",
  use: ["2 to 6 mutually exclusive options that benefit from being seen together"],
  avoid: ["More than ~6 options: use Select", "Independent options: use Checkbox"],
  parts: [
    { name: "RadioGroup", slot: "radio-group", description: "The group (role=radiogroup)." },
    { name: "RadioGroupItem", slot: "radio-group-item", description: "One option." },
    { name: "RadioGroupIndicator", slot: "radio-group-indicator", description: "The selected dot." },
  ],
  variants: [{ name: "orientation", values: ["vertical", "horizontal"], default: "vertical" }],
  props: [
    { name: "value", type: "string", description: "Controlled value." },
    { name: "defaultValue", type: "string", description: "Uncontrolled initial value." },
    { name: "onValueChange", type: "(value: string) => void", description: "Change handler." },
  ],
  states: ["data-state=checked|unchecked", "data-disabled", "data-orientation"],
  tokens: ["input", "primary", "ring", "destructive"],
  motion: ["press", "hover", "release", "enter-popover"],
  accessibility: {
    role: "radiogroup",
    keyboard: [
      { keys: "Tab", action: "Moves focus into the group, onto the checked item" },
      { keys: "Arrow keys", action: "Moves and selects the next or previous item" },
    ],
    notes: ["Name the group with aria-labelledby or a fieldset legend."],
  },
  registryDependencies: ["utils"],
  dependencies: ["radix-ui"],
  example: `<RadioGroup defaultValue="ask" aria-label="Permission">\n  <div className="flex items-center gap-2"><RadioGroupItem value="ask" id="ask" /><Label htmlFor="ask">Ask every time</Label></div>\n  <div className="flex items-center gap-2"><RadioGroupItem value="allow" id="allow" /><Label htmlFor="allow">Always allow</Label></div>\n</RadioGroup>`,
});
