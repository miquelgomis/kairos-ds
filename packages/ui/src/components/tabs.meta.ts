import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Tabs",
  slug: "tabs",
  kind: "core",
  group: "Navigation",
  summary: "Switches between views of the same object.",
  use: ["Alternative views of one thing: Preview / Code / Diff"],
  avoid: ["Steps of a process: use StepList", "Site navigation: use links"],
  parts: [
    { name: "Tabs", slot: "tabs", description: "State root." },
    { name: "TabsList", slot: "tabs-list", description: "The tab row (role=tablist)." },
    { name: "TabsTrigger", slot: "tabs-trigger", description: "One tab." },
    { name: "TabsContent", slot: "tabs-content", description: "One panel (role=tabpanel)." },
  ],
  variants: [{ name: "orientation", values: ["horizontal", "vertical"], default: "horizontal" }],
  props: [
    { name: "value / defaultValue", type: "string", description: "Active tab." },
    { name: "onValueChange", type: "(value: string) => void", description: "Change handler." },
    { name: "activationMode", type: "\"automatic\" | \"manual\"", default: "\"automatic\"", description: "Activate on focus or on Enter/Space." },
  ],
  states: ["data-state=active|inactive", "data-orientation", "data-disabled"],
  tokens: ["foreground", "muted-foreground", "border", "ring"],
  motion: ["hover", "enter-content"],
  accessibility: {
    role: "tablist",
    keyboard: [
      { keys: "Tab", action: "Moves focus into the active tab, then into the panel" },
      { keys: "Arrow keys", action: "Moves between tabs" },
      { keys: "Home / End", action: "First / last tab" },
    ],
    notes: [],
  },
  registryDependencies: ["utils"],
  dependencies: ["radix-ui"],
  example: `<Tabs defaultValue="preview">\n  <TabsList><TabsTrigger value="preview">Preview</TabsTrigger><TabsTrigger value="diff">Diff</TabsTrigger></TabsList>\n  <TabsContent value="preview">…</TabsContent>\n  <TabsContent value="diff">…</TabsContent>\n</Tabs>`,
});
