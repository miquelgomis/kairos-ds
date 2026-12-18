import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Confetti button",
  slug: "confetti-button",
  kind: "core",
  group: "Feedback",
  summary: "A Button that bursts confetti from itself, after its action succeeds when the action is async.",
  use: [
    "The click that completes something worth marking: place order, publish, finish setup",
    "A like or favourite with a small pop (confetti={{ preset: \"pop\" }})",
  ],
  avoid: [
    "Destructive or routine actions: a plain Button",
    "Celebrating before the work is done: return the promise from onClick so a failure gets no confetti",
  ],
  parts: [{ name: "ConfettiButton", slot: "confetti-button", description: "The Button. data-state is idle, pending or celebrating." }],
  variants: [
    { name: "variant", values: ["primary", "secondary", "outline", "ghost", "destructive", "link"], default: "primary", description: "From Button." },
    { name: "size", values: ["sm", "md", "lg", "icon-sm", "icon", "icon-lg"], default: "md", description: "From Button." },
  ],
  props: [
    { name: "onClick", type: "(event) => unknown", description: "Return a promise to show pending until it settles; confetti fires only if it resolves. Call event.preventDefault() to skip the burst." },
    { name: "confetti", type: "ConfettiOptions", default: '{ preset: "burst", origin: the button }', description: "Any Confetti option: preset, colors, shapes, announce, container…" },
    { name: "shouldFire", type: "() => boolean", description: "Checked after onClick; return false to skip this burst (e.g. when un-liking)." },
    { name: "onConfettiComplete", type: "() => void", description: "Called when the last piece has faded." },
    { name: "onError", type: "(error: unknown) => void", description: "Called with the reason when the promise returned by onClick rejects. The failure is also spoken (labels.failed)." },
    { name: "labels", type: "Partial<ConfettiButtonLabels>", description: "Every string, for translation. Defaults in defaultConfettiButtonLabels: failed." },
    { name: "startIcon", type: "React.ReactNode", description: "Icon before the label, from any source. Decorative." },
    { name: "endIcon", type: "React.ReactNode", description: "Icon after the label. Decorative." },
    { name: "pending", type: "boolean", default: "false", description: "Busy state, combined with the promise returned by onClick." },
  ],
  states: ["data-state=idle|pending|celebrating", "aria-busy", "data-variant", "data-size"],
  tokens: ["primary", "primary-foreground", "highlight", "sun", "foreground", "ink", "ai", "ring"],
  motion: ["press", "confetti burst from the button (sticker pop under reduced motion, nothing when off)"],
  accessibility: {
    role: "button",
    keyboard: [
      { keys: "Enter", action: "Activates the button and fires the burst" },
      { keys: "Space", action: "Activates the button and fires the burst" },
    ],
    notes: [
      "Focus stays on the button; the canvas is aria-hidden and ignores the pointer.",
      "Pass confetti={{ announce: \"Order placed\" }} or show the outcome on the page: the burst itself says nothing to a screen reader.",
      "Icon-only sizes need aria-label, as with Button.",
      "When the promise from onClick rejects there is no confetti, labels.failed is spoken assertively and onError gets the reason.",
    ],
  },
  registryDependencies: ["button", "confetti"],
  dependencies: [],
  example: `import { Heart, ShoppingBag } from "lucide-react";

<ConfettiButton
  startIcon={<ShoppingBag />}
  onClick={() => placeOrder()}
  confetti={{ preset: "cannons", announce: "Order placed" }}
>
  Place order · €64.00
</ConfettiButton>

<ConfettiButton variant="outline" size="icon" aria-label="Like" confetti={{ preset: "pop", shapes: ["circle", "half"] }}>
  <Heart />
</ConfettiButton>`,
});
