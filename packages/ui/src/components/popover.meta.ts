import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Popover",
  slug: "popover",
  kind: "core",
  group: "Overlays",
  summary: "A non-modal surface anchored to a trigger, for interactive content.",
  use: ["Small forms or details next to what they affect", "Citation previews"],
  avoid: ["A list of actions: use DropdownMenu", "A label: use Tooltip", "Blocking tasks: use Dialog"],
  parts: [
    { name: "Popover", slot: "popover", description: "State root." },
    { name: "PopoverTrigger", slot: "popover-trigger", description: "Toggles the popover." },
    { name: "PopoverAnchor", slot: "popover-anchor", description: "Optional alternative anchor." },
    { name: "PopoverContent", slot: "popover-content", description: "The surface (role=dialog)." },
    { name: "PopoverClose", slot: "popover-close", description: "Closes it." },
  ],
  variants: [
    { name: "side", values: ["top", "right", "bottom", "left"], default: "bottom" },
    { name: "align", values: ["start", "center", "end"], default: "center" },
  ],
  props: [{ name: "modal", type: "boolean", default: "false", description: "Trap focus and block outside interaction." }],
  states: ["data-state=open|closed", "data-side", "data-align"],
  tokens: ["popover", "popover-foreground", "border", "shadow-md", "radius-lg", "z-popover"],
  motion: ["enter-popover", "exit-popover"],
  accessibility: {
    role: "dialog",
    keyboard: [{ keys: "Space / Enter", action: "On the trigger: toggles" }, { keys: "Escape", action: "Closes and returns focus" }],
    notes: ["Give the content an aria-label or a heading when it is not self-explanatory."],
  },
  registryDependencies: ["utils", "surface"],
  dependencies: ["radix-ui"],
  example: `<Popover>\n  <PopoverTrigger asChild><Button variant="outline">Details</Button></PopoverTrigger>\n  <PopoverContent>Ran 14 tools in 38 s.</PopoverContent>\n</Popover>`,
});
