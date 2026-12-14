import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Button",
  slug: "button",
  kind: "core",
  group: "Actions",
  summary: "Triggers an action. One primary button per view: it spends the colour budget.",
  use: ["Submitting a form or confirming an action", "Starting a task", "Rendering a link that looks like an action, via asChild"],
  avoid: ["Navigation inside running text: use a link", "Toggling a setting: use Switch", "A human decision for an agent: use Approval"],
  parts: [{ name: "Button", slot: "button", description: "The button or slotted element." }],
  variants: [
    { name: "variant", values: ["primary", "secondary", "outline", "ghost", "destructive", "link"], default: "primary" },
    { name: "size", values: ["sm", "md", "lg", "icon"], default: "md" },
  ],
  props: [
    { name: "asChild", type: "boolean", default: "false", description: "Render the child element with button styles." },
    { name: "pending", type: "boolean", default: "false", description: "Busy state: sets aria-busy, ignores clicks, keeps focus." },
  ],
  states: ["data-variant", "aria-busy", "disabled", ":focus-visible", ":active"],
  tokens: ["primary", "primary-foreground", "secondary", "secondary-foreground", "accent", "accent-foreground", "destructive", "destructive-foreground", "border", "ring", "radius-md"],
  motion: ["press"],
  accessibility: {
    role: "button",
    keyboard: [
      { keys: "Enter", action: "Activates the button" },
      { keys: "Space", action: "Activates the button" },
    ],
    notes: [
      "Icon-only buttons need aria-label.",
      "pending keeps the button focusable and announces busy instead of disabling it.",
    ],
  },
  registryDependencies: ["utils", "slot"],
  dependencies: ["class-variance-authority"],
  example: `<Button>Deploy</Button>\n<Button variant="outline" pending>Saving</Button>`,
});
