import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "ButtonGroup",
  slug: "button-group",
  kind: "core",
  group: "Actions",
  summary: "Related buttons attached into one object, with optional separators and text segments.",
  use: ["Split buttons: a primary action plus a menu of variants", "Toolbar segments: undo/redo, zoom", "An input attached to its action"],
  avoid: ["Picking one of several options: use SegmentedControl", "Unrelated actions: space them apart"],
  parts: [
    { name: "ButtonGroup", slot: "button-group", description: "The group (role group)." },
    { name: "ButtonGroupSeparator", slot: "button-group-separator", description: "A thin divider between filled buttons." },
    { name: "ButtonGroupText", slot: "button-group-text", description: "A static segment: a count, a prefix." },
  ],
  variants: [{ name: "orientation", values: ["horizontal", "vertical"], default: "horizontal" }],
  props: [
    { name: "orientation", type: "\"horizontal\" | \"vertical\"", default: "\"horizontal\"", description: "Direction of attachment." },
    { name: "asChild (text)", type: "boolean", default: "false", description: "Render ButtonGroupText as its child, e.g. a label." },
  ],
  states: ["data-orientation"],
  tokens: ["border", "input", "secondary", "secondary-foreground", "primary-foreground", "radius-full"],
  motion: [],
  accessibility: {
    role: "group",
    keyboard: [{ keys: "Tab", action: "Moves through the buttons in order" }],
    notes: ["Give the group an aria-label when its purpose is not obvious from the buttons.", "Focused buttons rise above their neighbours so the focus ring is never clipped."],
  },
  registryDependencies: ["utils", "slot"],
  dependencies: ["class-variance-authority"],
  example: `<ButtonGroup aria-label="Run">\n  <Button>Run agent</Button>\n  <ButtonGroupSeparator />\n  <Button size="icon" aria-label="More run options"><ChevronDownIcon /></Button>\n</ButtonGroup>`,
});
