import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Select",
  slug: "select",
  kind: "core",
  group: "Inputs",
  summary: "Picks one value from a list that is too long to show inline.",
  use: ["One choice among more than ~6 known options"],
  avoid: ["Few options: use RadioGroup", "Searching a long list: use a combobox", "Triggering actions: use DropdownMenu"],
  parts: [
    { name: "Select", slot: "select", description: "State root." },
    { name: "SelectTrigger", slot: "select-trigger", description: "The control (role=combobox)." },
    { name: "SelectValue", slot: "select-value", description: "The selected label or placeholder." },
    { name: "SelectContent", slot: "select-content", description: "The listbox surface." },
    { name: "SelectGroup", slot: "select-group", description: "A labelled group." },
    { name: "SelectLabel", slot: "select-label", description: "Group heading." },
    { name: "SelectItem", slot: "select-item", description: "One option." },
    { name: "SelectSeparator", slot: "select-separator", description: "Divider." },
  ],
  variants: [],
  props: [
    { name: "value / defaultValue", type: "string", description: "Selected value." },
    { name: "onValueChange", type: "(value: string) => void", description: "Change handler." },
    { name: "position", type: "\"popper\" | \"item-aligned\"", default: "\"popper\"", description: "On SelectContent: anchor below the trigger or over the selected item." },
  ],
  states: ["data-state=open|closed", "data-placeholder", "data-highlighted", "data-side"],
  tokens: ["input", "popover", "popover-foreground", "accent", "accent-foreground", "border", "muted-foreground"],
  motion: ["enter-popover", "exit-popover"],
  accessibility: {
    role: "combobox + listbox",
    keyboard: [
      { keys: "Space / Enter / ArrowDown", action: "Opens the list" },
      { keys: "Arrow keys", action: "Moves between options" },
      { keys: "Type a letter", action: "Jumps to a matching option" },
      { keys: "Escape", action: "Closes without changing" },
    ],
    notes: ["Inside a Field, the trigger is labelled and described automatically."],
  },
  registryDependencies: ["utils", "icons", "surface", "field", "input"],
  dependencies: ["radix-ui"],
  example: `<Select defaultValue="sonnet">\n  <SelectTrigger><SelectValue placeholder="Model" /></SelectTrigger>\n  <SelectContent>\n    <SelectItem value="sonnet">Sonnet</SelectItem>\n    <SelectItem value="opus">Opus</SelectItem>\n  </SelectContent>\n</Select>`,
});
