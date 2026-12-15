import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Collapsible",
  slug: "collapsible",
  kind: "core",
  group: "Layout",
  summary: "Shows and hides one region behind a trigger, animating its height.",
  use: ["Secondary detail under a row: advanced settings, raw payloads, older history", "A single disclosure; use Accordion for a set of them"],
  avoid: ["Several related sections: use Accordion", "Agent reasoning or tool output: use Thinking or ToolCall, which already disclose", "Hiding content people need to finish the task"],
  parts: [
    { name: "Collapsible", slot: "collapsible", description: "State root." },
    { name: "CollapsibleTrigger", slot: "collapsible-trigger", description: "Toggles the content; aria-expanded and aria-controls are set." },
    { name: "CollapsibleContent", slot: "collapsible-content", description: "The region. Unmounted when closed, height-animated in and out." },
  ],
  variants: [],
  props: [
    { name: "open / defaultOpen", type: "boolean", description: "Open state." },
    { name: "onOpenChange", type: "(open: boolean) => void", description: "Open state handler." },
    { name: "disabled", type: "boolean", description: "Prevents toggling." },
    { name: "animated", type: "boolean", default: "true", description: "On CollapsibleContent: animate height. Turn off for very tall content." },
    { name: "forceMount", type: "true", description: "On CollapsibleContent: keep it mounted when closed (hidden)." },
  ],
  states: ["data-state=open|closed", "data-disabled"],
  tokens: ["ring"],
  motion: ["layout", "exit-overlay"],
  accessibility: {
    keyboard: [{ keys: "Enter / Space", action: "Toggles the content" }],
    notes: [
      "The trigger carries aria-expanded and aria-controls.",
      "Height keyframes ship with the theme (animate-collapse-open / animate-collapse-close) and are timed by the layout and exit-overlay motion tokens, so reduced and off tiers shorten or remove them.",
    ],
  },
  registryDependencies: ["utils"],
  dependencies: ["radix-ui"],
  example: `<Collapsible>\n  <CollapsibleTrigger asChild><Button variant="ghost" size="sm">Show request payload</Button></CollapsibleTrigger>\n  <CollapsibleContent>\n    <pre className="font-mono text-code">{JSON.stringify({ model: "kairos-1", max_tokens: 1024 }, null, 2)}</pre>\n  </CollapsibleContent>\n</Collapsible>`,
});
