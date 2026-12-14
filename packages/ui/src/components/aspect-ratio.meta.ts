import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "AspectRatio",
  slug: "aspect-ratio",
  kind: "core",
  group: "Layout",
  summary: "Holds media at a fixed ratio, from named presets or any custom value, so the layout never jumps when it loads.",
  use: ["Images, video, embeds, maps, generated previews", "Product thumbnails and hero media in a grid"],
  avoid: ["Text content that must grow: let it flow", "Full image handling (loading, fallback, captions): use Image, which builds on this"],
  parts: [{ name: "AspectRatio", slot: "aspect-ratio", description: "The ratio box; its single child fills it (img and video use object-cover)." }],
  variants: [
    { name: "ratio", values: ["1:1", "square", "4:3", "3:2", "16:9", "3:4", "2:3", "9:16", "21:9"], default: "16:9", description: "Or any number or \"w:h\" / \"w/h\" string." },
    { name: "rounded", values: ["none", "sm", "md", "lg", "full"], default: "md" },
  ],
  props: [
    { name: "ratio", type: "AspectRatioPreset | number | `${number}:${number}` | `${number}/${number}`", default: "\"16:9\"", description: "Width ÷ height. resolveAspectRatio() turns any form into a number." },
    { name: "placeholder", type: "boolean", default: "true", description: "Muted fill while the media loads." },
    { name: "rounded", type: "\"none\" | \"sm\" | \"md\" | \"lg\" | \"full\"", default: "\"md\"", description: "Corner radius." },
  ],
  states: ["data-ratio"],
  tokens: ["foreground", "radius-lg", "radius-xl", "radius-2xl"],
  motion: [],
  accessibility: {
    keyboard: [],
    notes: ["Purely visual: give the media inside its own alt text or title."],
  },
  registryDependencies: ["utils"],
  dependencies: ["radix-ui"],
  example: `<AspectRatio ratio="4:3">\n  <img src="/preview.png" alt="Generated landing page preview" />\n</AspectRatio>`,
});
