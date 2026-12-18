import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "CheckoutSteps",
  slug: "checkout-steps",
  kind: "core",
  group: "Commerce",
  summary: "Where the shopper is in checkout: completed steps link back, the current one is marked, steps ahead are plain text.",
  use: ["Multi-step checkout (cart, shipping, payment, review)"],
  avoid: ["Generic wizards: use Stepper directly", "Single-page checkout: use section headings"],
  parts: [
    { name: "CheckoutSteps", slot: "checkout-steps", description: "Navigation landmark." },
    { name: "—", slot: "checkout-steps-compact", description: "\"Step 2 of 4 · Shipping\" below the sm breakpoint." },
    { name: "—", slot: "checkout-step", description: "A Stepper item." },
  ],
  variants: [],
  props: [
    { name: "steps", type: "{ id, label, summary? }[]", description: "The steps in order." },
    { name: "current", type: "string", description: "Id of the current step." },
    { name: "onStepChange", type: "(id: string) => void", description: "Go back to a completed step." },
    { name: "errorStep", type: "string", description: "Step that needs attention." },
    { name: "labels", type: "Partial<CheckoutStepsLabels>", description: "title, steps, position(current, total) (\"Step 2 of 4\") and status (read before each step), for translation." },
  ],
  states: ["data-status=complete|current|upcoming|error", "aria-current=step"],
  tokens: ["foreground", "background", "border", "primary", "muted-foreground", "destructive"],
  motion: ["layout"],
  accessibility: {
    role: "navigation",
    keyboard: [{ keys: "Tab / Enter", action: "Reach and open a completed step" }],
    notes: ["Steps ahead are never interactive.", "A current id that matches no step marks no step as current or complete, and the compact line is not shown.", "Each indicator states its status in text for screen readers (from Stepper)."],
  },
  registryDependencies: ["utils", "stepper"],
  dependencies: [],
  example: `<CheckoutSteps\n  steps={[{ id: "cart", label: "Cart" }, { id: "shipping", label: "Shipping" }, { id: "payment", label: "Payment" }, { id: "review", label: "Review" }]}\n  current="payment"\n  onStepChange={go}\n/>`,
});
