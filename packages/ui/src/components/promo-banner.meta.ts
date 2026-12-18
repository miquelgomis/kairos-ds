import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "PromoBanner",
  slug: "promo-banner",
  kind: "core",
  group: "Commerce",
  summary: "One offer said once: a thin bar or inline note with an optional code to copy, a link and a dismiss.",
  use: ["Store-wide offers above the header", "A code or threshold note inside the cart"],
  avoid: ["Status or errors: use Alert or Banner", "Rotating marquees: show one message"],
  parts: [
    { name: "PromoBanner", slot: "promo-banner", description: "Landmark (aside) with the offer." },
    { name: "PromoBannerContent", slot: "promo-banner-content", description: "The sentence." },
    { name: "PromoBannerEyebrow", slot: "promo-banner-eyebrow", description: "Optional overline." },
    { name: "PromoBannerCode", slot: "promo-banner-code", description: "Code that copies itself." },
    { name: "PromoBannerAction", slot: "promo-banner-action", description: "Link to the offer (asChild for router links)." },
    { name: "PromoBannerDismiss", slot: "promo-banner-dismiss", description: "Close button." },
  ],
  variants: [
    { name: "variant", values: ["bar", "inline"], default: "bar" },
    { name: "tone", values: ["neutral", "inverted"], default: "neutral" },
  ],
  props: [
    { name: "icon", type: "ReactNode", description: "Decorative icon before the message. Any icon source: lucide, heroicons, an inline SVG, an icon font span with data-icon, an <img>." },
    { name: "label", type: "string", default: "\"Promotion\"", description: "Landmark name." },
    { name: "labels", type: "PromoBannerCode: Partial<PromoBannerCodeLabels>", description: "On PromoBannerCode, every string, for translation: the button name, the copied announcement and copyFailed (said when the clipboard refuses). PromoBannerDismiss takes aria-label. Defaults in defaultPromoBannerCodeLabels." },
  ],
  states: ["data-variant", "data-tone", "data-state=idle|copied (code)"],
  tokens: ["raised", "border", "foreground", "ink", "ink-foreground", "highlight", "highlight-foreground"],
  motion: ["press", "hover"],
  accessibility: {
    role: "complementary",
    keyboard: [{ keys: "Enter / Space", action: "Copy the code, follow the link or dismiss" }],
    notes: ["Copying is confirmed visually and announced once, only when the clipboard accepted it; if it refuses or is missing, copyFailed is announced and the code stays visible to copy by hand.", "PromoBannerAction drops a javascript:, data: or vbscript: href.", "No auto-rotation, no pulsing, no countdown pressure."],
  },
  registryDependencies: ["utils", "slot", "icons", "announce"],
  dependencies: [],
  example: `<PromoBanner>\n  <PromoBannerContent><PromoBannerEyebrow>Winter dispatch</PromoBannerEyebrow>Free shipping over €80 until 31 December.</PromoBannerContent>\n  <PromoBannerCode code="LEDGER10" />\n  <PromoBannerDismiss onClick={hide} />\n</PromoBanner>`,
});
