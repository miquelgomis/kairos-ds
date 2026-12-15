import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "OrderSummary",
  slug: "order-summary",
  kind: "core",
  group: "Commerce",
  summary: "What an order costs, line by line: items, subtotal, discounts, shipping, taxes and total, with a promo-code field.",
  use: ["The checkout sidebar", "Order confirmation and receipts"],
  avoid: ["Editing quantities: use Cart"],
  parts: [
    { name: "OrderSummary", slot: "order-summary", description: "Root section, named by its title." },
    { name: "OrderSummaryTitle", slot: "order-summary-title", description: "Heading." },
    { name: "OrderSummaryItems", slot: "order-summary-items", description: "Compact list of items." },
    { name: "OrderSummaryItem", slot: "order-summary-item", description: "Thumbnail with quantity, name, amount." },
    { name: "OrderSummaryRows", slot: "order-summary-rows", description: "Description list of money rows." },
    { name: "OrderSummaryRow", slot: "order-summary-row", description: "Label, dotted leader, value; kinds default, discount, total." },
    { name: "PromoCodeField", slot: "promo-code-field", description: "Collapsible code input with apply, error and removable applied chip." },
  ],
  variants: [
    { name: "variant", values: ["card", "plain"], default: "card" },
    { name: "kind", values: ["default", "discount", "total"], default: "default", description: "On OrderSummaryRow." },
  ],
  props: [
    { name: "PromoCodeField.icon", type: "ReactNode", description: "Replace the tag on the applied chip. Any icon source: lucide, heroicons, an inline SVG, an icon font span with data-icon, an <img>." },
    { name: "currency / locale", type: "string", description: "Formatting for every row (context)." },
    { name: "OrderSummaryRow.amount", type: "number", description: "Formatted; 0 reads Free unless free={false}." },
    { name: "OrderSummaryRow.value", type: "ReactNode", description: "Non-numeric value (\"Calculated at next step\")." },
    { name: "OrderSummaryRow.hint", type: "ReactNode", description: "Small print under the row." },
    { name: "PromoCodeField.onApply", type: "(code) => void | Promise", description: "Throw or reject with a message to show it as the error." },
    { name: "PromoCodeField.appliedCode / onRemove", type: "string / () => void", description: "Applied state." },
    { name: "PromoCodeField.collapsible", type: "boolean", default: "true", description: "Fold behind \"Have a promo code?\"." },
    { name: "labels", type: "Partial<OrderSummaryLabels>", description: "OrderSummary: summary (accessible name), quantity, free and minus, read by its items and rows, for translation." },
    { name: "PromoCodeField.labels", type: "Partial<PromoCodeFieldLabels>", description: "Every string, for translation: label, toggle, apply, applied(code), removed(code), remove(code), error." },
  ],
  states: ["data-kind", "data-status=collapsed|idle|applying|applied|error (promo)"],
  tokens: ["card", "border", "foreground", "background", "muted-foreground", "rule", "destructive", "font-display"],
  motion: ["enter-content", "loading"],
  accessibility: {
    role: "region",
    keyboard: [
      { keys: "Enter", action: "Apply the typed code" },
      { keys: "Tab", action: "Code field, Apply, Remove" },
    ],
    notes: [
      "Rows are dt/dd pairs, read as \"Shipping: Free\"; discounts read \"minus €12.00\".",
      "Apply keeps focus (pending state), errors are linked to the input and announced, success is announced once.",
    ],
  },
  registryDependencies: ["utils", "locale-provider", "icons", "surface", "announce", "button", "field", "input", "price"],
  dependencies: ["lucide-react"],
  example: `<OrderSummary currency="EUR">\n  <OrderSummaryTitle>Order summary</OrderSummaryTitle>\n  <OrderSummaryRows>\n    <OrderSummaryRow label="Subtotal" amount={148} />\n    <OrderSummaryRow label="Discount · LEDGER10" amount={14.8} kind="discount" />\n    <OrderSummaryRow label="Shipping" amount={0} />\n    <OrderSummaryRow label="Total" amount={133.2} kind="total" />\n  </OrderSummaryRows>\n  <PromoCodeField onApply={applyCode} />\n</OrderSummary>`,
});
