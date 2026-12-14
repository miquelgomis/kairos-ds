import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Stepper",
  slug: "stepper",
  kind: "core",
  group: "Navigation",
  summary: "Progress through a known sequence of steps, horizontal or vertical, optionally navigable.",
  use: ["Checkouts: cart, shipping, payment, review", "Onboarding and setup wizards: connect data, invite team, choose plan", "Long forms split into stages"],
  avoid: [
    "An agent's live execution: use Step List, which carries time and status",
    "Peer views with no order: use Tabs",
    "Unknown or open-ended length: use a progress bar or plain text",
  ],
  parts: [
    { name: "Stepper", slot: "stepper", description: "Ordered list labelled \"Progress\"; owns the current step." },
    { name: "StepperItem", slot: "stepper-item", description: "One step; status is derived from its position or set explicitly." },
    { name: "StepperTrigger", slot: "stepper-trigger", description: "Indicator and text. A button when onValueChange is passed, otherwise static." },
    { name: "StepperIndicator", slot: "stepper-indicator", description: "Number, icon, check (complete) or ! (error), plus a visually hidden status." },
    { name: "StepperText", slot: "stepper-text", description: "Stacks title and description." },
    { name: "StepperTitle", slot: "stepper-title", description: "Step name." },
    { name: "StepperDescription", slot: "stepper-description", description: "Secondary line." },
    { name: "StepperSeparator", slot: "stepper-separator", description: "Connecting track (foreground/15); fills in foreground when the step is complete." },
    { name: "StepperContent", slot: "stepper-content", description: "Vertical only: content shown under the current step." },
  ],
  variants: [{ name: "orientation", values: ["horizontal", "vertical"], default: "horizontal" }],
  props: [
    { name: "value / defaultValue", type: "number", default: "1", description: "Current step, 1-based." },
    { name: "onValueChange", type: "(step: number) => void", description: "Makes steps clickable." },
    { name: "step", type: "number", description: "On StepperItem: its 1-based position. Required." },
    { name: "status", type: '"complete" | "current" | "upcoming" | "error"', description: "On StepperItem: override the derived status." },
    { name: "disabled", type: "boolean", description: "On StepperItem: not clickable (e.g. steps ahead that are not unlocked)." },
    { name: "icon", type: "ReactNode", description: "On StepperIndicator: replaces the number." },
    { name: "forceMount", type: "boolean", description: "On StepperContent: render for every step." },
  ],
  states: ["data-status=complete|current|upcoming|error", "data-orientation", "data-disabled", "aria-current=step"],
  tokens: ["highlight", "highlight-foreground", "foreground", "background", "card", "muted-foreground", "destructive", "destructive-foreground", "ring", "text-caption", "text-label"],
  motion: ["layout", "enter-content"],
  accessibility: {
    role: "list",
    keyboard: [
      { keys: "Tab", action: "Moves between clickable steps" },
      { keys: "Enter / Space", action: "Goes to the focused step" },
    ],
    notes: [
      "The current step has aria-current=step; each indicator carries its status as hidden text (\"Completed:\").",
      "The current step's ring is the one accent: it is where the person is.",
      "Disable steps ahead of the person rather than hiding them, so the length of the task stays visible.",
    ],
  },
  registryDependencies: ["utils", "icons"],
  dependencies: [],
  example: `<Stepper value={2}>\n  {["Cart", "Shipping", "Payment", "Review"].map((title, i) => (\n    <StepperItem key={title} step={i + 1}>\n      <StepperTrigger>\n        <StepperIndicator />\n        <StepperText><StepperTitle>{title}</StepperTitle></StepperText>\n      </StepperTrigger>\n      <StepperSeparator />\n    </StepperItem>\n  ))}\n</Stepper>`,
});
