import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Toggle",
  slug: "toggle",
  kind: "core",
  group: "Actions",
  summary: "A button that stays pressed or unpressed: formatting, view options, filters.",
  use: ["Toolbar states: bold, wrap lines, show whitespace", "A single on/off view filter"],
  avoid: ["Settings that save immediately: use Switch", "Choosing one of several: use Toggle Group or Radio Group", "Form consent: use Checkbox"],
  parts: [{ name: "Toggle", slot: "toggle", description: "The button (aria-pressed)." }],
  variants: [
    { name: "variant", values: ["default", "outline"], default: "default" },
    { name: "size", values: ["sm", "md", "lg"], default: "md" },
  ],
  props: [
    { name: "pressed / defaultPressed", type: "boolean", description: "Pressed state." },
    { name: "onPressedChange", type: "(pressed: boolean) => void", description: "Pressed state handler." },
    { name: "disabled", type: "boolean", description: "Disables it." },
  ],
  states: ["data-state=on|off", "data-disabled", "data-variant"],
  tokens: ["accent", "accent-foreground", "highlight", "highlight-foreground", "muted-foreground", "input", "ring", "radius-full"],
  motion: ["press"],
  accessibility: {
    role: "button",
    keyboard: [{ keys: "Enter / Space", action: "Toggles pressed" }],
    notes: ["Icon-only toggles need an aria-label naming the state they turn on (\"Wrap lines\"), not the current state."],
  },
  registryDependencies: ["utils"],
  dependencies: ["radix-ui", "class-variance-authority"],
  example: `<Toggle variant="outline" defaultPressed>Wrap lines</Toggle>`,
});
