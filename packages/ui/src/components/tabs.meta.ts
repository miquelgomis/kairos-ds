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
    { name: "(startIcon / endIcon)", slot: "tabs-trigger-icon", description: "Icon wrappers inside a tab; data-position is start or end." },
    { name: "TabsContent", slot: "tabs-content", description: "One panel (role=tabpanel)." },
  ],
  variants: [{ name: "orientation", values: ["horizontal", "vertical"], default: "horizontal" }],
  props: [
    { name: "value / defaultValue", type: "string", description: "Active tab." },
    { name: "onValueChange", type: "(value: string) => void", description: "Change handler." },
    { name: "activationMode", type: "\"automatic\" | \"manual\"", default: "\"automatic\"", description: "Activate on focus or on Enter/Space." },
    { name: "startIcon (TabsTrigger)", type: "React.ReactNode", description: "Icon before the label, from any source; 16px, aria-hidden." },
    { name: "endIcon (TabsTrigger)", type: "React.ReactNode", description: "Icon or count after the label. Not hidden, so a count is read with the label." },
  ],
  states: ["data-state=active|inactive", "data-orientation", "data-disabled"],
  tokens: ["foreground", "muted-foreground", "border", "primary", "input", "ring"],
  motion: ["hover", "release", "enter-content"],
  accessibility: {
    role: "tablist",
    keyboard: [
      { keys: "Tab", action: "Moves focus into the active tab, then into the panel" },
      { keys: "Arrow keys", action: "Moves between tabs" },
      { keys: "Home / End", action: "First / last tab" },
    ],
    notes: ["Icon-only tabs need aria-label on the TabsTrigger; startIcon is aria-hidden."],
  },
  registryDependencies: ["utils", "icon"],
  dependencies: ["radix-ui"],
  example: `<Tabs defaultValue="preview">\n  <TabsList><TabsTrigger value="preview">Preview</TabsTrigger><TabsTrigger value="diff">Diff</TabsTrigger></TabsList>\n  <TabsContent value="preview">…</TabsContent>\n  <TabsContent value="diff">…</TabsContent>\n</Tabs>`,
});
