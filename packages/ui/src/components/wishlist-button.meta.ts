import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "WishlistButton",
  slug: "wishlist-button",
  kind: "core",
  group: "Commerce",
  summary: "A toggle that saves a product for later: pressed, it becomes the pink selected pill with a filled heart.",
  use: ["Over product images in cards", "Beside the add-to-cart button on a product page"],
  avoid: ["Adding to cart: use AddToCartButton", "Generic toggles: use Toggle"],
  parts: [
    { name: "WishlistButton", slot: "wishlist-button", description: "The toggle button." },
    { name: "—", slot: "wishlist-button-label", description: "Text in the button variant: Save / Saved." },
  ],
  variants: [{ name: "variant", values: ["icon", "button"], default: "icon" }],
  props: [
    { name: "icon", type: "ReactNode", description: "Replace the heart. Any icon source: lucide, heroicons, an inline SVG, an icon font span with data-icon, an <img>. SVG fills follow the pressed state." },
    { name: "pressed / defaultPressed", type: "boolean", description: "Saved state." },
    { name: "onPressedChange", type: "(pressed: boolean) => void", description: "Fires on toggle." },
    { name: "productName", type: "string", description: "Accessible name becomes \"Save <name>\" (\"Saved <name>\" on the pressed button variant)." },
    { name: "onMedia", type: "boolean", default: "true for icon", description: "Solid disc so the icon stays legible over photos." },
    { name: "labels", type: "{ save, saved, added, removed }", description: "Reword or translate." },
  ],
  states: ["data-state=on|off", "aria-pressed", "data-variant"],
  tokens: ["foreground", "card", "border", "raised", "accent", "input", "highlight", "highlight-foreground"],
  motion: ["press", "release"],
  accessibility: {
    role: "button (toggle)",
    keyboard: [{ keys: "Enter / Space", action: "Toggle saved" }],
    notes: ["aria-pressed carries the state. The icon variant's name never changes; the button variant's name follows its visible word (\"Saved <name>\", WCAG 2.5.3).", "Saving and removing are announced once."],
  },
  registryDependencies: ["utils", "announce"],
  dependencies: ["lucide-react"],
  example: `<WishlistButton productName="Brass Loupe" />\n<WishlistButton variant="button" defaultPressed />`,
});
