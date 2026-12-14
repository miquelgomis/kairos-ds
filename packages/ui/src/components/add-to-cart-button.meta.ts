import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "AddToCartButton",
  slug: "add-to-cart-button",
  kind: "core",
  group: "Commerce",
  summary: "The purchase moment: a primary button that moves through idle, adding, added and error with calm, confirmed feedback.",
  use: ["Adding a product to the cart from a product page, card or quick view"],
  avoid: ["Checkout and payment submission: use Button with pending", "Saving for later: use WishlistButton"],
  parts: [
    { name: "AddToCartButton", slot: "add-to-cart-button", description: "The button (a Kairos Button)." },
    { name: "—", slot: "add-to-cart-face", description: "One label per state, stacked in a single grid cell so the width never changes." },
  ],
  variants: [
    { name: "status", values: ["idle", "adding", "added", "error"], default: "idle", description: "Driven by onAdd's promise or set with status." },
    { name: "size", values: ["sm", "md", "lg"], default: "lg" },
  ],
  props: [
    { name: "icon", type: "ReactNode", description: "Icon before the idle label. Any icon source: lucide, heroicons, an inline SVG, an icon font span with data-icon, an <img>." },
    { name: "addedIcon", type: "ReactNode", description: "Replace the check drawn in the added face." },
    { name: "onAdd", type: "() => void | Promise<unknown>", description: "Does the work; resolve for added, reject for error." },
    { name: "status", type: "\"idle\" | \"adding\" | \"added\" | \"error\"", description: "Control the state yourself." },
    { name: "soldOut", type: "boolean", default: "false", description: "Disabled, reads \"Sold out\"." },
    { name: "resetAfter", type: "number", default: "2400", description: "Ms before Added returns to idle; 0 keeps it." },
    { name: "productName", type: "string", description: "Used in the spoken confirmation." },
    { name: "labels", type: "Partial<AddToCartLabels>", description: "Reword or translate." },
  ],
  states: ["data-status=idle|adding|added|error|sold-out", "aria-busy"],
  tokens: ["primary", "primary-foreground", "foreground", "background", "secondary"],
  motion: ["press", "hover", "loading", "reveal"],
  accessibility: {
    role: "button",
    keyboard: [
      { keys: "Enter / Space", action: "Add to cart" },
    ],
    notes: [
      "While adding, the button stays focusable with aria-busy (no disabled flicker).",
      "Added and error are announced once through the shared live region; focus never moves and nothing celebrates.",
      "Only the visible face is in the accessibility tree, so the name always matches what is shown.",
    ],
  },
  registryDependencies: ["utils", "button", "announce"],
  dependencies: [],
  example: `<AddToCartButton productName="Field Notebook" onAdd={() => cart.add(sku)} />`,
});
