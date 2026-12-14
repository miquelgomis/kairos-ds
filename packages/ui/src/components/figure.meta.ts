import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Figure",
  slug: "figure",
  kind: "core",
  group: "Media",
  summary: "Self-contained content (an image, chart, code sample, quote) with its caption, and an optional reference label in the machine voice.",
  use: ["Captioned images and charts in articles", "Numbered figures in reports (label=\"Fig. 3\")", "Code samples with an explanation"],
  avoid: ["Decorative images without a caption: use Image", "Quotes with attribution: Blockquote does this for you"],
  parts: [
    { name: "Figure", slot: "figure", description: "The <figure>." },
    { name: "FigureCaption", slot: "figure-caption", description: "The <figcaption>." },
    { name: "(label)", slot: "figure-caption-label", description: "The reference label." },
  ],
  variants: [{ name: "align", values: ["start", "center", "end"], default: "start" }],
  props: [{ name: "label", type: "ReactNode", description: "\"Fig. 3\", \"Plate 2\", a timecode." }],
  states: [],
  tokens: ["muted-foreground", "foreground", "text-caption", "text-overline", "font-mono"],
  motion: [],
  accessibility: { keyboard: [], notes: ["The caption names the figure for assistive technology; it does not replace the image's alt text."] },
  registryDependencies: ["utils"],
  dependencies: [],
  example: `<Figure>\n  <Image src="/charts/latency.png" alt="p95 latency fell from 820 to 310 ms after the cache" ratio="16:9" />\n  <FigureCaption label="Fig. 2">Latency before and after the cache.</FigureCaption>\n</Figure>`,
});
