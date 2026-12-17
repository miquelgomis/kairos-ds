import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Hover Card",
  slug: "hover-card",
  kind: "core",
  group: "Overlays",
  summary: "A rich preview that appears when a pointer rests on, or focus lands on, a link.",
  use: ["Previewing what a link points at: a person, a source document, a model, a product", "Extra context sighted mouse users can skim without clicking"],
  avoid: [
    "Anything essential or interactive: touch users never see it. Use Popover",
    "One-line labels: use Tooltip",
    "Citations in agent answers: use Citation",
  ],
  parts: [
    { name: "HoverCard", slot: "hover-card", description: "State root with open and close delays." },
    { name: "HoverCardTrigger", slot: "hover-card-trigger", description: "The link it previews (usually asChild on an <a>)." },
    { name: "HoverCardContent", slot: "hover-card-content", description: "The floating preview." },
  ],
  variants: [],
  props: [
    { name: "openDelay", type: "number", default: "500", description: "Milliseconds before opening." },
    { name: "closeDelay", type: "number", default: "200", description: "Milliseconds before closing." },
    { name: "side / align / sideOffset", type: "string / string / number", default: '"bottom" / "center" / 6', description: "On HoverCardContent: placement." },
  ],
  states: ["data-state=open|closed", "data-side", "data-align"],
  tokens: ["popover", "popover-foreground", "border", "shadow-md", "radius-xl", "z-popover"],
  motion: ["enter-popover", "exit-popover"],
  accessibility: {
    keyboard: [
      { keys: "Tab", action: "Focusing the trigger opens the card" },
      { keys: "Escape", action: "Closes the card" },
    ],
    notes: ["The content is not announced or focusable: it must only repeat information reachable by following the link."],
  },
  registryDependencies: ["utils", "surface"],
  dependencies: ["radix-ui"],
  example: `<HoverCard>\n  <HoverCardTrigger asChild><a href="/models/kairos-1">kairos-1</a></HoverCardTrigger>\n  <HoverCardContent>\n    <p className="font-medium">kairos-1</p>\n    <p className="text-muted-foreground">200k context · tools · vision</p>\n  </HoverCardContent>\n</HoverCard>`,
});
