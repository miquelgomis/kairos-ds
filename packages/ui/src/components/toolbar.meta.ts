import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Toolbar",
  slug: "toolbar",
  kind: "core",
  group: "Layout",
  summary: "A row of controls that is one tab stop, with arrow keys between controls: editor formatting, table actions, canvas tools, bulk actions.",
  use: ["Formatting controls above an editor", "Bulk actions above a selected table", "View controls (zoom, layout toggles) over a canvas"],
  avoid: ["A page's main actions: use PageHeaderActions", "Site navigation: use NavigationMenu", "Two or three unrelated buttons: a plain HStack is enough"],
  parts: [
    { name: "Toolbar", slot: "toolbar", description: "Radix Toolbar root (role=toolbar). Exposes data-variant, data-size, data-orientation." },
    { name: "ToolbarGroup", slot: "toolbar-group", description: "role=group of related controls." },
    { name: "ToolbarButton", slot: "toolbar-button", description: "A button with Button variants; `icon` for square icon-only." },
    { name: "ToolbarLink", slot: "toolbar-link", description: "A link inside the toolbar." },
    { name: "ToolbarToggleGroup", slot: "toolbar-toggle-group", description: "Single or multiple toggles (bold/italic, alignment)." },
    { name: "ToolbarToggleItem", slot: "toolbar-toggle-item", description: "A toggle (aria-pressed / radio)." },
    { name: "ToolbarSeparator", slot: "toolbar-separator", description: "Rule between groups; follows orientation." },
    { name: "ToolbarSpacer", slot: "toolbar-spacer", description: "Pushes the rest to the far end." },
    { name: "ToolbarText", slot: "toolbar-text", description: "Plain text: a count or selection summary." },
  ],
  variants: [
    { name: "variant", values: ["plain", "outline", "raised"], default: "plain" },
    { name: "size", values: ["sm", "md"], default: "sm", description: "Control height 32 or 36px." },
    { name: "orientation", values: ["horizontal", "vertical"], default: "horizontal" },
  ],
  props: [
    { name: "loop", type: "boolean", default: "true", description: "Arrow keys wrap around (Radix)." },
    { name: "ToolbarButton variant", type: "ButtonProps[\"variant\"]", default: '"ghost"', description: "Button style." },
    { name: "ToolbarButton icon / ToolbarToggleItem icon", type: "boolean", default: "false", description: "Square icon-only control; needs aria-label." },
  ],
  states: ["data-orientation", "data-state", "data-variant", "data-size"],
  tokens: ["background", "popover", "border", "accent", "accent-foreground", "muted-foreground", "ring", "radius-md", "radius-lg"],
  motion: ["press", "hover"],
  accessibility: {
    role: "toolbar",
    keyboard: [
      { keys: "Tab", action: "Moves focus into the toolbar (to the last focused control) and out of it" },
      { keys: "ArrowRight / ArrowLeft", action: "Next / previous control (horizontal)" },
      { keys: "ArrowDown / ArrowUp", action: "Next / previous control (vertical)" },
      { keys: "Home / End", action: "First / last control" },
      { keys: "Enter / Space", action: "Activates the focused control" },
    ],
    notes: ["Give the toolbar an aria-label.", "Icon-only buttons and toggles need aria-label."],
  },
  registryDependencies: ["utils", "button", "toggle"],
  dependencies: ["radix-ui", "class-variance-authority"],
  example: `<Toolbar aria-label="Formatting" variant="outline">\n  <ToolbarToggleGroup type="multiple" aria-label="Text style">\n    <ToolbarToggleItem value="bold">Bold</ToolbarToggleItem>\n    <ToolbarToggleItem value="italic">Italic</ToolbarToggleItem>\n  </ToolbarToggleGroup>\n  <ToolbarSeparator />\n  <ToolbarButton>Insert link</ToolbarButton>\n  <ToolbarSpacer />\n  <ToolbarButton variant="primary">Publish</ToolbarButton>\n</Toolbar>`,
});
