import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Image",
  slug: "image",
  kind: "core",
  group: "Media",
  summary: "An image that holds its space while loading (skeleton or blurred preview), fades in, and degrades to a readable fallback on error. Ratio, fit, focal point, radius and caption as props; next/image through asChild.",
  use: ["Product photos, avatars, article images, thumbnails", "Any image in a layout that must not jump on load", "next/image with Kairos placeholders and fallback (asChild)"],
  avoid: ["Icons: use Icon", "Galleries with a lightbox: use Gallery", "Background images behind text: use CSS on the surface"],
  parts: [
    { name: "Image", slot: "image", description: "The <img> (or your element). data-state is loading, loaded or error." },
    { name: "(frame)", slot: "image-frame", description: "The box that holds ratio, radius and placeholder. data-state mirrors the image." },
    { name: "(placeholder)", slot: "image-placeholder", description: "Skeleton or blurred preview while loading." },
    { name: "(fallback)", slot: "image-fallback", description: "Shown on error; role=img with the alt text." },
    { name: "(figure)", slot: "image-figure", description: "Wraps frame and caption when caption is set." },
  ],
  variants: [
    { name: "fit", values: ["cover", "contain", "fill", "none", "scale-down"], default: "cover with a ratio" },
    { name: "position", values: ["center", "top", "bottom", "left", "right", "top-left", "top-right", "bottom-left", "bottom-right"], default: "center" },
    { name: "rounded", values: ["none", "sm", "md", "lg", "xl", "2xl", "3xl", "full"], default: "lg" },
    { name: "placeholder", values: ["skeleton", "blur", "none"], default: "skeleton" },
  ],
  props: [
    { name: "alt", type: "string", description: "Required unless asChild; \"\" for decorative images." },
    { name: "ratio", type: 'AspectRatioValue ("16:9", "4:3", "1:1", number, "w:h")', description: "Reserve space at this ratio." },
    { name: "blurDataURL", type: "string", description: "Tiny preview for placeholder=\"blur\"." },
    { name: "fallback", type: "ReactNode", description: "Replaces the default glyph + alt text on error." },
    { name: "caption", type: "ReactNode", description: "Wraps the image in a figure with this caption." },
    { name: "frameClassName", type: "string", description: "Classes for the frame; className goes to the <img>." },
    { name: "asChild", type: "boolean", default: "false", description: "Style your own image element (next/image with fill)." },
    { name: "onStatusChange", type: "(status) => void", description: "loading → loaded | error." },
  ],
  states: ["data-state"],
  tokens: ["muted", "muted-foreground", "foreground", "radius-sm", "radius-md", "radius-lg", "radius-xl"],
  motion: ["enter-content", "loading"],
  accessibility: {
    role: "img",
    keyboard: [],
    notes: [
      "Write alt for what the image means in context; \"\" only when it adds nothing.",
      "On error the broken <img> is hidden and the fallback carries the alt text as role=img.",
      "Images that loaded or failed before hydration are detected from the element, so they never stay on the skeleton: a failed one shows the fallback.",
    ],
  },
  registryDependencies: ["utils", "slot", "icons", "aspect-ratio", "figure", "skeleton"],
  dependencies: ["radix-ui"],
  example: `<Image src="/products/overshirt.jpg" alt="Linen overshirt in washed oak, front" ratio="4:5" />\n\n<Image ratio="16:9" asChild>\n  <NextImage src={hero} alt="Studio at dawn" fill sizes="100vw" placeholder="blur" />\n</Image>`,
});
