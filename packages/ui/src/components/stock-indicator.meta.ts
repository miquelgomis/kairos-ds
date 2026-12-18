import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "StockIndicator",
  slug: "stock-indicator",
  kind: "core",
  group: "Commerce",
  summary: "Availability stated plainly: in stock, only n left, out of stock, pre-order or backorder.",
  use: ["Product pages and cards", "Variant pickers, next to the selected option"],
  avoid: ["Invented urgency: show low stock only when it is true", "Delivery dates: use DeliveryEstimate"],
  parts: [
    { name: "StockIndicator", slot: "stock-indicator", description: "Root paragraph." },
    { name: "—", slot: "stock-indicator-dot", description: "Status dot (inline variant)." },
    { name: "—", slot: "stock-indicator-gauge", description: "Five graduated ticks (gauge variant)." },
    { name: "—", slot: "stock-indicator-label", description: "The text." },
  ],
  variants: [
    { name: "variant", values: ["inline", "gauge"], default: "inline" },
    { name: "status", values: ["in-stock", "low", "out", "preorder", "backorder"], default: "derived from quantity" },
  ],
  props: [
    { name: "icon", type: "ReactNode", description: "Inline variant: replace the dot. Any icon source: lucide, heroicons, an inline SVG, an icon font span with data-icon, an <img>." },
    { name: "quantity", type: "number", description: "Units available; derives status and copy." },
    { name: "lowThreshold", type: "number", default: "5", description: "At or below, status is low." },
    { name: "children", type: "ReactNode", description: "Replace the default copy." },
  ],
  states: ["data-status", "data-variant"],
  tokens: ["success", "warning", "muted-foreground", "foreground"],
  motion: [],
  accessibility: { keyboard: [], notes: ["Colour is decorative; the text always states the status.", "resolveStockStatus() is exported.", "A quantity that isn't a finite number (NaN) is treated as unknown: without an explicit status nothing renders, never \"In stock\"."] },
  registryDependencies: ["utils"],
  dependencies: [],
  example: `<StockIndicator quantity={3} />\n<StockIndicator quantity={14} variant="gauge" />\n<StockIndicator status="preorder">Ships 12 January</StockIndicator>`,
});
