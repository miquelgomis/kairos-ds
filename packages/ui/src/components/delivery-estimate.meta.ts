import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "DeliveryEstimate",
  slug: "delivery-estimate",
  kind: "core",
  group: "Commerce",
  summary: "When an order arrives, as real dates, with a minute-by-minute countdown to the order cut-off.",
  use: ["Product pages under the add-to-cart button", "Shipping method choices in checkout"],
  avoid: ["Order tracking after purchase: use Timeline", "Vague ranges (\"3–5 business days\") when dates are known"],
  parts: [
    { name: "DeliveryEstimate", slot: "delivery-estimate", description: "Root grid." },
    { name: "—", slot: "delivery-estimate-icon", description: "Truck glyph." },
    { name: "—", slot: "delivery-estimate-date", description: "Arrives <date range> · method." },
    { name: "—", slot: "delivery-estimate-cost", description: "Cost on the right." },
    { name: "—", slot: "delivery-estimate-cutoff", description: "Order within 3 h 12 min." },
  ],
  variants: [],
  props: [
    { name: "from", type: "Date", description: "Earliest arrival." },
    { name: "to", type: "Date", description: "Latest arrival." },
    { name: "cutoff", type: "Date", description: "Order before this time; shows a countdown." },
    { name: "method", type: "ReactNode", description: "Shipping method or carrier." },
    { name: "cost", type: "ReactNode", description: "\"Free\" or a <Price />." },
    { name: "locale", type: "string", description: "Locale for dates (Intl.DateTimeFormat.formatRange). Default: the nearest LocaleProvider (en-US without one), which also supplies the time zone." },
    { name: "icon", type: "ReactNode | null", description: "Replace or hide the glyph." },
  ],
  states: ["data-state=open|missed"],
  tokens: ["foreground", "muted-foreground"],
  motion: [],
  accessibility: {
    keyboard: [],
    notes: ["Dates are <time> elements.", "The countdown updates silently every 30 s; it is not a live region, so it never interrupts.", "The countdown starts after hydration to avoid server/client mismatch.", "An invalid from date renders nothing; an invalid to shows the single day; an invalid cutoff shows no countdown. None throws."],
  },
  registryDependencies: ["utils", "locale-provider"],
  dependencies: ["lucide-react"],
  example: `<DeliveryEstimate from={new Date(2026, 11, 16)} to={new Date(2026, 11, 18)} method="Standard" cost="Free" cutoff={cutoff} />`,
});
