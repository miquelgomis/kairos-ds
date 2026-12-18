import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Icon",
  slug: "icon",
  kind: "core",
  group: "Media",
  summary: "The universal icon adapter: wraps an icon from any source (a lucide or heroicons component, an inline SVG, an icon-font glyph, an <img>), sizes it on the type scale, aligns it with text and marks it decorative unless you label it.",
  use: [
    "Any icon you pass to a Kairos component when it is not a plain <svg> (icon fonts, images)",
    "Icons next to text, sized and aligned to match it",
    "Standalone status icons that need a label",
  ],
  avoid: [
    "Icon-only buttons: name the button with aria-label and keep the icon decorative",
    "Illustrations and photos: use Image",
  ],
  parts: [{ name: "Icon", slot: "icon", description: "The rendered <svg>, <span> (icon font) or <img>. Carries data-icon so every host sizes it." }],
  variants: [
    { name: "size", values: ["auto", "xs", "sm", "md", "lg", "xl", "2xl", "em", "number"], default: "auto", description: "auto follows the host (16px in most controls) or 1em of the text; xs 12, sm 14, md 16, lg 20, xl 24, 2xl 32px; a number is px." },
    { name: "stroke", values: ["thin", "regular", "bold"], default: "(the icon's own)", description: "1.25, 1.5, 2. Only affects outline icons." },
    { name: "tone", values: ["inherit", "default", "muted", "danger", "success", "warning", "info", "ai", "moment"], default: "inherit" },
  ],
  props: [
    { name: "as", type: "React.ElementType | React.ReactElement", description: "The icon: a component (as={Heart}) or an element (as={<svg …/>})." },
    { name: "icon", type: "React.ElementType | React.ReactElement", description: "Alias of as." },
    { name: "name", type: "string", description: "Icon-font glyph name (Material Symbols ligature, e.g. \"home\")." },
    { name: "font", type: "string", description: "Class that selects the icon font, e.g. \"material-symbols-rounded\"." },
    { name: "src", type: "string", description: "Image URL; rendered as <img> with alt=\"\" unless labelled, and then the label is its alt (no extra role or aria-label)." },
    { name: "asChild", type: "boolean", default: "false", description: "Style the single child element (inline SVG, SVGR import)." },
    { name: "label", type: "string", description: "Accessible name; without it the icon is aria-hidden." },
    { name: "iconHost / iconHostXs / iconHostSm / iconHostLg", type: "string", description: "Class recipes for components that host icons: size any svg or [data-icon] child without its own size-* class." },
  ],
  states: ["data-icon", "data-size"],
  tokens: ["foreground", "muted-foreground", "destructive", "success", "warning", "info", "ai", "primary"],
  motion: [],
  accessibility: {
    role: "img (with label)",
    keyboard: [],
    notes: [
      "Decorative by default (aria-hidden; images get alt=\"\").",
      "With label it becomes role=img with that name; use it only when no visible text says the same.",
      "Icon-font glyphs get translate=\"no\" so page translators do not rewrite the ligature.",
      "Icon-only Kairos buttons warn in development when they have no accessible name.",
    ],
  },
  registryDependencies: ["utils", "slot"],
  dependencies: [],
  example: `import { Truck } from "lucide-react";\n\n<Icon as={Truck} size="sm" tone="muted" /> Ships in 2 days\n<Icon name="local_shipping" font="material-symbols-rounded" />\n<Icon src="/brand/stripe.svg" label="Stripe" />`,
});
