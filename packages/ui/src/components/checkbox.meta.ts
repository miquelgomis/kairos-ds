import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Checkbox",
  slug: "checkbox",
  kind: "core",
  group: "Inputs",
  summary: "Selects an option independently of others, or confirms one statement.",
  use: ["Multiple independent choices", "Agreeing to a single statement before submitting"],
  avoid: ["A setting that applies immediately: use Switch", "One choice among several: use RadioGroup"],
  parts: [
    { name: "Checkbox", slot: "checkbox", description: "The box (button role=checkbox)." },
    { name: "CheckboxIndicator", slot: "checkbox-indicator", description: "The check or dash mark." },
  ],
  variants: [],
  props: [
    { name: "checked", type: "boolean | \"indeterminate\"", description: "Controlled state." },
    { name: "defaultChecked", type: "boolean | \"indeterminate\"", description: "Uncontrolled initial state." },
    { name: "onCheckedChange", type: "(checked: boolean | \"indeterminate\") => void", description: "Change handler." },
  ],
  states: ["data-state=checked|unchecked|indeterminate", "data-disabled", "aria-invalid"],
  tokens: ["input", "primary", "primary-foreground", "ring", "destructive", "radius-sm"],
  motion: ["press", "hover", "release", "reveal"],
  accessibility: {
    role: "checkbox",
    keyboard: [{ keys: "Space", action: "Toggles the checkbox" }],
    notes: ["Pair with a Label (htmlFor) or put it in a Field.", "Renders a hidden native input inside forms, so it submits."],
  },
  registryDependencies: ["utils", "icons", "field"],
  dependencies: ["radix-ui"],
  example: `<div className="flex items-center gap-2">\n  <Checkbox id="tests" defaultChecked />\n  <Label htmlFor="tests">Run tests before merging</Label>\n</div>`,
});
