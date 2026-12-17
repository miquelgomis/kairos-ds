import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Tooltip",
  slug: "tooltip",
  kind: "core",
  group: "Overlays",
  summary: "A short label that appears on hover or focus.",
  use: ["Naming an icon-only button", "Showing a keyboard shortcut"],
  avoid: ["Information the user needs to complete a task: put it on the page", "Interactive content: use Popover"],
  parts: [
    { name: "TooltipProvider", slot: "tooltip-provider", description: "Shared delay. One near the root; a Tooltip without one brings its own, so it never throws." },
    { name: "Tooltip", slot: "tooltip", description: "State root." },
    { name: "TooltipTrigger", slot: "tooltip-trigger", description: "The anchor." },
    { name: "TooltipContent", slot: "tooltip-content", description: "The label (role=tooltip)." },
  ],
  variants: [{ name: "side", values: ["top", "right", "bottom", "left"], default: "top" }],
  props: [{ name: "delayDuration", type: "number", default: "300", description: "On TooltipProvider: ms before opening." }],
  states: ["data-state=closed|delayed-open|instant-open", "data-side"],
  tokens: ["foreground", "background", "radius-sm", "z-tooltip"],
  motion: ["enter-popover", "exit-popover"],
  accessibility: {
    role: "tooltip",
    keyboard: [{ keys: "Focus", action: "Opens" }, { keys: "Escape", action: "Closes" }],
    notes: ["Not reachable on touch: never hide essential information in a tooltip."],
  },
  registryDependencies: ["utils", "surface", "icon"],
  dependencies: ["radix-ui"],
  example: `<Tooltip>\n  <TooltipTrigger asChild><Button size="icon" variant="ghost" aria-label="Stop">■</Button></TooltipTrigger>\n  <TooltipContent>Stop the agent</TooltipContent>\n</Tooltip>`,
});
