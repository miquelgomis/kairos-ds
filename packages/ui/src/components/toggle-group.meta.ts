import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Toggle Group",
  slug: "toggle-group",
  kind: "core",
  group: "Actions",
  summary: "A set of toggles where one or several can be on: segmented controls and toolbars.",
  use: ["Switching a view: list / board / timeline", "Text alignment and formatting groups", "Multi-select filters on a short, fixed set"],
  avoid: ["Navigating between content panels: use Tabs", "Form values that submit: use Radio Group or Checkbox"],
  parts: [
    { name: "ToggleGroup", slot: "toggle-group", description: "Root (role=group, or radiogroup for type=single)." },
    { name: "ToggleGroupItem", slot: "toggle-group-item", description: "One toggle." },
  ],
  variants: [
    { name: "variant", values: ["default", "outline"], default: "default", description: "default with attached is a segmented control: a foreground/10 pill track whose pressed item lifts as a card pill (shadow-sm). outline joins pills; pressed items fill pink (highlight)." },
    { name: "size", values: ["sm", "md", "lg"], default: "md" },
  ],
  props: [
    { name: "type", type: '"single" | "multiple"', description: "One or many on." },
    { name: "value / defaultValue", type: "string | string[]", description: "Pressed item(s)." },
    { name: "onValueChange", type: "(value) => void", description: "Pressed item(s) handler." },
    { name: "attached", type: "boolean", default: "true", description: "Join items into one control; false spaces them." },
    { name: "rovingFocus / loop", type: "boolean", default: "true", description: "Arrow-key focus within the group." },
  ],
  states: ["data-state=on|off", "data-disabled", "data-variant", "data-size", "data-attached", "data-orientation"],
  tokens: ["foreground", "card", "accent", "highlight", "highlight-foreground", "muted-foreground", "input", "ring", "shadow-sm", "radius-full"],
  motion: ["press"],
  accessibility: {
    role: "group / radiogroup",
    keyboard: [
      { keys: "Tab", action: "Moves focus into and out of the group (one tab stop)" },
      { keys: "ArrowLeft / ArrowRight", action: "Moves focus between items" },
      { keys: "Enter / Space", action: "Toggles the focused item" },
    ],
    notes: ["Label the group with aria-label.", "With type=single the items are radios (aria-checked)."],
  },
  registryDependencies: ["utils", "toggle"],
  dependencies: ["radix-ui", "class-variance-authority"],
  example: `<ToggleGroup type="single" defaultValue="board" aria-label="View">\n  <ToggleGroupItem value="list">List</ToggleGroupItem>\n  <ToggleGroupItem value="board">Board</ToggleGroupItem>\n  <ToggleGroupItem value="timeline">Timeline</ToggleGroupItem>\n</ToggleGroup>`,
});
