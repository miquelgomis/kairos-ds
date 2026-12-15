import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "PaymentMethodPicker",
  slug: "payment-method-picker",
  kind: "core",
  group: "Commerce",
  summary: "Choose how to pay from radio cards; the chosen method opens its details (card fields, wallet or bank notes) underneath. No payment logic.",
  use: ["The payment step of checkout"],
  avoid: ["Saved-card management in an account: use a list with actions", "Processing payments: connect your PSP"],
  parts: [
    { name: "PaymentMethodPicker", slot: "payment-method-picker", description: "Radio group in a rounded card." },
    { name: "PaymentMethodOption", slot: "payment-method-option", description: "One method row: radio, title, description, icon." },
    { name: "—", slot: "payment-method-icon", description: "Glyphs at the end of the row." },
    { name: "—", slot: "payment-method-details", description: "Details shown while chosen." },
    { name: "PaymentMethodCardOption", slot: "payment-method-option", description: "Card method with CardField inside." },
    { name: "PaymentMethodGlyph", slot: "—", description: "Generic card, wallet or bank glyph (not brand logos)." },
  ],
  variants: [],
  props: [
    { name: "value / defaultValue / onValueChange", type: "string", description: "Chosen method." },
    { name: "label", type: "string", default: "\"Payment method\"", description: "Accessible name." },
    { name: "PaymentMethodOption.title / description / icon", type: "ReactNode", description: "Row content." },
    { name: "PaymentMethodOption.children", type: "ReactNode", description: "Details shown when chosen." },
    { name: "PaymentMethodCardOption.onCardChange", type: "(change: CardChange) => void", description: "Card status (never the data)." },
    { name: "labels", type: "PaymentMethodCardOption: Partial<PaymentMethodCardOptionLabels>", description: "On PaymentMethodCardOption, every string, for translation: title, description and the card fields' label (props win). Defaults in defaultPaymentMethodCardOptionLabels." },
  ],
  states: ["data-state=checked|unchecked", "data-disabled"],
  tokens: ["card", "border", "foreground", "raised", "primary", "primary-foreground", "muted-foreground", "input", "ring"],
  motion: ["layout", "enter-content", "press"],
  accessibility: {
    role: "radiogroup",
    keyboard: [
      { keys: "Tab", action: "Enter the group at the chosen method, then into its details" },
      { keys: "Arrow keys", action: "Move and choose" },
    ],
    notes: [
      "The whole row is the radio's label; details live outside the radio element, since interactive content cannot sit inside one.",
      "The chosen row is raised and marked by a pink bar on its start edge; the radio fills with primary: choosing is the shopper's act.",
    ],
  },
  registryDependencies: ["utils", "card-input"],
  dependencies: ["radix-ui", "lucide-react"],
  example: `<PaymentMethodPicker defaultValue="card">\n  <PaymentMethodCardOption value="card" />\n  <PaymentMethodOption value="wallet" title="Digital wallet" description="You will confirm on your phone." icon={<PaymentMethodGlyph kind="wallet" />} />\n  <PaymentMethodOption value="bank" title="Bank transfer" icon={<PaymentMethodGlyph kind="bank" />}>Ships when the transfer arrives.</PaymentMethodOption>\n</PaymentMethodPicker>`,
});
