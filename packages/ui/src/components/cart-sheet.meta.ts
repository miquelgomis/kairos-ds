import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "CartSheet",
  slug: "cart-sheet",
  kind: "core",
  group: "Commerce",
  summary: "The cart in a side panel: a header trigger with the item count, a scrolling list and a pinned footer with subtotal and checkout.",
  use: ["A mini cart opened from the store header or after adding an item"],
  avoid: ["The full cart page: use Cart in the page", "Checkout steps inside the panel: send people to checkout"],
  parts: [
    { name: "CartSheet", slot: "—", description: "Sheet root (open, onOpenChange)." },
    { name: "CartSheetTrigger", slot: "cart-sheet-trigger", description: "Bag button; name includes the count." },
    { name: "—", slot: "cart-sheet-count", description: "The count figure." },
    { name: "CartSheetContent", slot: "cart-sheet-content", description: "Panel with title and count." },
    { name: "CartSheetBody", slot: "cart-sheet-body", description: "Scrolling middle for the Cart." },
    { name: "CartSheetFooter", slot: "cart-sheet-footer", description: "Pinned footer." },
    { name: "CartSheetClose", slot: "sheet-close", description: "Closes the panel (e.g. Continue shopping)." },
  ],
  variants: [{ name: "side", values: ["right", "left", "bottom"], default: "right" }],
  props: [
    { name: "CartSheetTrigger.icon", type: "ReactNode", description: "Replace the bag (Any icon source: lucide, heroicons, an inline SVG, an icon font span with data-icon, an <img>.). children still works as an alias." },
    { name: "CartSheetTrigger.count", type: "number", default: "0", description: "Items in the cart." },
    { name: "CartSheetTrigger.label", type: "ReactNode", description: "Visible text beside the bag." },
    { name: "CartSheetContent.title", type: "ReactNode", default: "\"Cart\"", description: "Heading." },
    { name: "CartSheetContent.count", type: "number", description: "Printed beside the title." },
    { name: "labels", type: "Partial<CartSheetLabels>", description: "On CartSheetTrigger and CartSheetContent, every string, for translation: the trigger's name with its count, title, description, item count words and the close button; counts arrive formatted in the locale. Defaults in defaultCartSheetLabels." },
  ],
  states: ["data-state=open|closed", "data-empty (trigger)"],
  tokens: ["popover", "popover-foreground", "border", "foreground", "muted-foreground", "accent"],
  motion: ["enter-overlay", "exit-overlay"],
  accessibility: {
    role: "dialog",
    keyboard: [
      { keys: "Enter / Space", action: "Open from the trigger" },
      { keys: "Escape", action: "Close and return focus to the trigger" },
      { keys: "Tab", action: "Cycles within the panel" },
    ],
    notes: ["Built on Sheet (Radix Dialog): focus is trapped and restored.", "The trigger's name starts with its visible text: \"3 items in cart\", or \"Cart 3 items\" with a label (WCAG 2.5.3)."],
  },
  registryDependencies: ["utils", "sheet"],
  dependencies: ["lucide-react", "radix-ui"],
  example: `<CartSheet>\n  <CartSheetTrigger count={3} />\n  <CartSheetContent count={3}>\n    <CartSheetBody>{/* <Cart>… */}</CartSheetBody>\n    <CartSheetFooter><CartSubtotal amount={148} /><Button size="lg">Checkout</Button></CartSheetFooter>\n  </CartSheetContent>\n</CartSheet>`,
});
