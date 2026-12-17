import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Button",
  slug: "button",
  kind: "core",
  group: "Actions",
  summary: "Triggers an action. One primary button per view: it spends the colour budget.",
  use: ["Submitting a form or confirming an action", "Starting a task", "Rendering a link that looks like an action, via asChild"],
  avoid: ["Navigation inside running text: use a link", "Toggling a setting: use Switch", "A human decision for an agent: use Approval"],
  parts: [
    { name: "Button", slot: "button", description: "The button or slotted element." },
    { name: "(startIcon / endIcon)", slot: "button-icon", description: "Decorative icon wrapper; data-position is start or end." },
  ],
  variants: [
    { name: "variant", values: ["primary", "secondary", "outline", "ghost", "destructive", "link"], default: "primary" },
    { name: "size", values: ["sm", "md", "lg", "icon-sm", "icon", "icon-lg"], default: "md", description: "Icons are 14px in sm, 16px in md, 20px in lg. icon-* sizes are square, icon-only buttons." },
  ],
  props: [
    { name: "asChild", type: "boolean", default: "false", description: "Render the child element with button styles. With disabled (or pending) the child gets aria-disabled, leaves the tab order (disabled) and its clicks stop before its own onClick or href run." },
    { name: "pending", type: "boolean", default: "false", description: "Busy state: sets aria-busy, ignores clicks (and the onClick prop), keeps focus. Server-safe: a Server Component can render <Button pending>." },
    { name: "startIcon", type: "React.ReactNode", description: "Icon before the label, from any source (lucide, heroicons, inline SVG, <Icon name font />, <Icon src />). Decorative." },
    { name: "endIcon", type: "React.ReactNode", description: "Icon after the label. Decorative." },
  ],
  states: ["data-variant", "data-size", "aria-busy", "disabled", ":focus-visible", ":active"],
  tokens: ["primary", "primary-foreground", "primary-hover", "secondary", "secondary-foreground", "accent", "accent-foreground", "destructive", "destructive-foreground", "input", "ring", "radius-full"],
  motion: ["press", "hover", "release", "loading"],
  accessibility: {
    role: "button",
    keyboard: [
      { keys: "Enter", action: "Activates the button" },
      { keys: "Space", action: "Activates the button" },
    ],
    notes: [
      "Icon-only buttons (size icon-sm, icon, icon-lg) need aria-label; a development warning fires when they have no accessible name.",
      "startIcon and endIcon are wrapped aria-hidden: the label names the button.",
      "pending keeps the button focusable and announces busy instead of disabling it.",
      "asChild with disabled sets aria-disabled and tabindex=-1 on the slotted element (a link has no disabled state) and blocks its activation.",
    ],
  },
  registryDependencies: ["utils", "slot", "activation-guard", "icon"],
  dependencies: ["class-variance-authority", "radix-ui"],
  example: `import { Rocket, ChevronDown, X } from "lucide-react";\n\n<Button startIcon={<Rocket />}>Deploy</Button>\n<Button variant="outline" endIcon={<ChevronDown />}>Branch</Button>\n<Button size="icon" variant="ghost" aria-label="Close"><X /></Button>\n<Button>Deploy</Button>\n<Button variant="outline" pending>Saving</Button>`,
});
