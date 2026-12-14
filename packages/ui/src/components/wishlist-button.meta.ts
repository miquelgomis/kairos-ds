import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "WishlistButton",
  slug: "wishlist-button",
  kind: "core",
  group: "Commerce",
  summary: "A toggle that saves a product for later: a heart that fills in ink, never in the accent.",
  use: ["Over product images in cards", "Beside the add-to-cart button on a product page"],
  avoid: ["Adding to cart: use AddToCartButton", "Generic toggles: use Toggle"],
  parts: [
    { name: "WishlistButton", slot: "wishlist-button", description: "The toggle button." },
    { name: "—", slot: "wishlist-button-label", description: "Text in the button variant: Save / Saved." },
  ],
  variants: [{ name: "variant", values: ["icon", "button"], default: "icon" }],
  props: [
    { name: "pressed / defaultPressed", type: "boolean", description: "Saved state." },
    { name: "onPressedChange", type: "(pressed: boolean) => void", description: "Fires on toggle." },
    { name: "productName", type: "string", description: "Accessible name becomes \"Save <name>\"." },
    { name: "onMedia", type: "boolean", default: "true for icon", description: "Solid disc so the icon stays legible over photos." },
    { name: "labels", type: "{ save, saved, added, removed }", description: "Reword or translate." },
  ],
  states: ["data-state=on|off", "aria-pressed", "data-variant"],
  tokens: ["foreground", "background", "accent", "input"],
  motion: ["press", "release"],
  accessibility: {
    role: "button (toggle)",
    keyboard: [{ keys: "Enter / Space", action: "Toggle saved" }],
    notes: ["The accessible name never changes; aria-pressed carries the state.", "Saving and removing are announced once."],
  },
  registryDependencies: ["utils", "announce"],
  dependencies: ["lucide-react"],
  example: `<WishlistButton productName="Brass Loupe" />\n<WishlistButton variant="button" defaultPressed />`,
});
