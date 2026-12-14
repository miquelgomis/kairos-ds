import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "DropdownMenu",
  slug: "dropdown-menu",
  kind: "core",
  summary: "A list of actions or options opened from a button.",
  use: ["Secondary actions on an object", "View options with checkbox or radio items"],
  avoid: ["Choosing a form value: use Select", "Navigation: use links"],
  parts: [
    { name: "DropdownMenu", slot: "dropdown-menu", description: "State root." },
    { name: "DropdownMenuTrigger", slot: "dropdown-menu-trigger", description: "Opens the menu." },
    { name: "DropdownMenuContent", slot: "dropdown-menu-content", description: "The menu (role=menu)." },
    { name: "DropdownMenuItem", slot: "dropdown-menu-item", description: "An action." },
    { name: "DropdownMenuCheckboxItem", slot: "dropdown-menu-checkbox-item", description: "A toggled option." },
    { name: "DropdownMenuRadioGroup", slot: "dropdown-menu-radio-group", description: "Exclusive options." },
    { name: "DropdownMenuRadioItem", slot: "dropdown-menu-radio-item", description: "One exclusive option." },
    { name: "DropdownMenuLabel", slot: "dropdown-menu-label", description: "Group heading." },
    { name: "DropdownMenuSeparator", slot: "dropdown-menu-separator", description: "Divider." },
    { name: "DropdownMenuShortcut", slot: "dropdown-menu-shortcut", description: "Shortcut hint." },
    { name: "DropdownMenuSub / SubTrigger / SubContent", slot: "dropdown-menu-sub-*", description: "Nested menu." },
  ],
  variants: [{ name: "variant", values: ["default", "destructive"], default: "default", description: "On DropdownMenuItem." }],
  props: [
    { name: "inset", type: "boolean", description: "On items and labels: aligns text with checkable items." },
    { name: "onSelect", type: "(event: Event) => void", description: "On items: runs the action. Call event.preventDefault() to keep the menu open." },
  ],
  states: ["data-state=open|closed", "data-highlighted", "data-disabled", "data-variant", "data-side"],
  tokens: ["popover", "popover-foreground", "accent", "accent-foreground", "destructive", "border", "muted-foreground"],
  motion: ["enter-popover", "exit-popover"],
  accessibility: {
    role: "menu",
    keyboard: [
      { keys: "Space / Enter / ArrowDown", action: "On the trigger: opens and focuses the first item" },
      { keys: "Arrow keys", action: "Moves between items; Right/Left opens and closes submenus" },
      { keys: "Type a letter", action: "Jumps to a matching item" },
      { keys: "Escape", action: "Closes and returns focus" },
    ],
    notes: ["Destructive items say what they destroy: \"Delete run\", not \"Delete\"."],
  },
  registryDependencies: ["utils", "icons", "surface"],
  dependencies: ["radix-ui"],
  example: `<DropdownMenu>\n  <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label="Run actions">⋯</Button></DropdownMenuTrigger>\n  <DropdownMenuContent align="end">\n    <DropdownMenuItem>Rerun</DropdownMenuItem>\n    <DropdownMenuSeparator />\n    <DropdownMenuItem variant="destructive">Delete run</DropdownMenuItem>\n  </DropdownMenuContent>\n</DropdownMenu>`,
});
